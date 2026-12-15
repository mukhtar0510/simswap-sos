import "server-only";
import { hasServiceDb, serviceDb } from "./db";

type Meta = Record<string, string | number | boolean | null>;

/**
 * Inserts a minimal audit event (service role: `authenticated` cannot insert into audit_events).
 * Metadata must be small identifiers/flags only: never evidence contents, descriptions, prompts or
 * credentials. Failures are logged (event name + error code only) and never break the request.
 */
export async function audit(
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
    if (!hasServiceDb()) {
      console.error("[audit] skipped (service role not configured):", eventName);
      return;
    }
    const { error } = await serviceDb()
      .from("audit_events")
      .insert({ user_id: userId, incident_id: incidentId, event_name: eventName, metadata: safe });
    if (error) console.error("[audit] insert failed:", eventName, error.code ?? "unknown");
  } catch {
    console.error("[audit] failed to write audit event", eventName);
  }
}
