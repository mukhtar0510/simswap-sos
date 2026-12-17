import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { OFFICE_PROVIDER_IDS } from "@/types/office";
import { domainHint } from "@/lib/office/domains";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "@/lib/supabase/config";
import { allowedStaffDomains, isCompanyEmail } from "@/lib/server/office-domains";
import { rateLimit } from "@/lib/server/rate-limit";
import { ApiHttpError, ok, withErrors } from "@/lib/server/respond";

const Body = z.object({
  provider_id: z.enum(OFFICE_PROVIDER_IDS),
  email: z.string().trim().toLowerCase().email().max(254),
});

const LIMIT = { limit: 5, windowMs: 15 * 60_000 };

/** Rate-limit key for an anonymous request: a stable UUID-shaped hash of the email address. */
function emailKey(email: string): string {
  const h = createHash("sha256").update(`office-code:${email}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/**
 * POST /api/office/sign-in-code { provider_id, email }
 * Emails a 6-digit sign-in code to a staff member's company address. The address must be on the
 * network's company domain, which proves the person has a mailbox at that company. Only existing
 * staff accounts (created by an admin) get a code; the response is the same either way so the route
 * cannot be used to find out who is staff.
 */
export const POST = withErrors(async (request) => {
  if (!isSupabaseConfigured()) {
    throw new ApiHttpError("internal_error", "The office backend is not configured.", 503);
  }
  const { provider_id, email } = Body.parse(await request.json().catch(() => ({})));

  if (!isCompanyEmail(email, provider_id)) {
    throw new ApiHttpError(
      "validation_error",
      `Use your company email address (${domainHint(allowedStaffDomains(provider_id))}). Personal email addresses cannot sign in to the office desk.`,
      400,
    );
  }

  await rateLimit(emailKey(email), "office-sign-in-code", LIMIT);

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
  if (error) {
    if (error.status === 429) {
      throw new ApiHttpError("rate_limited", "Too many codes were requested. Wait a few minutes and try again.", 429, 60);
    }
    // Unknown address or sign-ups disabled: answer exactly like success.
    if (error.status !== 400 && error.status !== 422) {
      console.error("[office-sign-in-code] otp failed:", error.status, error.code ?? "");
      throw new ApiHttpError("internal_error", "We could not send the code. Try again in a moment.", 502);
    }
  }
  return ok({ sent: true as const });
});
