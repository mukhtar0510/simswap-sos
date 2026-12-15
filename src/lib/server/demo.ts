import { isDemoMode } from "@/lib/supabase/config";

export type DemoDecision = "off" | "on" | "blocked";

/**
 * Server-side demo-mode decision. Demo mode (NEXT_PUBLIC_DEMO_MODE=true, or Supabase not configured)
 * is refused in production unless ALLOW_DEMO_IN_PRODUCTION=true (server-only env, never NEXT_PUBLIC_).
 * "blocked" means: demo requested/implied in production without the explicit opt-in; callers must
 * refuse to serve (proxy returns 503) rather than silently fall back to unauthenticated demo pages.
 * Note: the browser bundle still inlines NEXT_PUBLIC_DEMO_MODE at build time; the proxy is the enforcement point.
 */
export function demoDecision(): DemoDecision {
  if (!isDemoMode()) return "off";
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_IN_PRODUCTION !== "true") return "blocked";
  return "on";
}
