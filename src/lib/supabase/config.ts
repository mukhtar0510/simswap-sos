/** Public Supabase config. Safe for the browser (anon key is RLS-restricted). */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

/**
 * Demo mode: the UI runs on local fictional data (src/lib/api/mock.ts) with no backend.
 * On when NEXT_PUBLIC_DEMO_MODE=true, or automatically when Supabase is not configured.
 */
export function isDemoMode(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "true" || !isSupabaseConfigured();
}
