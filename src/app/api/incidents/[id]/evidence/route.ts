import type { Evidence } from "@/types/domain";
import { audit } from "@/lib/server/audit";
import { serviceDb } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { MAX_UPLOAD_BYTES, sanitizeFileName, sniffMime } from "@/lib/server/files";
import { COLS, EVIDENCE_BUCKET, getOwnedIncident } from "@/lib/server/incidents";
import { LIMITS, rateLimit } from "@/lib/server/rate-limit";
import { ApiHttpError, ok, withErrors, type IdParams } from "@/lib/server/respond";
import { evidenceFormSchema } from "@/lib/validation/api";
import { detectSensitive } from "@/lib/validation/sensitive";

const MAX_EVIDENCE_PER_INCIDENT = 25;

export const POST = withErrors(async (request, { params }: IdParams) => {
  const { supabase, user } = await requireUser();
  await rateLimit(user.id, "evidence-upload", LIMITS.upload);
  const incident = await getOwnedIncident(supabase, user.id, (await params).id);

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_UPLOAD_BYTES + 512 * 1024) {
    throw new ApiHttpError("upload_rejected", "File is too large (maximum 4 MB).", 413);
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    throw new ApiHttpError("validation_error", "Expected multipart/form-data.");
  }
  const fields = evidenceFormSchema.parse({
    description: typeof form.get("description") === "string" ? form.get("description") : "",
    event_at: typeof form.get("event_at") === "string" && form.get("event_at") ? form.get("event_at") : null,
  });
  const file = form.get("file");
  const hasFile = file instanceof File && file.size > 0;

  const { count } = await supabase.from("evidence").select("id", { count: "exact", head: true }).eq("incident_id", incident.id);
  if ((count ?? 0) >= MAX_EVIDENCE_PER_INCIDENT) {
    throw new ApiHttpError("upload_rejected", "This incident already has the maximum number of evidence items.");
  }

  let row: Record<string, unknown>;
  let storagePath: string | null = null;

  if (!hasFile) {
    if (!fields.description) throw new ApiHttpError("validation_error", "Add a description for your note, or attach a file.");
    row = { file_name: null, mime_type: null, size_bytes: null, provenance: "reported" };
  } else {
    if (file.size > MAX_UPLOAD_BYTES) throw new ApiHttpError("upload_rejected", "File is too large (maximum 4 MB).", 413);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const sniffed = sniffMime(bytes);
    const declared = file.type.split(";")[0].trim().toLowerCase();
    if (!sniffed || (declared && declared !== sniffed)) {
      throw new ApiHttpError("upload_rejected", "Unsupported or mismatched file type. Allowed: PNG, JPEG, WebP, PDF or plain text.", 415);
    }
    if (sniffed === "text/plain" && detectSensitive(new TextDecoder().decode(bytes)).blocking) {
      throw new ApiHttpError(
        "upload_rejected",
        "This file appears to contain a password, PIN, one-time code, BVN or card number. Remove it and upload again.",
      );
    }
    storagePath = `${user.id}/${incident.id}/${crypto.randomUUID()}`;
    // Validated above; the authenticated role cannot write to storage, so upload with the service role.
    const { error: upErr } = await serviceDb().storage
      .from(EVIDENCE_BUCKET)
      .upload(storagePath, bytes, { contentType: sniffed, upsert: false });
    if (upErr) throw upErr;
    row = { file_name: sanitizeFileName(file.name), mime_type: sniffed, size_bytes: bytes.length, storage_path: storagePath, provenance: "reported" };
  }

  const { data, error } = await serviceDb()
    .from("evidence")
    .insert({ ...row, incident_id: incident.id, user_id: user.id, description: fields.description, event_at: fields.event_at, extraction_status: "not_started" })
    .select(COLS.evidence)
    .single();
  if (error) {
    if (storagePath) await serviceDb().storage.from(EVIDENCE_BUCKET).remove([storagePath]);
    throw error;
  }
  await audit(user.id, "evidence_added", incident.id, { kind: hasFile ? "file" : "note", mime: (row.mime_type as string | null) ?? null });
  return ok(data as unknown as Evidence, 201);
});
