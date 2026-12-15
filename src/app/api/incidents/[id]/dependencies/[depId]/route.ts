import type { IdentityDependency } from "@/types/domain";
import { audit } from "@/lib/server/audit";
import { serviceDb } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { COLS, getOwnedIncident, parseId, parseJson } from "@/lib/server/incidents";
import { ApiHttpError, ok, withErrors } from "@/lib/server/respond";
import { updateDependencySchema } from "@/lib/validation/api";

type Ctx = { params: Promise<{ id: string; depId: string }> };

export const PATCH = withErrors(async (request, { params }: Ctx) => {
  const { supabase, user } = await requireUser();
  const p = await params;
  const incident = await getOwnedIncident(supabase, user.id, p.id);
  const depId = parseId(p.depId, "Dependency");
  const body = await parseJson(request, updateDependencySchema);
  const { data, error } = await serviceDb()
    .from("identity_dependencies")
    .update(body)
    .eq("id", depId)
    .eq("incident_id", incident.id)
    .eq("user_id", user.id)
    .select(COLS.dependency)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ApiHttpError("not_found", "Dependency not found.");
  if (body.status) await audit(user.id, "dependency_status_changed", incident.id, { status: body.status });
  return ok(data as unknown as IdentityDependency);
});

export const DELETE = withErrors(async (_req, { params }: Ctx) => {
  const { supabase, user } = await requireUser();
  const p = await params;
  const incident = await getOwnedIncident(supabase, user.id, p.id);
  const depId = parseId(p.depId, "Dependency");
  const { data, error } = await serviceDb()
    .from("identity_dependencies")
    .delete()
    .eq("id", depId)
    .eq("incident_id", incident.id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ApiHttpError("not_found", "Dependency not found.");
  return ok({ id: depId });
});
