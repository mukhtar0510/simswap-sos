import type { IdentityDependency } from "@/types/domain";
import { audit } from "@/lib/server/audit";
import { serviceDb } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { COLS, getOwnedIncident, parseJson } from "@/lib/server/incidents";
import { ok, withErrors, type IdParams } from "@/lib/server/respond";
import { createDependencySchema } from "@/lib/validation/api";

export const POST = withErrors(async (request, { params }: IdParams) => {
  const { supabase, user } = await requireUser();
  const incident = await getOwnedIncident(supabase, user.id, (await params).id);
  const body = await parseJson(request, createDependencySchema);
  const { data, error } = await serviceDb()
    .from("identity_dependencies")
    .insert({ incident_id: incident.id, user_id: user.id, service_name: body.service_name, group: body.group, notes: body.notes ?? null })
    .select(COLS.dependency)
    .single();
  if (error) throw error;
  await audit(user.id, "dependency_added", incident.id, { group: body.group });
  return ok(data as unknown as IdentityDependency, 201);
});
