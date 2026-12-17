# SIM Office Staff Portal — Research and Build Notes

## Goal
Give SIM office staff (MTN, Airtel, Glo, 9mobile) a separate sign-in, case queue and case workspace. Staff see reports for their own office, verify identity through the official steps, and record whether a SIM replacement was found. The customer still submits their own complaint through official channels.

## What the research says

### 1. Identity checks come first (Nigeria rules)
The NCC SIM Replacement Guidelines 2022 set out the process for SIM replacement, including:
- Verify the subscriber's NIN through NIMC.
- Use biometric or facial verification and record the result.
- For a proxy replacement, check both parties, the proxy authorisation letter, the owner's NIN, and details such as last recharge or frequently dialled numbers.
- Keep a case record of the process.

Source: NCC — Business Rules & Operational Processes for the Implementation of the SIM Replacement Guidelines 2022
https://www.ncc.gov.ng/sites/default/files/2024-10/Legal-Guidelines-Business_Rules_SIM_Replacement_202204.pdf

NCC press release on the SIM replacement policy (NIN, NIMC verification, guidelines):
https://www.ncc.gov.ng/media-centre/press-releases/press-release-sim-replacement-policy-nigerian-telecommunications

### 2. Staff portals combine care tools, checks and audit
A telecom care and franchise portal case study describes these staff features:
- One portal for agents, franchise staff and supervisors instead of many separate systems.
- Role-based access for agents, supervisors and franchisees.
- Verification gates on sensitive operations such as SIM swap.
- A full audit trail of every action on every customer.
- Guided workflows that cut handling time.

Source: NetSingularity — Customer Care & Franchise Enablement Portal
https://netsingularity.tech/resources/case-studies/customer-care-franchise-enablement-portal

MTN Nigeria's SIM swap page shows the in-store process and the "Welcome Back" replacement form:
https://www.mtn.ng/sim/sim-swap

### 3. Agent apps already handle registration and SIM swap
TNM's agent app lets authorised agents do customer registration, SIM swap requests and mobile money operations with identity checks and KYC compliance. This confirms staff need a guided workflow, not just a list of names.

Source: TNM — Agent App
https://tnm.co.mw/personal/downloads/apps/agent-app/

### 4. AI checks can help, but staff decide
A SIM swap check agent use case shows a checklist per request and a fraud desk view for requests with a recent SIM change or account change. A member of staff still approves or refuses every swap.

Source: Katonic — SIM swap check agent for telcos
https://www.katonic.ai/use-cases/telecom-sim-swap-check-agent

## What is built now

### Separate portal
- Own route tree: `/office/login`, `/office/dashboard`, `/office` (redirect).
- Own design: `src/app/office/office.css` scoped under `.office-portal` (navy rail, white panels, blue accent, fixed light theme). No customer design tokens or consumer components.
- Own auth: Supabase Auth + an active `office_staff` row. Customer accounts get 403 from `/api/office/*`.
- Own API: `/api/office/*` with office-scoped queries. Staff cannot read `public.incidents` through this portal.
- Own tables: `telecom_offices`, `office_staff`, `office_cases`, `office_case_messages`, `office_case_notes`, `office_case_events` (migration `20261216000000_office_portal.sql`).
- Demo fallback: no Supabase keys needed. When Supabase is not configured (or `NEXT_PUBLIC_DEMO_MODE=true`), `src/lib/office/client.ts` uses the browser-only backend in `src/lib/office/demo.ts`, which mirrors the server rules and stores fictional cases in `localStorage`.

### Features
- Office login: choose network (logo), enter a company email on that network's domain, then the 6-digit code emailed to it (proof of employment). Demo: address `…@<network>.office` and code `246810` are prefilled; emails containing `supervisor` or `admin` preview those roles.
- Case queue: office-scoped, search by case ref / customer / phone / report, status chips, assignee filter, stats.
- New case form: customer details, report type, priority, summary and evidence summary; starts as `new`.
- Case workspace: customer summary, status actions, priority, assignment, customer communication log, internal notes, provider verification checklist, audit trail.
- Assignment rules: agents can claim unassigned cases or release/adjust their own; supervisors and office admins can assign any active staff member in the office. Assigning a `new` case opens it.
- Status rules: `new` → `open` / `waiting_customer`; `open` ↔ `waiting_customer`; `open`/`waiting_customer` → `closed`; `resolved` → `open` / `closed`; `closed` → `open`. Resolving only happens through a conclusive verification decision. Closing or reopening a resolved/closed case needs a supervisor or office admin.
- Customer communication: logged messages (direction, channel, subject, body, optional "waiting on customer reply"). Templates are starting points. **The portal does not send email or SMS.** Outbound message marked as awaiting reply moves `new`/`open` → `waiting_customer`; an inbound message moves `waiting_customer` → `open`.
- Verification checklist: NIN check, biometric check, form review, proxy authorisation (checkboxes only). Conclusive decisions (`replacement_confirmed_unauthorized` / `no_replacement_found`) require NIN + biometric checks, resolve the case and update `customer_confirmation_state` (`provider_confirmed` / `provider_denied`). `unable_to_verify` records checks without resolving and resets confirmation.
- Audit trail: append-only `office_case_events`; every create, status change, priority change, assignment, message, note and verification writes an event server-side.
- Credential guard: free-text fields reject passwords, PINs, OTPs, BVN and card numbers (same guard as the customer app). Raw NIN/biometrics are never collected.

## Backend setup

1. Apply the migration `supabase/migrations/20261216000000_office_portal.sql` after the customer migrations (`npx supabase db push`, or paste into SQL Editor). It creates the office tables, triggers, RLS, grants and the 12 seeded offices.
2. Invite staff users in **Authentication → Users** with their company email. Copy each user's UUID.
3. Insert a matching row into `public.office_staff`, for example:

```sql
insert into public.office_staff (user_id, office_id, full_name, email, role)
values ('<auth-user-uuid>', 'mtn-ikeja', 'Ada Obi', 'ada.obi@mtn.example', 'agent');
```

Roles: `agent`, `supervisor`, `office_admin`. Office IDs come from the seed / `src/lib/office/catalog.ts` (e.g. `mtn-ikeja`, `airtel-opevi`, `glo-adeola`, `9mobile-lekki`). Set `active = false` to revoke access without deleting the auth user. The migration has not been tested on a live Supabase project yet.

4. No new environment variables are needed beyond the existing Supabase variables. In production, do not enable demo mode for the real deployment; if you deploy a pitch demo without Supabase keys, set `ALLOW_DEMO_IN_PRODUCTION=true` and `NEXT_PUBLIC_DEMO_MODE=true` on a separate project.

## Shared UI note (2026-12-16)

The customer app now uses shadcn Badge and Alert primitives with shared semantic tokens. The office portal keeps its own stylesheet (`src/app/office/office.css`) and its own `.of-*` classes. It does not import the customer shadcn components. The shared dark-mode contrast fixes live in `src/app/globals.css` (the customer theme); the office portal has its own light palette and was audited separately in section 11 of `HANDOFF.md`.

## Audit notes (2026-12-16)
- CSS: muted small-text and placeholder colours were darkened to pass 4.5:1; input/button borders use a stronger border for 3:1 UI contrast; unused classes and variables removed; mobile layout shows status, assignment and verification before the message thread; sticky top bar has backdrop blur.
- Hooks/functions: stale case-load responses are ignored with a request counter; the new-case form validates required fields before calling the API/demo store; demo validation and credential checks match the server; saved demo session/data stay in memory when `localStorage` is blocked.
- Customer app: the evidence delete dialog stays open on error so the error text is visible.

## Not built yet / limits
- No live customer incident sharing or sync back to the customer app yet; office cases are separate records.
- No realtime updates, file/evidence viewer, export, or shift handover.
- No second-person approval beyond the supervisor/office-admin role gates.
- The portal does not send messages; staff log messages sent through official channels.
- Supabase migration and staff auth have not been tested against a live database.

## Security and privacy notes
- This portal uses fictional demo cases only; it does not read real customer incidents.
- Real mode uses Supabase Auth on the server and an active `office_staff` row; all writes use the service role after `requireOfficeStaff()` checks the role and office.
- RLS on office tables is SELECT-only for authenticated users, scoped to their own office. Customer RLS on `public.incidents` stays owner-only, so staff tokens do not expose customer incidents.
- Verification steps are checkboxes only. The portal never asks for or stores raw NIN, biometrics, passwords, PINs, OTPs, BVN or card numbers.
- Logos in `/public/offices` come from the community repository `josephajibodu/utility-providers-assets` (MIT-licensed collection; trademarks belong to their owners). They are used for identification only.
