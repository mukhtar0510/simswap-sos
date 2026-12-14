import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { IncidentContext, SummaryInput } from "@/lib/ai/types";
import type { Incident } from "@/types/domain";

export function toContext(i: Incident): IncidentContext {
  return {
    incident_type: i.incident_type,
    status: i.status,
    confirmation_state: i.confirmation_state,
    provider_name: i.provider_name,
    occurred_at: i.occurred_at,
    occurred_at_uncertain: i.occurred_at_uncertain,
    has_number_access: i.has_number_access,
    reference_number: i.reference_number,
    user_description: i.user_description,
  };
}

export async function loadAiInputs(supabase: SupabaseClient, incidentId: string) {
  const [facts, events, deps, actions] = await Promise.all([
    supabase.from("extracted_facts").select("field,value,confidence,review_state,corrected_value").eq("incident_id", incidentId).neq("review_state", "rejected"),
    supabase.from("incident_events").select("event_type,description,event_at,provenance").eq("incident_id", incidentId).order("event_at"),
    supabase.from("identity_dependencies").select("service_name,group,status").eq("incident_id", incidentId),
    supabase.from("recovery_actions").select("title,status").eq("incident_id", incidentId),
  ]);
  for (const r of [facts, events, deps, actions]) if (r.error) throw r.error;
  return {
    facts: (facts.data ?? []) as unknown as SummaryInput["facts"],
    timeline: (events.data ?? []) as unknown as SummaryInput["timeline"],
    dependencies: (deps.data ?? []) as unknown as Array<{ service_name: string; group: string; status: string }>,
    completedActions: ((actions.data ?? []) as Array<{ title: string; status: string }>).filter((a) => a.status === "completed").map((a) => a.title),
  };
}

/** Parses a model-provided date; returns an ISO string or null. */
export function normaliseDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const t = Date.parse(value);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}
