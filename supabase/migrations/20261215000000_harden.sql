-- SIMSwap SOS hardening migration (security review items S1, S2, S5, M2).
-- Apply AFTER 20260101000000_init.sql. Idempotent where practical.
--
-- Model after this migration: the browser's `authenticated` role can only READ its own data (RLS).
-- Every write is made by the Next.js server with the service role, after the server has verified the
-- user, the incident ownership, magic bytes, credential guard and the status machine.
-- Apply AFTER 20260101000001_grant_data_api_access.sql: this file narrows those grants back to read-only.
-- The service role bypasses RLS but NOT table privileges. New Supabase projects no longer grant table
-- access to API roles by default, so the service role is granted explicitly below.

-- ================================================================ 1. Storage: no direct writes
drop policy if exists evidence_objects_insert on storage.objects;
drop policy if exists evidence_objects_update on storage.objects;
drop policy if exists evidence_objects_delete on storage.objects;
-- evidence_objects_select (own folder) is kept so signed URLs / downloads made on the user's client still work.

-- Align the bucket with the app limit (Vercel request body limit 4.5 MB -> app limit 4 MB).
update storage.buckets set file_size_limit = 4194304 where id = 'evidence';

-- ================================================================ 2. Table grants
-- Default Supabase privileges grant everything to anon/authenticated. Start from zero for our tables.
revoke all on public.profiles, public.incidents, public.evidence, public.extracted_facts,
  public.incident_events, public.recovery_actions, public.identity_dependencies, public.complaint_drafts,
  public.audit_events, public.knowledge_sources, public.knowledge_chunks
  from anon, authenticated;

-- Read-only for signed-in users (RLS still scopes rows to the owner).
grant select on public.profiles, public.incidents, public.evidence, public.extracted_facts,
  public.incident_events, public.recovery_actions, public.identity_dependencies, public.complaint_drafts,
  public.audit_events, public.knowledge_sources, public.knowledge_chunks
  to authenticated;

-- The server (service role) needs full access to every app table. Explicit because new Supabase
-- projects no longer grant this by default.
grant select, insert, update, delete on public.profiles, public.incidents, public.evidence,
  public.extracted_facts, public.incident_events, public.recovery_actions, public.identity_dependencies,
  public.complaint_drafts, public.audit_events, public.knowledge_sources, public.knowledge_chunks
  to service_role;

-- incidents: column-level UPDATE only for user-editable, DB-constrained columns. status, summary,
-- user_id, closed_at, created_at/updated_at stay server-only. No INSERT/DELETE (the API does those).
grant update (incident_type, confirmation_state, provider_name, occurred_at, occurred_at_uncertain,
  user_description, has_number_access, reference_number)
  on public.incidents to authenticated;

-- Remove the now-dead write policies (defence in depth; grants already block them).
drop policy if exists profiles_insert_own on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
drop policy if exists profiles_delete_own on public.profiles;
drop policy if exists incidents_insert_own on public.incidents;
drop policy if exists incidents_delete_own on public.incidents;
drop policy if exists audit_insert_own on public.audit_events;
do $$
declare t text;
begin
  foreach t in array array['evidence','extracted_facts','incident_events','recovery_actions','identity_dependencies','complaint_drafts']
  loop
    execute format('drop policy if exists %1$s_insert_own on public.%1$s', t);
    execute format('drop policy if exists %1$s_update_own on public.%1$s', t);
    execute format('drop policy if exists %1$s_delete_own on public.%1$s', t);
  end loop;
end $$;

-- ================================================================ 3. Audit rows survive account deletion
-- user_id kept as a plain uuid (no FK) so a minimal audit trail remains after the auth user is deleted.
-- See docs/SECURITY_AND_PRIVACY.md (retention). incident_id already has no FK.
alter table public.audit_events drop constraint if exists audit_events_user_id_fkey;

-- ================================================================ 4. Integrity triggers
-- Child rows must belong to the same user as their parent incident (server bugs / future code paths).
create or replace function public.enforce_child_owner()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.incidents i where i.id = new.incident_id and i.user_id = new.user_id
  ) then
    raise exception 'incident % does not belong to user %', new.incident_id, new.user_id using errcode = '23514';
  end if;
  return new;
end;
$$;

-- source_evidence_id must reference evidence of the SAME incident (and user).
create or replace function public.enforce_source_evidence_same_incident()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.source_evidence_id is not null and not exists (
    select 1 from public.evidence e
    where e.id = new.source_evidence_id and e.incident_id = new.incident_id and e.user_id = new.user_id
  ) then
    raise exception 'source_evidence_id must belong to the same incident' using errcode = '23514';
  end if;
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['evidence','extracted_facts','incident_events','recovery_actions','identity_dependencies','complaint_drafts']
  loop
    execute format('drop trigger if exists %1$s_enforce_owner on public.%1$s', t);
    execute format(
      'create trigger %1$s_enforce_owner before insert or update of incident_id, user_id on public.%1$s
         for each row execute function public.enforce_child_owner()', t);
  end loop;
end $$;

drop trigger if exists extracted_facts_source_evidence on public.extracted_facts;
create trigger extracted_facts_source_evidence
  before insert or update of source_evidence_id, incident_id on public.extracted_facts
  for each row execute function public.enforce_source_evidence_same_incident();

drop trigger if exists incident_events_source_evidence on public.incident_events;
create trigger incident_events_source_evidence
  before insert or update of source_evidence_id, incident_id on public.incident_events
  for each row execute function public.enforce_source_evidence_same_incident();

-- ================================================================ 5. Function hygiene
alter function public.set_updated_at() set search_path = '';
alter function public.handle_new_user() set search_path = '';
-- Trigger functions are never called through the API; do not leave them executable.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;
revoke execute on function public.enforce_child_owner() from public, anon, authenticated;
revoke execute on function public.enforce_source_evidence_same_incident() from public, anon, authenticated;

-- ================================================================ 6. Rate limiting (Postgres-backed)
create table if not exists public.rate_limits (
  user_id uuid not null references auth.users (id) on delete cascade,
  bucket text not null,
  window_start timestamptz not null,
  count int not null default 0,
  primary key (user_id, bucket, window_start)
);
alter table public.rate_limits enable row level security;
-- RLS on and no policies, and no grants: only the security-definer function below (service role) touches it.
revoke all on public.rate_limits from public, anon, authenticated;
grant select, insert, update, delete on public.rate_limits to service_role;

-- Fixed-window counter, windows aligned to the Unix epoch. Returns true when the hit is allowed.
-- Hits over the limit are still counted (harmless; the window resets).
create or replace function public.hit_rate_limit(p_user uuid, p_bucket text, p_window_seconds int, p_max int)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  v_start timestamptz;
  v_count int;
begin
  if p_window_seconds <= 0 or p_max <= 0 then
    return false;
  end if;
  v_start := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  insert into public.rate_limits as r (user_id, bucket, window_start, count)
  values (p_user, p_bucket, v_start, 1)
  on conflict (user_id, bucket, window_start) do update set count = r.count + 1
  returning r.count into v_count;
  -- Opportunistic cleanup (about 1% of calls): keep two days of history.
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '2 days';
  end if;
  return v_count <= p_max;
end;
$$;

revoke execute on function public.hit_rate_limit(uuid, text, int, int) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(uuid, text, int, int) to service_role;
