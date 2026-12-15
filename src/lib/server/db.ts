import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApiHttpError } from "./respond";

let cached: SupabaseClient | null = null;

export function hasServiceDb(): boolean {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL);
}

/**
 * Privileged (service-role) client: BYPASSES RLS and column grants. The `authenticated` role has no
 * INSERT/UPDATE on application tables (see 20261215000000_harden.sql), so every write goes through here.
 * Rules for callers:
 *  - verify the caller with requireUser() and the incident with getOwnedIncident() (user's RLS client) FIRST;
 *  - never take user_id / incident_id from the request body;
 *  - scope every write explicitly with .eq("user_id", user.id) and .eq("incident_id", incident.id).
 */
export function serviceDb(): SupabaseClient {
  if (!hasServiceDb()) throw new ApiHttpError("internal_error", "The backend is not configured.", 503);
  cached ??= createAdminClient();
  return cached;
}
