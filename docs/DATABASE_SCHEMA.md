# Database schema

Migration: `supabase/migrations/20260101000000_init.sql`. Seed: `supabase/seed.sql` (placeholder knowledge only).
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

## RLS (enabled on every table)
- profiles, incidents: select/insert/update/delete only where owner = `auth.uid()`.
- Child tables (evidence, extracted_facts, incident_events, recovery_actions, identity_dependencies, complaint_drafts): all four operations require `user_id = auth.uid()` AND the parent incident has `user_id = auth.uid()`.
- knowledge_sources / knowledge_chunks: authenticated SELECT only; writes via service role or SQL editor.
- audit_events: insert own, select own; no update/delete.
- Storage: private bucket `evidence` (10 MB, mime allow-list); `storage.objects` policies allow select/insert/update/delete only when the first path segment equals `auth.uid()`. Object path: `{user_id}/{incident_id}/{uuid}`.

Not verified against a live database (no Supabase access in the build environment). Run the migration in a scratch project and test policies with two users before launch.
