# Database schema

Migrations: `supabase/migrations/20260101000000_init.sql` then `supabase/migrations/20261215000000_harden.sql` (read-only grants, integrity triggers, rate limiting; see below). Seed: `supabase/seed.sql` (placeholder knowledge only).
Column names equal the field names in `src/types/domain.ts`. UUID PKs (`gen_random_uuid()`), `timestamptz`, text columns with CHECK constraints instead of enum types.

| Table | Purpose / notable columns |
|---|---|
| profiles | `id` = auth.users.id, `display_name`, `email`; auto-created by trigger `on_auth_user_created` |
| incidents | owner `user_id`; type/status/confirmation_state CHECKs; `summary jsonb`; `updated_at` trigger |
| evidence | `incident_id`, `user_id`, `storage_path` (never returned by API), `extraction_*`, `provenance` |
| extracted_facts | `field`, `value`, `confidence`, `review_state`, `corrected_value`, `source_evidence_id` (set null on evidence delete) |
| incident_events | timeline; `provenance`, `confidence`, `source_evidence_id` |
| recovery_actions | `template_key` (internal, for merge/dedupe), `prepare text[]`, `source jsonb`, `official_source_id`, `sort_order` |
| identity_dependencies | column `"group"` (quoted in SQL; API field is `group`) |
| complaint_drafts | `subject`, `draft_content`, `missing_fields text[]`, `sources jsonb` |
| knowledge_sources | global; `source_status` current / superseded / needs_review |
| knowledge_chunks | `chunk_text`, `section`, `fts tsvector` GENERATED + GIN index |
| audit_events | `user_id`, optional `incident_id` (no FK, survives deletion), `event_name`, small `metadata jsonb` |

All incident children: `incident_id ... ON DELETE CASCADE`, plus `user_id`.

## Hardening migration (20261215000000_harden.sql)
- **Grants:** `anon` has no access to any application table. `authenticated` has SELECT only (RLS still scopes rows to the owner), plus column-level UPDATE on `incidents(incident_type, confirmation_state, provider_name, occurred_at, occurred_at_uncertain, user_description, has_number_access, reference_number)`. No INSERT/DELETE anywhere, and no UPDATE of `status`, `summary`, `user_id`, `closed_at`. All writes go through the server with the service role (`src/lib/server/db.ts`). The API itself writes the incident columns via the service role too; the column grant is a harmless fallback.
- **Dropped policies:** all INSERT/UPDATE/DELETE policies on application tables, and the `evidence` bucket INSERT/UPDATE/DELETE policies on `storage.objects` (SELECT on the user's own folder remains). Bucket `file_size_limit` is now 4 MiB.
- **Triggers:** `enforce_child_owner` (child row's `user_id` must own the incident) on all six child tables; `enforce_source_evidence_same_incident` on `extracted_facts` and `incident_events` (`source_evidence_id` must be evidence of the same incident and user).
- **audit_events:** the FK from `user_id` to `auth.users` is dropped so a minimal audit trail survives account deletion. Only the service role inserts.
- **rate_limits** `(user_id, bucket, window_start, count)`, RLS on, no grants. `public.hit_rate_limit(p_user, p_bucket, p_window_seconds, p_max) returns boolean` is SECURITY DEFINER with `search_path = ''`, executable only by `service_role`.
- All functions have `search_path = ''`; trigger functions are not executable by API roles.

## RLS (enabled on every table)
Original policies (init migration). After the harden migration only the SELECT policies (and the incidents UPDATE policy, limited by column grants) remain in use; the write policies are dropped.
- profiles, incidents: owner = `auth.uid()`.
- Child tables (evidence, extracted_facts, incident_events, recovery_actions, identity_dependencies, complaint_drafts): `user_id = auth.uid()` AND the parent incident has `user_id = auth.uid()`.
- knowledge_sources / knowledge_chunks: authenticated SELECT only; writes via service role or SQL editor.
- audit_events: select own only (inserts are service-role only after hardening).
- Storage: private bucket `evidence` (4 MiB after hardening, mime allow-list); the only `storage.objects` policy is SELECT when the first path segment equals `auth.uid()`; uploads and deletes are server-side. Object path: `{user_id}/{incident_id}/{uuid}`.

Not verified against a live database (no Supabase access in the build environment). Run the migration in a scratch project and test policies with two users before launch.
