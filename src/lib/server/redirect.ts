/**
 * Same-origin redirect guard for the `next` query parameter. Pure module (no imports) so
 * scripts/selfcheck.mjs can test it. Mirrors safeNext in src/lib/auth.ts (a client module).
 * Returns a relative path that is safe to redirect to, or `fallback`.
 */
export function safeNext(next: string | undefined | null, fallback = "/dashboard"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  if (/[\u0000-\u001f\u007f\s]/.test(next)) return fallback;
  try {
    const u = new URL(next, "http://local.invalid");
    if (u.origin !== "http://local.invalid") return fallback;
    const out = u.pathname + u.search + u.hash;
    // Check the normalized result too: "/.//evil.com" normalizes to "//evil.com".
    if (!out.startsWith("/") || out.startsWith("//") || out.startsWith("/\\") || /[\u0000-\u001f\u007f\s\\]/.test(out)) return fallback;
    return out;
  } catch {
    return fallback;
  }
}
