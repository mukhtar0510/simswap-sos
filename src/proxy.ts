import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { demoDecision } from "@/lib/server/demo";

const PROTECTED = ["/dashboard", "/incidents", "/knowledge", "/settings", "/reset-password"];
const OFFICE_PROTECTED = ["/office/dashboard"];

/**
 * Refreshes the Supabase session cookie and redirects anonymous users to /login.
 * Demo mode bypasses auth, but is refused in production unless ALLOW_DEMO_IN_PRODUCTION=true (server-only env).
 * /auth/* (email-link landing routes) is not protected: it creates the session.
 */
export async function proxy(request: NextRequest) {
  const demo = demoDecision();
  if (demo === "blocked") {
    return new NextResponse("Demo mode is disabled in production. Configure Supabase or set ALLOW_DEMO_IN_PRODUCTION=true.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
  if (demo === "on") return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;
  const isOffice = OFFICE_PROTECTED.some((p) => path === p || path.startsWith(p + "/"));
  const isProtected = isOffice || PROTECTED.some((p) => path === p || path.startsWith(p + "/"));
  if (!data.user && isProtected) {
    const url = request.nextUrl.clone();
    const next = path + request.nextUrl.search;
    url.pathname = isOffice ? "/office/login" : "/login";
    url.search = "";
    if (!isOffice) url.searchParams.set("next", next);
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
