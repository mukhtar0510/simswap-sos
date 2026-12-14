import type { IdParams } from "@/lib/server/respond";
import { audit } from "@/lib/server/audit";
import { requireUser } from "@/lib/server/auth";
import { COLS, deleteIncidents, getOwnedIncident, loadDetail, parseJson, setIncidentStatus } from "@/lib/server/incidents";
import { ApiHttpError, ok, withErrors } from "@/lib/server/respond";
import { updateIncidentSchema } from "@/lib/validation/api";
import type { Incident } from "@/types/domain";

export const GET = withErrors(async (_req, { params }: IdParams) => {
  const { supabase, user } = await requireUser();
  const incident = await getOwnedIncident(supabase, user.id, (await params).id);
  return ok(await loadDetail(supabase, incident));
});

export const PATCH = withErrors(async (request, { params }: IdParams) => {
  const { supabase, user } = await requireUser();
  const incident = await getOwnedIncident(supabase, user.id, (await params).id);
  const body = await parseJson(request, updateIncidentSchema);

  const { status, ...fields } = body;
  if (status && (status === "analyzing" || status === "failed_analysis")) {
    throw new ApiHttpError("validation_error", "That status is set by the system and cannot be chosen directly.");
  }
  let current: Incident = incident;
  if (status && status !== incident.status) {
    current = await setIncidentStatus(supabase, incident, status); // validates via canTransition
    await audit(supabase, user.id, "incident_status_changed", incident.id, { from: incident.status, to: status });
  }
  if (Object.keys(fields).length > 0) {
    const patch: Record<string, unknown> = { ...fields };
    if ("provider_name" in patch) patch.provider_name = fields.provider_name || null;
    if ("reference_number" in patch) patch.reference_number = fields.reference_number || null;
    if ("occurred_at" in patch) patch.occurred_at_uncertain = fields.occurred_at == null;
    const { data, error } = await supabase
      .from("incidents")
      .update(patch)
      .eq("id", incident.id)
      .eq("user_id", user.id)
      .select(COLS.incident)
      .single();
    if (error) throw error;
    current = data as unknown as Incident;
    await audit(supabase, user.id, "incident_updated", incident.id, { fields: Object.keys(fields).join(",") });
  }
  return ok(current);
});

export const DELETE = withErrors(async (_req, { params }: IdParams) => {
  const { supabase, user } = await requireUser();
  const incident = await getOwnedIncident(supabase, user.id, (await params).id);
  await deleteIncidents(supabase, user.id, [incident.id]);
  await audit(supabase, user.id, "incident_deleted", null, {});
  return ok({ id: incident.id });
});
