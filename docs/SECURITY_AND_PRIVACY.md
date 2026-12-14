# Security and privacy

## Controls
- Auth: Supabase session; every route calls `requireUser()` (server-verified `getUser()`). `src/proxy.ts` redirects anonymous page visits (skipped in demo mode); it is not the authorization layer.
- Authorization: `getOwnedIncident()` checks `user_id` explicitly and RLS enforces it again. Foreign resources return 404.
- RLS on all tables; private `evidence` bucket with per-user path policies; 60-second signed URLs.
- Uploads: allow-list, 10 MB, declared type must equal magic-byte type, random storage names, sanitised file names, text files scanned for credentials.
- Validation: Zod on every body; strict PATCH schemas; credential guard on free text.
- CSRF: mutating requests with a foreign `Origin` are rejected.
- Rate limiting: in-memory token bucket per user+route (`src/lib/server/rate-limit.ts`). Per-instance only; production needs a shared store (e.g. Upstash Redis).
- Errors: only fixed safe messages reach clients; internals logged server-side as name + truncated message.
- Secrets: `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are read only in `server-only` modules. The admin client is currently unused by routes.
- Audit: `audit_events` stores event names and small flags only (no evidence content, descriptions, prompts).
- AI: no credentials in prompts, outputs validated, model never makes permission/status decisions.

## Retention and deletion
- Evidence files and rows are deleted with the incident (`DELETE /api/incidents/:id`) or individually; `DELETE /api/account/data` removes all incidents and files and purges leftover storage objects. Audit events are retained (they hold no content) unless the auth user is deleted (cascade).
- No automatic expiry is implemented yet; decide a retention period before launch.

## Known limitations
- Images/PDFs sent to Gemini cannot be scanned for credentials.
- Credential detection is heuristic.
- Gemini terms/data-retention for the chosen tier must be reviewed.
