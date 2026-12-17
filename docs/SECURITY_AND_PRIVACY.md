# Security and privacy

## Controls
- Auth: Supabase session; every route calls `requireUser()` (server-verified `getUser()`). `src/proxy.ts` redirects anonymous page visits (`/auth/*` is open because it creates the session); it is not the authorization layer.
- Customer sign-in is Google OAuth only (Supabase, PKCE). `/auth/callback` (`exchangeCodeForSession`) redirects only to same-origin relative paths (`src/lib/server/redirect.ts`, checked after URL normalisation). Failures go to `/login?error=signin_failed`. The app stores no customer passwords.
- Office staff sign-in: a 6-digit email code to a company address. `/api/office/sign-in-code` refuses non-company domains and never reveals whether an address is staff. `requireOfficeStaff` re-checks on every office request that the account's email is confirmed and on the office network's company domain, plus an active `office_staff` row. Company domains are in `src/lib/office/domains.ts`; `OFFICE_TEST_EMAIL_DOMAINS` must be empty in production.
- Authorization: `getOwnedIncident()` checks `user_id` explicitly (on the user's RLS client) and RLS enforces it again. Foreign resources return 404.
- Writes: the `authenticated` database role is read-only on application data (see `supabase/migrations/20261215000000_harden.sql`). Every write goes through `serviceDb()` (`src/lib/server/db.ts`) after validation and an ownership check, and is explicitly scoped by `user_id` and `incident_id`. Ids are never taken from request bodies. This closes S1/M2: a user can no longer skip magic-byte, credential or status-machine checks, or forge `provenance`, by calling Supabase directly.
- Storage: private `evidence` bucket; no direct upload/update/delete policies; uploads are validated and written by the server; 60-second signed URLs after an ownership check. `analyze` re-sniffs downloaded bytes against the recorded `mime_type` and skips mismatches.
- DB integrity triggers: child rows must belong to the incident's owner; `source_evidence_id` must belong to the same incident.
- Uploads: allow-list, 4 MB, declared type must equal magic-byte type, random storage names, sanitised file names, text files scanned for credentials.
- Validation: Zod on every body; strict PATCH schemas; credential guard on free text (including profile display name).
- CSRF: mutating requests (POST/PATCH/PUT/DELETE) need an `Origin` matching `APP_ORIGIN` (or the request's own origin when unset), or `Sec-Fetch-Site: same-origin`. `x-forwarded-host` is not trusted.
- Rate limiting: Postgres fixed-window counters (`public.hit_rate_limit`, service role only), shared across instances, plus a per-user daily AI quota (50). Config: `LIMITS` in `src/lib/server/rate-limit.ts`. Falls back to per-instance memory only when the service key is missing (local dev) or the RPC fails (logged).
- Headers: Content-Security-Policy (from `NEXT_PUBLIC_SUPABASE_URL`), X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, HSTS.
- Errors: only fixed safe messages reach clients; internals logged server-side as name + truncated message.
- Secrets: `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are read only in server-only modules.
- Audit: `audit_events` stores event names and small flags only (no evidence content, descriptions, prompts). Only the server inserts. Insert failures are logged (event name + error code) and never break the request.
- Demo mode: refused in production unless `ALLOW_DEMO_IN_PRODUCTION=true` (server-only env). The proxy answers 503 and API routes refuse to run. Do not set it on the real deployment.
- AI: no credentials in prompts, outputs validated, model never makes permission/status decisions.

## Retention and deletion
- Evidence files and rows are deleted with the incident (`DELETE /api/incidents/:id`) or individually; `DELETE /api/account/data` removes all incidents and files and purges leftover storage objects (recursively, paged) but keeps the account.
- `DELETE /api/account` (body `{ "confirm": "DELETE" }`) removes every storage object under `{user_id}/`, all incidents (children cascade), the profile and the auth user, then clears the session cookies.
- **Retained after account deletion:** `audit_events` rows (the harden migration drops the FK on `user_id` so they survive). Each row holds only: the user's opaque UUID, an optional incident UUID, an event name (for example `incident_created`, `account_deleted`), a few small flags/counts, and a timestamp. No names, emails, descriptions, file names or evidence. The UUID is pseudonymous: with no remaining account it cannot be linked to a person by this database alone.
- **Audit retention period: `[RETENTION_PERIOD - OWNER TO DECIDE, e.g. 12 months]`.** No automatic purge exists yet. Once decided, add a scheduled `delete from public.audit_events where created_at < now() - interval '...'` (Supabase cron) and state it in the privacy policy. `rate_limits` rows are pruned automatically after two days.
- Backups and Supabase platform logs follow Supabase's own retention; check the plan.
- No automatic expiry of incident data is implemented; decide a retention period before launch.

## Fixed in the hardening pass
S1 and M2 (direct writes skipping API checks), S2 (shared rate limiting plus daily AI quota), S3 (CSP), S4 (Origin required and compared to `APP_ORIGIN`), S5 (audit insert revoked, writes checked), S6 (no `.or()` string building in knowledge search), S7 (full account deletion), audit error handling, the dead `submitted` branch, status compare-and-swap (two concurrent requests cannot both win a transition), and `/reset-password` protection (password reset was later removed with the move to Google sign-in).

## Public privacy and FAQ pages (2026-12-16)
- `src/app/(legal)/privacy/page.tsx` was rewritten on 2026-12-16. It covers account data, incident records, evidence files, AI-generated material, minimal activity records, office portal records, storage (Supabase private storage, Vercel, office tables separate, customer incident records not visible to office staff), Gemini processing, demo-mode browser storage, sharing, deletion, cookies, security and the not-legal-advice limit.
- `src/app/(legal)/faq/page.tsx` is new. It answers common questions about the upload feature and limits (PNG/JPEG/WebP/PDF/TXT, 4 MB, 25 per case, large images shrunk in browser), AI labels and wording, demo mode, privacy, the separate office portal, payment details and starting an account.
- `src/components/SiteFooter.tsx` links Privacy Policy, Terms of Use, FAQ and the office staff sign in. The home page links FAQ from the header and body.
- `/privacy` and `/terms` still show the "Draft — have this reviewed before public launch" note. Retention periods, backup retention and contact details remain placeholders and must be filled in before public launch. The FAQ is not a legal draft and does not show that note.

## Remaining / known limitations
- The privacy policy and terms are still drafts that need legal review; support contact and retention periods are not final.
- Dark mode contrast was checked by token ratios and source review, not by a full browser screenshot pass of every page.
- The CSP still allows `'unsafe-inline'` scripts (Next inline bootstrap). TODO: nonce-based CSP via the proxy.
- Direct `incidents` UPDATE by the user remains possible for the eight granted columns (own data, DB CHECK constraints apply, but the credential guard does not). Revoke that grant too if you want zero direct writes.
- Uploads are limited to 4 MB because they pass through the Vercel function. Signed direct uploads would lift this (not built).
- Rate-limit counters count denied hits too; fixed windows allow a burst at a window boundary.
- `profiles.email` is set at signup and is not updated on email change; the API always returns the auth user's email.
- Images/PDFs sent to Gemini cannot be scanned for credentials.
- Credential detection is heuristic.
- Gemini terms/data-retention for the chosen tier must be reviewed.
- None of the database or auth behaviour has been run against a live Supabase project. Run the two-account test plan (HANDOFF section 5) after applying the migration.
