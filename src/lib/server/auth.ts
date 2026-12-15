import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { demoDecision } from "./demo";
import { ApiHttpError } from "./respond";

export interface AuthContext {
  supabase: SupabaseClient;
  user: User;
}

/** Verifies the session with the Supabase Auth server (getUser) or throws 401. */
export async function requireUser(): Promise<AuthContext> {
  if (demoDecision() === "blocked") {
    throw new ApiHttpError("internal_error", "The backend is not configured.", 503);
  }
  if (!isSupabaseConfigured()) {
    throw new ApiHttpError("internal_error", "The backend is not configured.", 503);
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new ApiHttpError("unauthorized", "Please sign in to continue.");
  return { supabase, user: data.user };
}
