import { audit } from "@/lib/server/audit";
import { requireUser } from "@/lib/server/auth";
import { EVIDENCE_BUCKET, getOwnedIncident, parseId } from "@/lib/server/incidents";
import { ApiHttpError, ok, withErrors } from "@/lib/server/respond";

type Ctx = { params: Promise<{ id: string; evidenceId: string }> };
const EXPIRES_IN = 60;

/** Returns { url, expires_in } - a 60-second signed URL, after an ownership check. */
export const GET = withErrors(async (_req, { params }: Ctx) => {
  const { supabase, user } = await requireUser();
  const p = await params;
  const incident = await getOwnedIncident(supabase, user.id, p.id);
  const evidenceId = parseId(p.evidenceId, "Evidence");
  const { data: row, error } = await supabase
    .from("evidence")
    .select("storage_path")
    .eq("id", evidenceId)
    .eq("incident_id", incident.id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw error;
  if (!row?.storage_path) throw new ApiHttpError("not_found", "No file is attached to this evidence.");
  const { data, error: signErr } = await supabase.storage.from(EVIDENCE_BUCKET).createSignedUrl(row.storage_path, EXPIRES_IN, { download: true });
  if (signErr || !data) throw signErr ?? new Error("sign failed");
  await audit(supabase, user.id, "evidence_url_issued", incident.id, {});
  return ok({ url: data.signedUrl, expires_in: EXPIRES_IN });
});
