import type { IncidentListItem } from "@/types/api";
import type { Incident } from "@/types/domain";
import { audit } from "@/lib/server/audit";
import { serviceDb } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { COLS, parseJson } from "@/lib/server/incidents";
import { ok, withErrors } from "@/lib/server/respond";
import { createIncidentSchema } from "@/lib/validation/api";

export const POST = withErrors(async (request) => {
  const { user } = await requireUser();
  const body = await parseJson(request, createIncidentSchema);
  const { data, error } = await serviceDb()
    .from("incidents")
    .insert({
      ...body,
      provider_name: body.provider_name || null,
      reference_number: body.reference_number || null,
      user_id: user.id,
      status: "submitted",
    })
    .select(COLS.incident)
    .single();
  if (error) throw error;
  const incident = data as unknown as Incident;
  await audit(user.id, "incident_created", incident.id, { incident_type: incident.incident_type });
  return ok(incident, 201);
});

export const GET = withErrors(async () => {
  const { supabase, user } = await requireUser();
  const { data, error } = await serviceDb()
    .from("incidents")
    .select(COLS.incident)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  const incidents = (data ?? []) as unknown as Incident[];
  const ids = incidents.map((i) => i.id);

  const byIncident = new Map<string, { id: string; title: string; status: string; priority: string; sort_order: number }[]>();
  if (ids.length > 0) {
    const { data: actions, error: aErr } = await supabase
      .from("recovery_actions")
      .select("id,incident_id,title,status,priority,sort_order")
      .in("incident_id", ids);
    if (aErr) throw aErr;
    for (const a of (actions ?? []) as Array<{ incident_id: string; id: string; title: string; status: string; priority: string; sort_order: number }>) {
      const list = byIncident.get(a.incident_id) ?? [];
      list.push(a);
      byIncident.set(a.incident_id, list);
    }
  }
  const rank: Record<string, number> = { urgent: 0, high: 1, normal: 2, low: 3 };
  const items: IncidentListItem[] = incidents.map((inc) => {
    const actions = byIncident.get(inc.id) ?? [];
    const open = actions
      .filter((a) => a.status !== "completed")
      .sort((a, b) => (a.status === "in_progress" ? -1 : 0) - (b.status === "in_progress" ? -1 : 0) || a.sort_order - b.sort_order || rank[a.priority] - rank[b.priority]);
    return {
      ...inc,
      actions_total: actions.length,
      actions_completed: actions.filter((a) => a.status === "completed").length,
      next_action_title: open[0]?.title ?? null,
    };
  });
  return ok(items);
});
