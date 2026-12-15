import type { ComplaintDraft } from "@/types/domain";
import { audit } from "@/lib/server/audit";
import { serviceDb } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { COLS, getOwnedIncident, parseId, parseJson } from "@/lib/server/incidents";
import { ApiHttpError, ok, withErrors } from "@/lib/server/respond";
import { updateComplaintSchema } from "@/lib/validation/api";

type Ctx = { params: Promise<{ id: string; complaintId: string }> };

export const PATCH = withErrors(async (request, { params }: Ctx) => {
  const { supabase, user } = await requireUser();
  const p = await params;
  const incident = await getOwnedIncident(supabase, user.id, p.id);
  const complaintId = parseId(p.complaintId, "Complaint");
  const body = await parseJson(request, updateComplaintSchema);
  const patch: Record<string, unknown> = { ...body };
  if (body.draft_content !== undefined) {
    // Keep missing_fields in step with the text, and an edited draft needs reviewing again.
    const found = body.draft_content.match(/\[MISSING:\s*([^\]]*)\]/g) ?? [];
    patch.missing_fields = Array.from(new Set(found.map((m) => m.replace(/^\[MISSING:\s*|\]$/g, "").trim())));
    if (!body.review_status) patch.review_status = "draft";
  }
  const { data, error } = await serviceDb()
    .from("complaint_drafts")
    .update(patch)
    .eq("id", complaintId)
    .eq("incident_id", incident.id)
    .eq("user_id", user.id)
    .select(COLS.complaint)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ApiHttpError("not_found", "Complaint draft not found.");
  if (body.review_status) await audit(user.id, "complaint_review_status", incident.id, { review_status: body.review_status });
  return ok(data as unknown as ComplaintDraft);
});
