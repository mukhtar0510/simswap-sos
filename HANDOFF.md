# Handoff: taking SIMSwap SOS live

For: @Highbee007
From: mukhtar0510
Last updated: 2026-12-17

**New on 2026-12-17:** customers sign in with **Google** (email/password, password reset and email confirmation are gone), and office staff sign in with a **6-digit code sent to their company email**, which proves they work for the network. Sections 2, 2a, 3, 5 and 6 are updated for this.

The app code is done: the light theme, Google sign-in, account settings, account deletion, the incident workflow, the API, security hardening and the Gemini adapter. What's left is connecting the real services and checking everything against them. **You own Supabase, the Gemini key setup, and the Vercel deployment.** Work through this file top to bottom. Each section ends with what "done" means.

Nothing below has been run against a live Supabase project or the real Gemini model yet, so expect to fix small things as you go. Put each fix in its own PR.

---

## 0. Before you start

```bash
git checkout main
git pull
npm ci            # use npm 11+ (node 22+). An older npm rewrites package-lock.json
npm run dev       # http://localhost:3000, demo mode while .env.local is empty
```

Your `backend` branch (lockfile update) is merged into `main`. Branch from `main` for new work: `feat/<name>` or `fix/<name>`.

Read `AGENTS.md`: this is **Next.js 16**. Middleware is `src/proxy.ts`, route `params` are Promises, and `cacheComponents` is on, so anything that reads runtime data (`useSearchParams`, `usePathname`, cookies) has to be inside `<Suspense>`. The docs for this exact version are in `node_modules/next/dist/docs/`.

Run these before every PR:

```bash
npm run lint
npx tsc --noEmit
npm run build
node --experimental-strip-types scripts/selfcheck.mjs
```

## 1. Supabase project

1. Create a project at supabase.com. Pick a region close to Nigeria (for example Frankfurt or London). Save the database password in a password manager.
2. Invite mukhtar0510 to the organization with the lowest role that works (Developer).
3. **Settings → API**: copy the Project URL, the `anon` public key and the `service_role` key. The service-role key bypasses all security rules. It goes only in `.env.local` and Vercel, never in the browser, a commit, an issue or a chat.

**Done when:** you have the three values stored safely.

## 2. Database

Apply the migrations **in order**, then the seed. You've probably already applied the first two; `db push` only applies what's missing.

Using the CLI (from the repo root):

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push          # applies supabase/migrations/* in order
```

Or paste each file into **SQL Editor** and run it:
1. `supabase/migrations/20260101000000_init.sql` creates tables, RLS, the private `evidence` bucket and the profile trigger.
2. `supabase/migrations/20260101000001_grant_data_api_access.sql` (yours) grants the API roles table access, which new Supabase projects no longer do by default.
3. `supabase/migrations/20261215000000_harden.sql` removes direct write access for signed-in users, so every write goes through the API with the service role. It narrows your grants back to read-only for signed-in users and grants the service role explicitly (new projects don't grant it by default either; without this every write fails). It adds ownership triggers, the database rate limiter (`rate_limits` and `hit_rate_limit`), and the 4 MB bucket limit.
4. `supabase/migrations/20261216000000_office_portal.sql` adds the separate telecom office portal tables, triggers, RLS, grants and 12 seeded offices (see section 2a).
5. `supabase/migrations/20261217000000_google_auth.sql` makes the profile trigger take the user's name from Google (`full_name` / `name`).
6. `supabase/seed.sql` adds **placeholder** knowledge sources (see section 7).

If the harden migration fails on the `storage.objects` policy drops or on `revoke execute`, run that part in the SQL Editor, which runs as the `postgres` role.

Then check:
- **Storage**: the `evidence` bucket exists, is **Private**, and has a 4 MB limit.
- **Advisors → Security Advisor**: no errors. Fix or explain any warnings in a PR.

**Done when:** all tables exist, RLS is on everywhere, and the Security Advisor is clean.

## 2a. Office portal staff accounts

Staff prove they work for a network by signing in with their **company email**:

1. At `/office/login` they choose their network and enter their work address.
2. `POST /api/office/sign-in-code` checks that the address is on that network's company domain. If it is, Supabase emails a 6-digit code (template in section 3). No password is involved.
3. They type the code. The browser verifies it with Supabase, then `/api/office/me` checks they are active staff of that network.
4. On **every** office request, `requireOfficeStaff` (`src/lib/server/office.ts`) checks three things: a confirmed email on the network's company domain, an active `office_staff` row, and an active office. A Gmail account with a staff row is still refused, and so is an `@mtn.com` account without one.

**Company domains:** these live in `src/lib/office/domains.ts` (`COMPANY_EMAIL_DOMAINS`). They are best public guesses (`mtn.com`, `mtnnigeria.net`, `ng.airtel.com`, `airtel.com`, `gloworld.com`, `9mobile.com.ng`). **Confirm each one with the provider before launch**, and add any subsidiary domains they use.

**Testing without a company mailbox:** set `OFFICE_TEST_EMAIL_DOMAINS=yourdomain.com` (server only, in `.env.local` or a Preview deployment). That domain is then accepted for every network. **Never set it in Production.**

**Adding a staff member** (an office admin asks you; there is no self sign-up):
1. **Authentication → Users → Add user → Send invitation** (or "Create new user" with "Auto confirm" on) with their company email. A user who was never added gets no code.
2. In **SQL Editor**:

```sql
insert into public.office_staff (user_id, office_id, full_name, email, role)
select id, 'mtn-ikeja', 'Ada Obi', email, 'agent'
from auth.users where email = 'ada.obi@mtn.com';
```

Office ids are in `public.telecom_offices` (e.g. `mtn-ikeja`, `airtel-opevi`, `glo-adeola`, `9mobile-lekki`). Roles: `agent`, `supervisor`, `office_admin`. Agents can claim unassigned cases and manage their own. Supervisors and office admins can assign any staff in their office, close or reopen cases, and change a recorded conclusive verification. Set `active = false` to revoke access straight away; it is checked on every request.

**Demo mode** (no Supabase keys): pick a network, use the prefilled demo address (`…@<network>.office`), and the demo code is filled in. No email is sent. Put `supervisor` or `admin` in the email to preview those roles.

**Office demo desk (works in production too):** `/office/demo` lets anyone pick a network and a role (agent or supervisor) and opens `/office/demo/desk` on fictional cases stored in that browser. It never calls `/api/office/*`, needs no staff account, and ends when the tab closes or the user presses "Leave demo". The flag is `sessionStorage["sos.office.demo.active"]` (`src/lib/office/session.ts`). `/office/dashboard` stays the real desk: a demo tab that lands there is sent back to `/office/demo/desk`, and opening `/office/login` ends the demo. Linked from the home page ("For network offices") and the staff sign-in page.

**Done when:**
- A real staff member gets a code at their company address, signs in, and sees only their office's cases.
- A Gmail address is refused at step 1.
- A company address that was never added gets no code.
- A customer's Google account gets 403 from `/api/office/me`.

## 3. Auth

Customers sign in with **Google** only. Email is used only to send office staff their sign-in codes.

1. **Google Cloud Console** (a project you both can access) → **APIs & Services**:
   - **OAuth consent screen**: External. App name "SIMSwap SOS", support email, your privacy and terms URLs (`/privacy`, `/terms`). Scopes: only `openid`, `email` and `profile`. Publish the app; while it is in "Testing", only listed test users can sign in.
   - **Credentials → Create OAuth client ID** → Web application:
     - Authorized JavaScript origins: `https://<prod-domain>` and `http://localhost:3000`
     - Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback` (Supabase shows the exact value on the Google provider page)
   - Copy the Client ID and Client secret. The secret goes only into Supabase, never into git or Vercel.
2. **Supabase → Authentication → Providers → Google**: Enable, then paste the Client ID and secret.
3. **Providers → Email**:
   - Keep it **enabled**; office sign-in codes need it.
   - Turn **"Allow new users to sign up" OFF**, so nobody can create an account by email. Staff are added by you (section 2a).
   - Set the email OTP length to **6** and the expiry to **600** seconds.
4. **URL Configuration**:
   - Site URL: your production URL, e.g. `https://simswap-sos.vercel.app`.
   - Redirect URLs, all of these:
     ```
     http://localhost:3000/auth/callback
     https://<prod-domain>/auth/callback
     https://*-<your-vercel-team>.vercel.app/auth/callback
     ```
5. **Emails → Templates → Magic Link**:
   - Subject: "Your SIM Office Desk sign-in code".
   - Body: paste `supabase/templates/office-sign-in-code.html`. It shows `{{ .Token }}`, the 6-digit code. The default template sends a link instead, which this flow does not use.
   - The other templates are unused now.
6. **SMTP Settings**:
   - Set up custom SMTP. The built-in sender allows only a few emails an hour, and staff codes must arrive reliably.
   - Resend works well: verify a domain you control and create an SMTP key.
   - Use a sender like `SIM Office Desk <no-reply@yourdomain>`.
   - Company mail filters (MTN, Airtel…) can quarantine new senders. Ask each provider's IT to allow-list the sender domain.
7. **Attack Protection**: keep the defaults. `/api/office/sign-in-code` already limits codes to 5 per email per 15 minutes.

`supabase/config.toml` mirrors all of this for local `supabase start`. Put the Google client values in `supabase/.env` as `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` and `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET`; it is git-ignored.

**Done when:**
- Locally, with `.env.local` filled in (section 5), "Continue with Google" on `/login` lands you on `/dashboard` with your Google name in Settings.
- Cancelling on the Google screen brings you back to `/login` with a "did not finish" message.
- Section 2a's checks pass.

## 4. Gemini

mukhtar0510 will send you the API key privately.

- Put it in `.env.local` and in Vercel as `GEMINI_API_KEY`. Never commit it, never give it a `NEXT_PUBLIC_` name, never paste it in an issue or PR.
- Set `GEMINI_MODEL` to a current Gemini Flash model from Google's model list. Don't copy an old model name from a blog post.
- Without both values the app uses the built-in mock AI, which is handy for testing everything else first.
- In Google AI Studio or Cloud Console, set a **budget alert** on the key. Use a paid tier whose terms exclude using prompts for training: victims upload screenshots that can contain bank alerts or codes.
- App-side limits are in `LIMITS` in `src/lib/server/rate-limit.ts`. That includes 50 AI-backed requests per user per day.

Test in this order and fix `src/lib/ai/gemini.ts` where it breaks:
1. Generate a summary with AI on a case with only a text note.
2. Add a fictional PNG screenshot, then a PDF. These are sent as `inlineData`.
3. Structured output: the adapter sends a JSON Schema built from Zod via `responseJsonSchema`. If the model rejects nullable `anyOf` fields, simplify `src/lib/ai/schemas.ts`, but keep the Zod check on the reply.
4. Lower `AI_TIMEOUT_MS` in `src/lib/ai/config.ts` to something tiny and confirm the case goes to "Analysis failed" and "Generate again" recovers it. Put the value back afterwards.

**Done when:** analysis, recovery checklist and complaint draft all work with the real model, and a bad reply shows the retry state instead of an error page.

## 5. Environment variables

`.env.local` for local work, and the same names in **Vercel → Project → Settings → Environment Variables** (Production and Preview):

| Name | Where it's used | Value |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser + server | `anon` key |
| `SUPABASE_SERVICE_ROLE_KEY` | **server only** | `service_role` key. Every write needs it; without it writes return 503 |
| `GEMINI_API_KEY` | **server only** | from mukhtar0510 |
| `GEMINI_MODEL` | server only | a current Gemini Flash model |
| `APP_ORIGIN` | server only | `https://<prod-domain>` (comma-separate extra domains). Mutating API calls from any other origin are refused |
| `NEXT_PUBLIC_DEMO_MODE` | browser + server | `false` |
| `ALLOW_DEMO_IN_PRODUCTION` | server only | `false` (see section 8) |
| `OFFICE_TEST_EMAIL_DOMAINS` | server only | **empty in Production.** Preview/local only, to test the office portal with a non-company mailbox (section 2a) |

The Google client ID and secret are **not** Vercel variables; they live only in Supabase (section 3).

The Content-Security-Policy in `next.config.ts` is built from `NEXT_PUBLIC_SUPABASE_URL` **at build time**, so set the variables before the first build and redeploy after changing them.

## 6. Deploy on Vercel

1. Vercel → Add New → Project → import `mukhtar0510/simswap-sos`. mukhtar0510 may need to grant Vercel access to the repo, or transfer the Vercel project to a team you both belong to.
2. Framework preset: Next.js. Build command and output: defaults. Node.js version: 22 or later.
3. Add the env vars from section 5, then deploy.
4. Copy the production URL into Supabase **Site URL** and redirect URLs, into the Google OAuth client's JavaScript origins (section 3), and into `APP_ORIGIN`. Redeploy.
5. Optional custom domain: add it in Vercel → Domains, then update the Supabase URLs and `APP_ORIGIN` to match.
6. Open the browser console on the live site and check for CSP violations. `script-src` still allows `'unsafe-inline'`; moving to nonces is a later task (TODO in `next.config.ts`).

**Done when:** the production URL works end to end with a real account: Continue with Google → create incident → upload evidence → analysis → checklist → complaint draft → delete account. Then the office portal: staff code sign-in → case queue.

## 7. Official sources (needed before showing guidance as "official")

`supabase/seed.sql` and the demo data only have **placeholder** sources marked "Needs review". Before any public demo:
- find the current NCC consumer complaint process, NCC guidance on SIM replacement, and each major provider's official SIM support page;
- add each as a `knowledge_sources` row with its real URL, `published_at` and `last_checked_at`, and copy the relevant passages into `knowledge_chunks`; set `source_status = 'current'` only after checking the live page;
- don't add deadlines, response times or phone numbers unless the official page states them;
- record each source and the date you checked it in `docs/SOURCE_REGISTER.md` (create it).

## 8. Demo mode

Demo mode runs the whole UI on fictional data kept in the browser, with no login. It's on when Supabase variables are missing or `NEXT_PUBLIC_DEMO_MODE=true`.
- In production it is **blocked** unless `ALLOW_DEMO_IN_PRODUCTION=true`.
- For a pitch, make a **separate** Vercel project from the same repo with `NEXT_PUBLIC_DEMO_MODE=true` and `ALLOW_DEMO_IN_PRODUCTION=true`, and no Supabase keys. Never turn it on in the real production project.

## 9. Security test plan (live project, two test accounts A and B)

1. As A, through the API **and** directly through Supabase with A's token: try to read, update and delete B's incidents, evidence, facts, actions and complaints. Everything must fail or return nothing.
2. As A directly through Supabase: try to insert or update any row, including A's own (for example `incidents.status`, or `incident_events.provenance = 'official_source'`). The only thing allowed is updating A's own incident fields like `user_description`. Everything else must be refused.
3. As A: try to upload to, list, download or delete files in B's storage folder, and to upload directly into A's own folder. All must fail. Uploads only work through the app.
4. `getPublicUrl` on the `evidence` bucket must not serve files.
5. Send POST/PATCH/DELETE to the API from another origin and with no `Origin` header. Expect 403.
6. Upload a 5 MB image and expect a clear "maximum 4 MB" message.
7. Hit "Generate summary with AI" repeatedly and expect a "try again in N seconds" message.
8. Delete account: the user disappears from Authentication → Users, the files are gone from storage, and a minimal `account_deleted` audit row remains.
9. In production, the `sb-*` cookies are `Secure` and `SameSite=Lax`.
10. Office portal: sign in as a customer account and open `/office/dashboard` and `/api/office/me`; both must fail (403 on the API). As a staff user of office A, try to read or update an office B case by id; expect 404. Directly through Supabase with a staff token, try to insert/update any office table; all writes must fail. With an office staff token, try to select `public.incidents`; it must return no rows.

## 10. Decisions you two need to make

- **Audit retention.** Minimal audit rows (user id, event name, time) are kept after account deletion. Choose a period, fill in `[RETENTION_PERIOD - OWNER TO DECIDE]` in `docs/SECURITY_AND_PRIVACY.md`, and add a scheduled cleanup (Supabase cron) to match.
- **Legal pages.** `/privacy` (rewritten 2026-12-16) and `/terms` are honest drafts marked "Draft — have this reviewed before public launch". Get them reviewed, fill in the backup retention and contact placeholders, then remove the draft note. `/faq` is written and does not show the draft note.
- **Support contact.** Add a real support email to the footer, FAQ and legal pages.

## 11. CSS, hooks and function audit (2026-12-16)

Fixes made in the office portal and customer evidence dialog:
- Office CSS: raised text contrast on muted small text and placeholders, darkened input borders to meet 3:1, removed unused rules and variables, enabled backdrop blur on the sticky top bar, and moved status/assignment/verification above the communication thread on narrow screens. The workspace badge now uses the inbound/outbound styles that already existed.
- Office hooks: fixed a stale-response race in `OfficePortal` where an older case load could overwrite a newer selected case. Added client-side required checks to the new-case form (the form has `noValidate`, and demo mode did not validate empty fields).
- Demo mode: added in-memory fallbacks for the session and demo database when `localStorage` is blocked, plus matching validation and credential checks in the demo backend.
- Customer evidence dialog: a failed evidence delete now keeps the dialog open so the error is visible. The trash button resets an old error before opening.
- Office redirect: `/office/dashboard` redirect no longer adds an unused `next` query parameter.

Still not verified: the migration and real staff auth against a live Supabase project; the full browser demo flow (login → claim → message → verify) in a real browser; and a visual check of the office dashboard/workspace on mobile and desktop. Run those before launch.

## 12. Home page, shadcn UI, provenance wording and public pages (2026-12-16)

What changed:
- **shadcn setup:** added `components.json` (style `new-york`, Tailwind v4, aliases to `@/components` and `@/lib/utils`) and dependencies `class-variance-authority`, `clsx`, `tailwind-merge` and `@radix-ui/react-slot`. Added `src/components/ui/badge.tsx` and `src/components/ui/alert.tsx` as shadcn components. `src/lib/utils.ts` `cn()` now uses `clsx` + `tailwind-merge`. `Alert` has extra `info`, `warning` and `success` variants that use the project tokens. Existing button/card/input/dialog/tabs keep their API so the rest of the app does not change. Do not re-install the `cn` or `radix-ui` packages that an earlier CLI run added; the checked setup uses the standard packages above.
- **Dark mode contrast:** `.glass-strong` had a hard-coded light gradient and stayed white behind light text in dark mode. Added `html[data-theme="dark"] .glass-strong` with dark glass tokens, plus dark `.surface-card` inset highlight and `.tilt-glare` overrides. Dark `--border-strong` is now `#667792` (3.92:1 on surface) and `--control-border` is `#8c9bb4` (6.33:1). Secondary buttons use `border-control-border`. Added `@custom-variant dark` driven by `data-theme` and shadcn token aliases (`primary-foreground`, `card`, `muted`, `destructive`, `ring`, etc.) in `src/app/globals.css`. After viewing headless screenshots, made `.glass-strong` 98%–96% opaque so scrolled text does not show through the sticky header, moved the hero floating chips so they do not cover case-file text, and added `overflow-x: clip` on `html`/`body` to remove mobile horizontal overflow from decorative shapes.
- **Provenance UI and wording:** `ProvenanceTag` now uses shadcn `Badge` with an icon, label and hover hint. Labels are Typed by you, Read by AI, Changed by you, Official source, Generated by AI and System (stored provenance values are unchanged). Overview facts: corrected facts show Changed by you and "AI originally read: …"; accepted/read facts show Read by AI; review states are Needs your check / Accepted by you / Changed by you / Rejected by you. Evidence files show Added by you; typed notes show Typed by you. The complaint editor shows Generated by AI plus Changed by you while there are unsaved edits. Recovery action notes also show Changed by you while edited. AI summaries, checklists and complaint drafts use shadcn `Alert` notices. Buttons and headings now say Generate summary with AI, Generate again, Generate checklist with AI, Generate draft with AI, and Facts AI read from your files. `AI_NOTICE` and `COMPLAINT_NOTE` in `src/lib/copy.ts` were reworded; the safety meaning is the same.
- **Home page (`src/app/page.tsx`):** new interactive demo (`src/components/home/DemoWalkthrough.tsx`) with 7 steps, an image/file upload section (accepted types, 4 MB, 25 per case, drag/drop/paste, large images shrunk, AI reads and you check, private storage, upload warning, demo-mode image limit), a provenance legend, safety limits, and FAQ/privacy links. The demo CTA shows only when `isDemoMode()` is true. No fake stats or proof claims.
- **Public pages:** added `/faq` (`src/app/(legal)/faq/page.tsx`) and rewrote `/privacy` (`src/app/(legal)/privacy/page.tsx`). `LegalPage` now accepts `eyebrow` and `draft` props; FAQ uses `draft={false}`, privacy/terms still show the legal draft note. Updated terms wording for the new labels. Footer now links Privacy Policy, Terms of Use, FAQ and the office staff sign in.
- **Docs updated:** `docs/DESIGN.md` (dark tokens and ratios, shadcn rules, provenance names), `docs/AI_BEHAVIOUR.md` (UI labels and wording table), `docs/SECURITY_AND_PRIVACY.md` (privacy/FAQ pages and placeholders), `docs/MASTER_PLAN.md` (implementation note), `README.md` and this file.

Checks run after these changes: `node --experimental-strip-types scripts/selfcheck.mjs`, `npx tsc --noEmit`, `npm run lint`, `npm run build` (see the commit or final message for results). Pages checked with HTTP requests: `/`, `/faq`, `/privacy`, `/terms`, `/login`, `/office/login`.

**Screenshot review follow-up (2026-12-16):** the home page header pill let scrolled content (the "Open the demo" button) show through in light and dark mode. Added a solid `.site-header` background in `globals.css` and applied it to the home and legal layout headers. Re-checked home screenshots at 1280px (light, dark, upload section) and 390px dark: the header no longer shows content behind it, and there is no horizontal overflow. `npx tsc --noEmit`, `npm run build` and `scripts/selfcheck.mjs` pass; `npm run lint` hung with no output on this machine (Node 26), so re-run it on Node 22. Still not done: a full browser screenshot review of every page and at 360px; real Supabase/Gemini checks.

## 13. Smaller follow-ups

- Evidence `extraction_status` never moves to `reviewed`. Set it once all facts from that file are reviewed, or add a PATCH route.
- There's no "View file" button for evidence yet. The signed-URL route exists: `GET /api/incidents/:id/evidence/:evidenceId/url`.
- No delete for individual facts, timeline events or complaint drafts.
- Users can still edit the eight allowed incident fields directly through Supabase, which skips the server's credential check. Database constraints still apply. Move those updates fully server-side if this matters.
- Tests: add vitest for `canTransition`, `detectSensitive`, the Zod AI schemas and `src/lib/incidents/recovery-merge.ts`, plus one Playwright run of the sign-up → incident → complaint journey.
- Error monitoring: add Sentry or Vercel's built-in logs and alerts before launch.

## 14. Bug scan and deployment prep (2026-12-16)

- Fixed a duplicate `id="provenance"` on the home page (the section and its heading shared one id, which broke `aria-labelledby`). The heading is now `provenance-heading`.
- Added `engines.node >= 22` to `package.json` to match the README and the Vercel setting.
- Removed the temporary screenshot helper and screenshot PNGs from the repo root; the working tree now holds only source, config and docs.
- Checked that no `.env*` file other than `.env.example` is tracked and that no API keys are in the source.
- Confirmed `.gitignore` covers `node_modules`, `.next`, `.env*`, `.vercel`, `*.tsbuildinfo` and `next-env.d.ts`.
- Deploy checklist for Vercel: set the variables from section 5 in Production and Preview, set Node.js to 22+, then build with `npm run build`. For the demo deployment, make a separate project with `NEXT_PUBLIC_DEMO_MODE=true`, `ALLOW_DEMO_IN_PRODUCTION=true` and no Supabase keys.

## 15. Ground rules

- Never commit `.env.local`, keys, or real personal data. Demo data stays fictional.
- Don't change `src/types/domain.ts` or `src/types/api.ts` without telling the other person; both sides depend on them.
- Keep product claims honest: the app never detects, reverses or blocks a SIM swap, never secures accounts, and never submits complaints for the user (`docs/MASTER_PLAN.md`, Appendix A).

## Reference

- `docs/API_CONTRACT.md`: every route, sample JSON, errors, limits
- `docs/DATABASE_SCHEMA.md`: tables, grants, RLS, triggers (customer and office portal)
- `docs/OFFICE_PORTAL_RESEARCH.md`: office portal research, features and staff provisioning
- `docs/SECURITY_AND_PRIVACY.md`: controls, retention, what's still open
- `docs/AI_BEHAVIOUR.md`: prompts, schemas, fallbacks
- `docs/DESIGN.md`: colours, tokens and UI rules
- `docs/MASTER_PLAN.md`: the product plan

## 13. Flat UI and mobile pass (2026-12-17)

- **Flat colour, same palette:** removed every gradient, glass blur, glow shadow, floating orb, grid wash, 3D tilt and looping animation. `globals.css` keeps the old class names (`glass`, `glass-strong`, `glass-ink`, `surface-card`, `btn-primary`) but each is now one solid colour with a hairline border; shadows are one short value per role. `--ink` (#111a2e) is the solid dark block. `AmbientBackground` is deleted; `TiltCard` is a plain wrapper; `HeroVisual` is a static card. The office login aside lost its radial gradient and the office top bar its blur.
- **Mobile:** single-row site headers (brand no longer wraps; the staff link is an icon below 640px), smaller hero heading and full-width hero buttons on phones, auth layout no longer overflows at 375px. Office desk: below 900px the sidebar is a compact header (brand + office, swipeable section tabs, account row); below 640px the case queue is stacked cards instead of a sideways-scrolling table; the login footnote is hidden on small screens.
- **Fix:** the demo supervisor (`tunde.bakare@…`) was shown as an agent; `demoRoleFromEmail` now maps the demo team's addresses.
- Checked in the browser at 375px (home, sign-in, dashboard, office demo start, demo desk queue and case) with no horizontal overflow; lint, `tsc` and `npm run build` pass. Not checked: dark mode screenshots of every page.


**Depth follow-up (2026-12-17):** brought back 3D, still with no gradients. The page sits on a cool off-white `--canvas` (#eef2f7; dark #080c13) so white `--card` surfaces stand out. Cards, panels and buttons have a solid bottom "edge" (`--edge`, `--primary-edge`, `--ink-edge`); buttons press down into it and `.lift` cards rise on hover. `TiltCard` tilts in 3D under a mouse again (not on touch or with reduced motion) and rests at the pose set by `--tilt-x/--tilt-y`. The home hero is a 3D stack: the case file over a green and an ink layer, with two labels at `translateZ(60px)`. The upload preview column is flat green, the "never enter" chips are flat red tints, and the safety panels tilt. The office portal got the same raised edges and pressable buttons (`--of-edge`, `--of-accent-edge`), turned off under forced colours.
