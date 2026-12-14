import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

type Meta = Record<string, string | number | boolean | null>;

/**
 * Inserts a minimal audit event. Metadata must be small identifiers/flags only:
 * never evidence contents, descriptions, prompts or credentials. Failures never break the request.
 */
export async function audit(
  supabase: SupabaseClient,
  userId: string,
  eventName: string,
  incidentId: string | null = null,
  metadata: Meta = {},
): Promise<void> {
  const safe: Meta = {};
  for (const [k, v] of Object.entries(metadata).slice(0, 10)) {
    safe[k.slice(0, 40)] = typeof v === "string" ? v.slice(0, 80) : v;
  }
  try {
    await supabase
      .from("audit_events")
      .insert({ user_id: userId, incident_id: incidentId, event_name: eventName, metadata: safe });
  } catch {
    console.error("[audit] failed to write audit event", eventName);
  }
}
