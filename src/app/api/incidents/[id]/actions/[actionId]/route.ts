import type { RecoveryAction } from "@/types/domain";
import { audit } from "@/lib/server/audit";
import { serviceDb } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { COLS, getOwnedIncident, parseId, parseJson, setIncidentStatus } from "@/lib/server/incidents";
import { ApiHttpError, ok, withErrors } from "@/lib/server/respond";
import { updateActionSchema } from "@/lib/validation/api";

type Ctx = { params: Promise<{ id: string; actionId: string }> };

export const PATCH = withErrors(async (request, { params }: Ctx) => {
  const { supabase, user } = await requireUser();
  const p = await params;
  const incident = await getOwnedIncident(supabase, user.id, p.id);
  const actionId = parseId(p.actionId, "Action");
  const body = await parseJson(request, updateActionSchema);

  const patch: Record<string, unknown> = { ...body };
  if (body.status) patch.completed_at = body.status === "completed" ? new Date().toISOString() : null;
  const { data, error } = await serviceDb()
    .from("recovery_actions")
    .update(patch)
    .eq("id", actionId)
    .eq("incident_id", incident.id)
    .eq("user_id", user.id)
    .select(COLS.action)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ApiHttpError("not_found", "Action not found.");

  // Starting work moves an incident with an open plan (action_required) to in_progress (deterministic).
  if ((body.status === "in_progress" || body.status === "completed") && incident.status === "action_required") {
    await setIncidentStatus(incident, "in_progress");
  }
  if (body.status) await audit(user.id, "action_status_changed", incident.id, { status: body.status });
  return ok(data as unknown as RecoveryAction);
});
