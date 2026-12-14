import { audit } from "@/lib/server/audit";
import { requireUser } from "@/lib/server/auth";
import { EVIDENCE_BUCKET, getOwnedIncident, parseId } from "@/lib/server/incidents";
import { ApiHttpError, ok, withErrors } from "@/lib/server/respond";

type Ctx = { params: Promise<{ id: string; evidenceId: string }> };

export const DELETE = withErrors(async (_req, { params }: Ctx) => {
  const { supabase, user } = await requireUser();
  const p = await params;
  const incident = await getOwnedIncident(supabase, user.id, p.id);
  const evidenceId = parseId(p.evidenceId, "Evidence");
  const { data: row, error } = await supabase
    .from("evidence")
    .select("id,storage_path")
    .eq("id", evidenceId)
    .eq("incident_id", incident.id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw error;
  if (!row) throw new ApiHttpError("not_found", "Evidence not found.");
  if (row.storage_path) {
    const { error: rmErr } = await supabase.storage.from(EVIDENCE_BUCKET).remove([row.storage_path]);
    if (rmErr) throw rmErr;
  }
  // Remove anything extracted from this evidence, so deleting it really removes those details.
  const { error: factErr } = await supabase
    .from("extracted_facts")
    .delete()
    .eq("incident_id", incident.id)
    .eq("source_evidence_id", evidenceId);
  if (factErr) throw factErr;
  const { error: evtErr } = await supabase
    .from("incident_events")
    .delete()
    .eq("incident_id", incident.id)
    .eq("source_evidence_id", evidenceId)
    .eq("provenance", "extracted");
  if (evtErr) throw evtErr;
  const { error: delErr } = await supabase.from("evidence").delete().eq("id", evidenceId).eq("user_id", user.id);
  if (delErr) throw delErr;
  await audit(supabase, user.id, "evidence_deleted", incident.id, {});
  return ok({ id: evidenceId });
});
