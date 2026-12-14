-- SIMSwap SOS initial schema. Column names match src/types/domain.ts exactly.
-- Every table has RLS enabled. Child tables check the parent incident belongs to auth.uid().

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- helpers
create or replace function public.set_updated_at()
returns trigger language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, nullif(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- incidents
create table public.incidents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  incident_type text not null check (incident_type in
    ('suspected_sim_swap','confirmed_unauthorized_swap','lost_or_stolen_phone','network_outage','unsure')),
  status text not null default 'submitted' check (status in
    ('draft','submitted','analyzing','action_required','in_progress','awaiting_response','resolved','closed','failed_analysis')),
  confirmation_state text not null default 'unconfirmed' check (confirmation_state in
    ('unconfirmed','provider_confirmed','provider_denied','not_applicable')),
  provider_name text check (provider_name is null or char_length(provider_name) <= 120),
  occurred_at timestamptz,
  occurred_at_uncertain boolean not null default false,
  user_description text not null default '' check (char_length(user_description) <= 8000),
  has_number_access boolean,
  reference_number text check (reference_number is null or char_length(reference_number) <= 120),
  summary jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz
);
create index incidents_user_idx on public.incidents (user_id, created_at desc);
create trigger incidents_updated_at before update on public.incidents
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- evidence
create table public.evidence (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  storage_path text,
  file_name text,
  mime_type text,
  size_bytes bigint,
  description text not null default '' check (char_length(description) <= 4000),
  event_at timestamptz,
  extracted_text text,
  extraction_status text not null default 'not_started' check (extraction_status in
    ('not_started','processing','needs_review','reviewed','failed')),
  extraction_confidence text check (extraction_confidence in ('high','medium','low')),
  provenance text not null default 'reported' check (provenance in ('reported','extracted')),
  created_at timestamptz not null default now()
);
create index evidence_incident_idx on public.evidence (incident_id);

-- ---------------------------------------------------------------- extracted_facts
create table public.extracted_facts (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  field text not null,
  value text not null,
  source_evidence_id uuid references public.evidence (id) on delete set null,
  confidence text not null check (confidence in ('high','medium','low')),
  review_state text not null default 'pending' check (review_state in ('pending','accepted','corrected','rejected')),
  corrected_value text,
  created_at timestamptz not null default now()
);
create index extracted_facts_incident_idx on public.extracted_facts (incident_id);

-- ---------------------------------------------------------------- incident_events
create table public.incident_events (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  event_type text not null check (event_type in
    ('service_lost','provider_contacted','provider_response','complaint_reference','account_recovery','follow_up','other')),
  description text not null check (char_length(description) <= 4000),
  event_at timestamptz,
  provenance text not null default 'reported' check (provenance in
    ('reported','extracted','official_source','ai_suggestion','system')),
  confidence text check (confidence in ('high','medium','low')),
  source_evidence_id uuid references public.evidence (id) on delete set null,
  created_at timestamptz not null default now()
);
create index incident_events_incident_idx on public.incident_events (incident_id, event_at);

-- ---------------------------------------------------------------- knowledge (global, read-only for users)
create table public.knowledge_sources (
  id uuid primary key default gen_random_uuid(),
  organization text not null,
  title text not null,
  url text not null,
  published_at timestamptz,
  last_checked_at timestamptz not null default now(),
  source_status text not null default 'needs_review' check (source_status in ('current','superseded','needs_review')),
  topic_tags text[] not null default '{}',
  excerpt text,
  created_at timestamptz not null default now()
);

create table public.knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.knowledge_sources (id) on delete cascade,
  section text,
  chunk_text text not null,
  topic_tags text[] not null default '{}',
  fts tsvector generated always as (
    to_tsvector('english', coalesce(section, '') || ' ' || chunk_text)
  ) stored,
  created_at timestamptz not null default now()
);
create index knowledge_chunks_fts_idx on public.knowledge_chunks using gin (fts);
create index knowledge_chunks_source_idx on public.knowledge_chunks (source_id);

-- ---------------------------------------------------------------- recovery_actions
create table public.recovery_actions (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  template_key text,
  title text not null,
  why_it_matters text not null default '',
  prepare text[] not null default '{}',
  priority text not null default 'normal' check (priority in ('urgent','high','normal','low')),
  status text not null default 'not_started' check (status in ('not_started','in_progress','completed','blocked')),
  source jsonb,
  official_source_id uuid references public.knowledge_sources (id) on delete set null,
  notes text check (notes is null or char_length(notes) <= 4000),
  completed_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index recovery_actions_incident_idx on public.recovery_actions (incident_id, sort_order);
create trigger recovery_actions_updated_at before update on public.recovery_actions
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- identity_dependencies
create table public.identity_dependencies (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  service_name text not null check (char_length(service_name) between 1 and 120),
  "group" text not null check ("group" in ('banking','email','social','messaging','shopping','work_school','other')),
  status text not null default 'not_checked' check (status in ('not_checked','secured','needs_attention')),
  notes text check (notes is null or char_length(notes) <= 2000),
  created_at timestamptz not null default now()
);
create index identity_dependencies_incident_idx on public.identity_dependencies (incident_id);

-- ---------------------------------------------------------------- complaint_drafts
create table public.complaint_drafts (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  recipient_type text not null check (recipient_type in ('mobile_provider','regulator','bank','other')),
  subject text not null default '',
  draft_content text not null default '',
  missing_fields text[] not null default '{}',
  sources jsonb not null default '[]'::jsonb,
  review_status text not null default 'draft' check (review_status in ('draft','reviewed','copied')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index complaint_drafts_incident_idx on public.complaint_drafts (incident_id);
create trigger complaint_drafts_updated_at before update on public.complaint_drafts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- audit_events
create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  incident_id uuid,            -- intentionally no FK: audit survives incident deletion
  event_name text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_events_user_idx on public.audit_events (user_id, created_at desc);

-- ================================================================ RLS
alter table public.profiles enable row level security;
alter table public.incidents enable row level security;
alter table public.evidence enable row level security;
alter table public.extracted_facts enable row level security;
alter table public.incident_events enable row level security;
alter table public.recovery_actions enable row level security;
alter table public.identity_dependencies enable row level security;
alter table public.complaint_drafts enable row level security;
alter table public.knowledge_sources enable row level security;
alter table public.knowledge_chunks enable row level security;
alter table public.audit_events enable row level security;

-- profiles
create policy profiles_select_own on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_insert_own on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy profiles_delete_own on public.profiles for delete to authenticated using (id = (select auth.uid()));

-- incidents
create policy incidents_select_own on public.incidents for select to authenticated using (user_id = (select auth.uid()));
create policy incidents_insert_own on public.incidents for insert to authenticated with check (user_id = (select auth.uid()));
create policy incidents_update_own on public.incidents for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy incidents_delete_own on public.incidents for delete to authenticated using (user_id = (select auth.uid()));

-- child tables: row owner AND parent incident owner
do $$
declare t text;
begin
  foreach t in array array['evidence','extracted_facts','incident_events','recovery_actions','identity_dependencies','complaint_drafts']
  loop
    execute format($f$
      create policy %1$s_select_own on public.%1$s for select to authenticated
        using (user_id = (select auth.uid()) and exists (
          select 1 from public.incidents i where i.id = %1$s.incident_id and i.user_id = (select auth.uid())));
      create policy %1$s_insert_own on public.%1$s for insert to authenticated
        with check (user_id = (select auth.uid()) and exists (
          select 1 from public.incidents i where i.id = %1$s.incident_id and i.user_id = (select auth.uid())));
      create policy %1$s_update_own on public.%1$s for update to authenticated
        using (user_id = (select auth.uid()) and exists (
          select 1 from public.incidents i where i.id = %1$s.incident_id and i.user_id = (select auth.uid())))
        with check (user_id = (select auth.uid()) and exists (
          select 1 from public.incidents i where i.id = %1$s.incident_id and i.user_id = (select auth.uid())));
      create policy %1$s_delete_own on public.%1$s for delete to authenticated
        using (user_id = (select auth.uid()) and exists (
          select 1 from public.incidents i where i.id = %1$s.incident_id and i.user_id = (select auth.uid())));
    $f$, t);
  end loop;
end $$;

-- knowledge: authenticated read-only (writes only via service role / SQL editor)
create policy knowledge_sources_read on public.knowledge_sources for select to authenticated using (true);
create policy knowledge_chunks_read on public.knowledge_chunks for select to authenticated using (true);

-- audit: insert own, select own (no update/delete)
create policy audit_insert_own on public.audit_events for insert to authenticated with check (user_id = (select auth.uid()));
create policy audit_select_own on public.audit_events for select to authenticated using (user_id = (select auth.uid()));

-- ================================================================ Storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('evidence', 'evidence', false, 10485760,
  array['image/png','image/jpeg','image/webp','application/pdf','text/plain'])
on conflict (id) do update set public = false, file_size_limit = 10485760,
  allowed_mime_types = excluded.allowed_mime_types;

create policy evidence_objects_select on storage.objects for select to authenticated
  using (bucket_id = 'evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy evidence_objects_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy evidence_objects_update on storage.objects for update to authenticated
  using (bucket_id = 'evidence' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy evidence_objects_delete on storage.objects for delete to authenticated
  using (bucket_id = 'evidence' and (storage.foldername(name))[1] = (select auth.uid())::text);
