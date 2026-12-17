"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isDemoMode } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import { getDemoProfile } from "@/lib/api/mock";
import { qk } from "@/lib/api/hooks";

const DEMO_KEY = "sos.demo.session";

export interface Session {
  email: string | null;
  displayName: string | null;
  demo: boolean;
}

export function startDemoSession() {
  window.localStorage.setItem(DEMO_KEY, "1");
}

export function useAuth() {
  const qc = useQueryClient();
  const q = useQuery<Session | null>({
    queryKey: qk.session,
    staleTime: 60_000,
    queryFn: async () => {
      if (isDemoMode()) {
        if (window.localStorage.getItem(DEMO_KEY) !== "1") return null;
        return { email: null, displayName: getDemoProfile().display_name, demo: true };
      }
      const { data } = await createClient().auth.getSession();
      const u = data.session?.user;
      if (!u) return null;
      const meta = (u.user_metadata ?? {}) as { display_name?: string; full_name?: string; name?: string };
      const dn = meta.display_name || meta.full_name || meta.name || null;
      return { email: u.email ?? null, displayName: dn, demo: false };
    },
  });

  async function signOut() {
    if (isDemoMode()) window.localStorage.removeItem(DEMO_KEY);
    else {
      try {
        // Local scope: also works right after the account was deleted on the server.
        await createClient().auth.signOut({ scope: "local" });
      } catch {
        /* nothing more to clear */
      }
    }
    qc.clear();
    qc.setQueryData(qk.session, null);
  }

  return { session: q.data ?? null, isLoading: q.isLoading, signOut };
}

/**
 * Starts Google sign-in through Supabase. The browser leaves the site and comes back to
 * /auth/callback, which exchanges the code for a session and redirects to `next`.
 * Resolves only if the redirect could not start.
 */
export async function signInWithGoogle(next: string): Promise<{ error: string | null }> {
  try {
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo, queryParams: { prompt: "select_account" } },
    });
    if (error) return { error: "Google sign-in could not start. Try again in a moment." };
    return { error: null };
  } catch {
    return { error: "Google sign-in could not start. Check your connection and try again." };
  }
}

/** One-time messages that survive a redirect (e.g. after deleting an account). */
export type FlashKey = "account_deleted";
const FLASH_KEY = "sos.flash";

export function setFlash(key: FlashKey) {
  try {
    window.sessionStorage.setItem(FLASH_KEY, key);
  } catch {
    /* storage unavailable: the message is optional */
  }
}

export function takeFlash(): FlashKey | null {
  try {
    const v = window.sessionStorage.getItem(FLASH_KEY);
    if (v) window.sessionStorage.removeItem(FLASH_KEY);
    return v === "account_deleted" ? v : null;
  } catch {
    return null;
  }
}

/** Only allow same-site relative redirects. */
export function safeNext(next: string | undefined | null): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return "/dashboard";
  try {
    const u = new URL(next, "http://local.invalid");
    if (u.origin !== "http://local.invalid") return "/dashboard";
    const out = u.pathname + u.search + u.hash;
    // Check the normalized result too: "/.//evil.com" normalizes to "//evil.com".
    if (!out.startsWith("/") || out.startsWith("//") || out.startsWith("/\\") || /[\u0000-\u001f\s]/.test(out)) return "/dashboard";
    return out;
  } catch {
    return "/dashboard";
  }
}
