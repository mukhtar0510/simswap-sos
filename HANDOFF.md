# Handoff: finishing SIMSwap SOS

For: @Highbee007
From: mukhtar0510

This file is your work list. The frontend and the core backend are written and build cleanly. What's left is connecting real services (Supabase, Gemini, Vercel), testing against them, and closing the security items below. Work top to bottom; each section says what "done" means.

---

## 0. Where things stand

**Works now (verified in the browser, demo mode, no `.env.local`):**
landing → "Continue with demo data" → dashboard → new incident form → case workspace → run analysis → review facts → evidence → identity map → generate recovery checklist → change step status (persists after reload) → generate and edit a complaint draft → sources → settings.

Demo mode runs entirely in the browser on fictional data (`src/lib/api/mock.ts`, stored in localStorage). It switches on automatically when Supabase env vars are missing, or when `NEXT_PUBLIC_DEMO_MODE=true`.

**Written but never run against real services:**
- `supabase/migrations/20260101000000_init.sql` (tables, RLS, storage bucket + policies)
- every route in `src/app/api/**`
- the Gemini adapter `src/lib/ai/gemini.ts` (the mock in `src/lib/ai/mock.ts` is used until `GEMINI_API_KEY` and `GEMINI_MODEL` are both set)
- real sign-in / sign-up (`src/components/AuthForm.tsx`)

**Checks that pass today:** `npx tsc --noEmit`, `npm run lint`, `npm run build`, `node --experimental-strip-types scripts/selfcheck.mjs`.

## 1. Get running locally

```bash
git clone https://github.com/mukhtar0510/simswap-sos.git
cd simswap-sos
npm install
cp .env.example .env.local   # leave it empty to start in demo mode
npm run dev                  # http://localhost:3000
```

Read `AGENTS.md`: this is **Next.js 16**. Middleware is `src/proxy.ts`, route `params` are Promises, and `cacheComponents` is on, so anything that reads runtime data (`useSearchParams`, `usePathname`, cookies) has to sit inside `<Suspense>`. The docs for the installed version are in `node_modules/next/dist/docs/`.

## 2. Supabase (you own this)

1. Create a Supabase project (region close to Nigeria, e.g. a European region). Invite mukhtar0510 with the minimum role.
2. Apply the schema. Either paste `supabase/migrations/20260101000000_init.sql` into the SQL editor, or with the CLI:
   ```bash
   npx supabase link --project-ref <ref>
   npx supabase db push
   ```
   Then run `supabase/seed.sql` (placeholder knowledge sources only).
3. Auth: enable email + password. Keep **Confirm email ON**. Set Site URL and redirect URLs to localhost and the Vercel domain.
4. Check the `evidence` storage bucket exists and is **private**.
5. Put the values in `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...      # server only, never NEXT_PUBLIC_
   NEXT_PUBLIC_DEMO_MODE=false
   ```
6. Run the Supabase Security Advisor and fix anything it flags.

**Done when:** you can sign up, sign in, create an incident, upload evidence, and reload to see it all, with real data in the tables.

## 3. Gemini (mukhtar0510 will send you the key privately)

- Put it in `.env.local` and in Vercel as `GEMINI_API_KEY`. Never commit it, never paste it in an issue or PR, never give it a `NEXT_PUBLIC_` name.
- Set `GEMINI_MODEL` to a current Gemini Flash model. Check the current model list in Google's docs; don't trust old names.
- Test in this order and fix `src/lib/ai/gemini.ts` where it breaks:
  1. `POST /api/incidents/:id/analyze` with a text note only.
  2. With a PNG screenshot (fictional), then a PDF. These go as `inlineData`.
  3. Structured output: the adapter sends Zod-derived JSON Schema via `responseJsonSchema`. If the model rejects nullable `anyOf` fields, simplify the schema in `src/lib/ai/schemas.ts`, but keep the Zod validation of the reply.
  4. Timeout and retry: set a tiny timeout and confirm the case goes to `failed_analysis` and that "Run analysis again" recovers it.
- Check the key's data-use terms. Victims upload screenshots that may contain OTPs or bank alerts, so use a paid tier whose terms exclude training use, and set a budget alert on the key.

**Done when:** analysis, recovery plan and complaint draft all work with the real model, and bad output shows the error/retry state instead of crashing.

## 4. Deploy on Vercel (you own this)

1. Import `mukhtar0510/simswap-sos` in Vercel. Framework: Next.js.
2. Add the env vars from section 2 and 3 for Production and Preview.
3. Leave `NEXT_PUBLIC_DEMO_MODE` unset or `false` in production. If you want a public demo, deploy a separate Vercel project with it set to `true`.
4. Add the Vercel domain to Supabase Auth redirect URLs.
5. Vercel limits function request bodies to **4.5 MB**, but the app accepts 10 MB uploads. Either lower the limit to 4 MB in `src/app/api/incidents/[id]/evidence/route.ts`, `src/lib/api/mock.ts` and the uploader copy, or do item S1 below (direct signed uploads), which removes the limit.

**Done when:** the production URL runs the full journey with a real account.

## 5. Security work (from the security review)

The review found nothing critical or high. These are the open items, in order:

- **S1 (medium): uploads and child-table writes can skip the API.** A signed-in user can call Supabase directly with the anon key and write to their own storage folder and their own rows. That skips the magic-byte check, the credential check and `canTransition`, and lets them fake provenance like `official_source`. It only affects their own data, but the labels shown in the UI can't be trusted. Fix:
  - drop the `authenticated` insert/update policies on `storage.objects` for the `evidence` bucket, and upload from the server (`createSignedUploadUrl` for an exact path, or the service-role client after `getOwnedIncident`);
  - `revoke insert, update` on the child tables (and on `incidents.status` and `incidents.summary`) from `authenticated`, and write those from the server with the service role after the ownership check. Only `src/lib/supabase/admin.ts` may create that client;
  - in `analyze`, re-check the downloaded bytes against `mime_type`.
- **S2 (medium): rate limiting is in memory per instance** (`src/lib/server/rate-limit.ts`). On Vercel this barely limits anything. Move it to Upstash Ratelimit or a Postgres counter, and add a per-user daily AI quota.
- **S3 (medium): add a Content-Security-Policy** in `next.config.ts` once you know the Supabase URL. The other security headers are already set. Start with `default-src 'self'; connect-src 'self' https://<project>.supabase.co; img-src 'self' data: blob: https://<project>.supabase.co; frame-ancestors 'none'; object-src 'none'; base-uri 'self'`, then check nothing breaks.
- **S4 (low):** `src/lib/server/respond.ts` passes a request with no `Origin` header and trusts `x-forwarded-host`. Require `Origin` on POST/PATCH/DELETE and compare it to an `APP_ORIGIN` env var.
- **S5 (low):** users can insert their own `audit_events` rows. Revoke insert from `authenticated` and write audit rows server-side.
- **S6 (low):** knowledge search in `src/app/api/knowledge/sources/route.ts` builds an `.or()` string. Also strip `" . : *`, or use two `.ilike()` calls.
- **S7:** `DELETE /api/account/data` deletes incidents and files but keeps the auth user and audit rows. Either add full account deletion (service role) or say so in the settings copy.

**Test plan with a live project (two test accounts, A and B):**
1. As A, try to read, update and delete B's incidents, evidence, facts, actions and complaints through the API **and** directly through Supabase with A's token. Everything must fail or return nothing.
2. As A, try to list, download, sign and delete files under B's storage folder. All must fail.
3. Confirm `getPublicUrl` on the evidence bucket doesn't serve files.
4. After S1, confirm A can no longer upload directly to their own folder or set `provenance='official_source'`.
5. Confirm `sb-*` cookies are `Secure` and `SameSite=Lax` in production.

## 6. Official sources (both of us, but please start it)

`supabase/seed.sql` and the demo data contain **placeholder** sources only, marked `needs_review`. Before any demo that shows guidance as official:
- find the current NCC consumer complaint process and the SIM replacement guidance, and each major provider's official SIM support page;
- copy the relevant passage into `knowledge_chunks`, set the real URL, `published_at`, `last_checked_at`, and `source_status = 'current'`;
- don't add deadlines, response times or phone numbers unless the official page states them, and record where each came from in `docs/SOURCE_REGISTER.md` (create it).

## 7. Smaller gaps

- No endpoint marks evidence as `reviewed`, so `extraction_status` stays `needs_review`. Add `PATCH /api/incidents/:id/evidence/:evidenceId` or set it when all its facts are reviewed.
- There's no UI to view or download an evidence file. The signed URL route exists (`GET .../evidence/:evidenceId/url`, typed as `EvidenceUrlResponse` in `src/types/api.ts`); add a "View file" button.
- No delete for facts, timeline events or complaint drafts.
- The dashboard calls `getIncident` for the focus case to work out what's missing. Adding `evidence_count`, `pending_facts` and `has_complaint` to the list response would save that request.
- Display name for real accounts is stored in Supabase user metadata. Fine for now; add `PATCH /api/profile` if you want it in `profiles`.
- Handle 429 `Retry-After` in the UI (show "try again in N seconds").
- `src/lib/server/audit.ts` never notices a failed insert (supabase-js returns `{ error }`, it doesn't throw). Check `error` and log it.
- `src/app/api/incidents/[id]/actions/[actionId]/route.ts` has a branch for `incident.status === "submitted"` that can never run (`submitted → in_progress` isn't an allowed transition). Remove it or route it through `action_required`.
- Tests: add vitest for `canTransition`, `detectSensitive`, the Zod AI schemas and `recovery-merge.ts`, and one Playwright run of the demo journey.

## 8. How we work

- Branch from `main`: `feat/<short-name>` or `fix/<short-name>`. One focused PR per item; the other person reviews.
- Before every PR: `npm run lint`, `npx tsc --noEmit`, `npm run build`.
- Don't change `src/types/domain.ts` or `src/types/api.ts` without telling the other person; both sides depend on them.
- Never commit `.env.local`, keys, or real personal data. Demo data stays fictional.
- Keep product claims honest: the app never detects, reverses or blocks a SIM swap, never secures accounts, and never submits complaints. See Appendix A of `docs/MASTER_PLAN.md`.

## Reference

- `docs/MASTER_PLAN.md`: product plan
- `docs/API_CONTRACT.md`: every route with sample JSON
- `docs/DATABASE_SCHEMA.md`: tables and RLS
- `docs/AI_BEHAVIOUR.md`: prompts, schemas, fallbacks
- `docs/SECURITY_AND_PRIVACY.md`: controls and retention
- `docs/DESIGN.md`: design tokens and rules
