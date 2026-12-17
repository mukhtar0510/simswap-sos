import type { NextConfig } from "next";

/**
 * Content-Security-Policy built from NEXT_PUBLIC_SUPABASE_URL.
 * TODO: replace 'unsafe-inline' in script-src with a per-request nonce (needs proxy-generated nonce + dynamic rendering).
 * Dev additionally allows 'unsafe-eval' (React/Next dev tooling needs it).
 */
function buildCsp(): string {
  const isDev = process.env.NODE_ENV !== "production";
  let supabaseOrigin = "";
  let supabaseWs = "";
  try {
    const u = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
    supabaseOrigin = u.origin;
    supabaseWs = `wss://${u.host}`;
  } catch {
    /* Supabase not configured (demo mode): no extra origins */
  }
  const list = (...v: string[]) => v.filter(Boolean).join(" ");
  return [
    "default-src 'self'",
    `script-src ${list("'self'", "'unsafe-inline'", isDev ? "'unsafe-eval'" : "")}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${list("'self'", "data:", "blob:", supabaseOrigin)}`,
    "font-src 'self'",
    `connect-src ${list("'self'", supabaseOrigin, supabaseWs, isDev ? "ws://localhost:* ws://127.0.0.1:*" : "")}`,
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Email/password sign-in was replaced by Google; old password-reset links land on sign-in.
  async redirects() {
    return [
      { source: "/forgot-password", destination: "/login", permanent: false },
      { source: "/reset-password", destination: "/login", permanent: false },
      { source: "/auth/confirm", destination: "/login", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: buildCsp() },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
