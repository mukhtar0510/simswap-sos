import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { safeNext } from "@/lib/server/redirect";

/**
 * Google sign-in landing (OAuth + PKCE). Supabase sends the browser here with `?code=`;
 * we exchange it for a session cookie and redirect to a same-origin `next` path.
 * On failure (user cancelled, expired code) we return to the right sign-in page with an error code.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));
  const failPage = next.startsWith("/office") ? "/office/login" : "/login";

  if (code && isSupabaseConfigured()) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }
  return NextResponse.redirect(new URL(`${failPage}?error=signin_failed`, origin));
}
