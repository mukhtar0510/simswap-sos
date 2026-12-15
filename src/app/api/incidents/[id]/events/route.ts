import type { TimelineEvent } from "@/types/domain";
import { audit } from "@/lib/server/audit";
import { serviceDb } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { COLS, getOwnedIncident, parseJson } from "@/lib/server/incidents";
import { ok, withErrors, type IdParams } from "@/lib/server/respond";
import { createEventSchema } from "@/lib/validation/api";

export const POST = withErrors(async (request, { params }: IdParams) => {
  const { supabase, user } = await requireUser();
  const incident = await getOwnedIncident(supabase, user.id, (await params).id);
  const body = await parseJson(request, createEventSchema);
  const { data, error } = await serviceDb()
    .from("incident_events")
    .insert({ ...body, incident_id: incident.id, user_id: user.id, provenance: "reported", confidence: null })
    .select(COLS.event)
    .single();
  if (error) throw error;
  await audit(user.id, "event_added", incident.id, { event_type: body.event_type });
  return ok(data as unknown as TimelineEvent, 201);
});
