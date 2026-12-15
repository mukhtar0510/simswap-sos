# API contract

Source of truth for TypeScript shapes: `src/types/api.ts` and `src/types/domain.ts`.
Success: `{ "data": T }`. Failure: `{ "error": { "code", "message" } }`.
All routes require a Supabase session cookie (401 `unauthorized` otherwise). **Origin rule:** every POST/PATCH/PUT/DELETE must carry an `Origin` header that matches `APP_ORIGIN` (comma-separated allow-list; when unset, the request's own origin), or, if `Origin` is absent, `Sec-Fetch-Site: same-origin`. Otherwise 403 `forbidden`. `x-forwarded-host` is never trusted. Non-browser clients (curl) must send `Origin`. Invalid UUIDs in paths return 404. `PATCH` bodies are strict (unknown keys rejected).

| Status | code |
|---|---|
| 400 | validation_error, upload_rejected |
| 401 | unauthorized |
| 403 | forbidden |
| 404 | not_found (also used when the resource belongs to someone else) |
| 409 | conflict (illegal status transition, analysis already running) |
| 413/415 | upload_rejected (too large / wrong type) |
| 429 | rate_limited (`Retry-After` header) |
| 502/503/504 | ai_invalid_output / ai_unavailable / ai_timeout |
| 500 | internal_error (generic message, no internals) |

Free-text fields (descriptions, notes, events, corrected values, complaint edits, reference numbers) are rejected with `validation_error` if they look like a password, PIN, OTP, BVN or card number.

## Routes

| Method & path | Body | Success | Notes |
|---|---|---|---|
| POST `/api/incidents` | CreateIncidentRequest | 201 Incident | status starts `submitted` |
| GET `/api/incidents` | - | IncidentListItem[] | adds `actions_total`, `actions_completed`, `next_action_title`; newest first, max 200 |
| GET `/api/incidents/:id` | - | IncidentDetail | |
| PATCH `/api/incidents/:id` | UpdateIncidentRequest | Incident | `status` checked with `canTransition`; `analyzing`/`failed_analysis` cannot be set by the user; setting `occurred_at` null marks it uncertain; closing sets `closed_at` |
| DELETE `/api/incidents/:id` | - | `{ id }` | removes evidence files, cascades children |
| POST `/api/incidents/:id/evidence` | multipart: `file?`, `description`, `event_at?` | 201 Evidence | PNG/JPEG/WebP/PDF/plain text, **4 MB** (`MAX_UPLOAD_BYTES = 4 * 1024 * 1024` in `src/lib/server/files.ts`; Vercel rejects bodies over 4.5 MB), declared type AND magic bytes must agree; no file = manual note (description required); max 25 items; rate limited |
| DELETE `/api/incidents/:id/evidence/:evidenceId` | - | `{ id }` | deletes the storage object too |
| GET `/api/incidents/:id/evidence/:evidenceId/url` | - | `{ url, expires_in: 60 }` | 60-second signed URL |
| POST `/api/incidents/:id/events` | CreateEventRequest | 201 TimelineEvent | provenance `reported` |
| POST `/api/incidents/:id/analyze` | - | IncidentDetail | status -> analyzing -> action_required (or failed_analysis + error). Replaces pending facts and previously extracted events. Rate limited |
| PATCH `/api/incidents/:id/facts/:factId` | ReviewFactRequest | ExtractedFact | `corrected` requires `corrected_value`. An accepted/corrected `provider_name`/`reference_number` fills the incident field only if it is empty |
| POST `/api/incidents/:id/recovery-plan` | - | RecoveryAction[] (full list) | keeps actions the user progressed or annotated; replaces untouched `not_started` ones. Falls back to templates if AI fails. Rate limited |
| PATCH `/api/incidents/:id/actions/:actionId` | UpdateActionRequest | RecoveryAction | `completed_at` set/cleared by status. First in_progress/completed moves the incident to `in_progress` when allowed |
| POST `/api/incidents/:id/dependencies` | CreateDependencyRequest | 201 IdentityDependency | |
| PATCH `/api/incidents/:id/dependencies/:depId` | UpdateDependencyRequest | IdentityDependency | |
| DELETE `/api/incidents/:id/dependencies/:depId` | - | `{ id }` | |
| POST `/api/incidents/:id/complaints` | CreateComplaintRequest | 201 ComplaintDraft | AI-drafted, `review_status: draft`. Rate limited |
| PATCH `/api/incidents/:id/complaints/:complaintId` | UpdateComplaintRequest | ComplaintDraft | |
| GET `/api/knowledge/sources?q=` | - | KnowledgeSource[] | superseded sources excluded; `q` matches chunk full text or title/organization |
| DELETE `/api/account/data` | - | `{ deleted_incidents }` | deletes all incidents + files; keeps the account. Rate limited |
| GET `/api/profile` | - | Profile | `display_name` from `profiles`; `email` from the verified auth user |
| PATCH `/api/profile` | `{ display_name: string \| null }` | Profile | trimmed, max 80, credential guard; empty string stores null; also mirrored to auth user metadata. Rate limited |
| DELETE `/api/account` | `{ confirm: "DELETE" }` | `{ deleted: true }` | permanent: files, incidents, profile, auth user; session cookies cleared. Writes one minimal `account_deleted` audit row first. Rate limited (3/hour) |
| GET `/auth/confirm?token_hash&type&next` | - | 302 | not JSON. `type`: signup, invite, magiclink, recovery, email_change, email. `verifyOtp`, then redirect to `next` (same-origin relative path only; default `/dashboard`, recovery `/reset-password`). Failure: `/login?error=link_invalid` |
| GET `/auth/callback?code&next` | - | 302 | not JSON. `exchangeCodeForSession`, same redirect rules and failure target |

Rate limits (per user; Postgres fixed windows via `public.hit_rate_limit`, in-memory fallback only when `SUPABASE_SERVICE_ROLE_KEY` is missing). Configured in one place: `LIMITS` in `src/lib/server/rate-limit.ts`. analyze 5/10 min, recovery-plan 5/10 min, complaints 8/10 min, evidence upload 20/10 min, profile update 20/10 min, account delete 3/hour, plus a shared daily AI quota of 50 AI-backed requests per user (analyze + recovery-plan + complaints). Over the limit: 429 `rate_limited` with a `Retry-After` header (seconds until the window resets).

All data writes are made server-side with the service role after ownership checks; clients (including the browser Supabase client) cannot write application tables.

## Samples

Incident
```json
{ "id": "6f0c1c52-...", "user_id": "9a1b...", "incident_type": "suspected_sim_swap", "status": "action_required",
  "confirmation_state": "unconfirmed", "provider_name": "MTN", "occurred_at": null, "occurred_at_uncertain": true,
  "user_description": "My phone lost service this morning.", "has_number_access": false, "reference_number": null,
  "summary": { "reported": ["The user reports ..."], "evidence_available": [], "uncertain": [], "done": [], "missing": ["No provider complaint reference recorded yet."],
               "warnings": ["This is a suggested summary, not confirmation from your network provider."], "model": "mock-deterministic-v1", "generated_at": "2026-01-01T10:00:00.000Z" },
  "created_at": "2026-01-01T09:00:00.000Z", "updated_at": "2026-01-01T10:00:00.000Z", "closed_at": null }
```

Recovery plan (response of POST recovery-plan; `source: null` means general guidance)
```json
{ "data": [
  { "id": "...", "incident_id": "...", "title": "Contact your mobile provider through its official channel",
    "why_it_matters": "Only your provider can check what happened to your line ...", "prepare": ["Your phone number", "..."],
    "priority": "urgent", "status": "not_started", "notes": null, "completed_at": null, "sort_order": 0,
    "source": { "source_id": "d1...", "organization": "Nigerian Communications Commission (NCC)", "title": "[Placeholder — verify] SIM registration and replacement guidance",
                "url": "https://ncc.gov.ng", "section": "Placeholder section", "excerpt": "Placeholder passage ...", "last_checked_at": "2026-01-01T00:00:00Z", "source_status": "needs_review" },
    "created_at": "...", "updated_at": "..." } ] }
```

Citation shape = `SourceCitation` (`source_id, organization, title, url, section, excerpt, last_checked_at, source_status`). UIs must label `needs_review`.

Error
```json
{ "error": { "code": "conflict", "message": "An incident cannot move from \"closed\" to \"resolved\"." } }
```

## Gaps vs `src/types/api.ts` (responses with no declared type)
- evidence signed URL: `{ url: string; expires_in: number }`
- DELETE incident/dependency: `{ id: string }`; DELETE account data: `{ deleted_incidents: number }`
