"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isDemoMode } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import { getDemoProfile, updateDemoProfile } from "@/lib/api/mock";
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
      const dn = (u.user_metadata as { display_name?: string } | undefined)?.display_name;
      return { email: u.email ?? null, displayName: dn ?? null, demo: false };
    },
  });

  async function signOut() {
    if (isDemoMode()) window.localStorage.removeItem(DEMO_KEY);
    else await createClient().auth.signOut();
    qc.clear();
    qc.setQueryData(qk.session, null);
  }

  return { session: q.data ?? null, isLoading: q.isLoading, signOut };
}

export async function updateDisplayName(name: string): Promise<void> {
  if (isDemoMode()) {
    updateDemoProfile(name);
    return;
  }
  const { error } = await createClient().auth.updateUser({ data: { display_name: name } });
  if (error) throw new Error(error.message);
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
