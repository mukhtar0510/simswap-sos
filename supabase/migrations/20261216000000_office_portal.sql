-- Telecom office staff portal schema (separate from the customer incident workspace).
-- Apply AFTER 20261215000000_harden.sql.
--
-- Access model (same as the customer app):
--  - The browser's `authenticated` role can only SELECT rows in its own office (RLS).
--  - Every write goes through Next.js server routes using the service role, after requireOfficeStaff()
--    checks that the signed-in auth user has an active office_staff row.
--  - A customer account without an office_staff row can read nothing here and gets 403 from the API.
--  - Customer data in public.incidents is NOT readable by office staff. Office cases are separate records.

-- ================================================================ tables
create table public.telecom_offices (
  id text primary key check (char_length(id) between 2 and 60),
  provider_id text not null check (provider_id in ('mtn', 'airtel', 'glo', '9mobile')),
  provider_name text not null check (char_length(provider_name) between 1 and 120),
  branch_name text not null check (char_length(branch_name) between 1 and 160),
  city text not null check (char_length(city) between 1 and 120),
  logo_path text not null check (char_length(logo_path) between 1 and 200),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger telecom_offices_updated_at before update on public.telecom_offices
  for each row execute function public.set_updated_at();

create table public.office_staff (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  office_id text not null references public.telecom_offices (id) on delete restrict,
  full_name text not null check (char_length(full_name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 200),
  role text not null check (role in ('agent', 'supervisor', 'office_admin')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index office_staff_office_idx on public.office_staff (office_id, active);
create index office_staff_user_idx on public.office_staff (user_id);
create trigger office_staff_updated_at before update on public.office_staff
  for each row execute function public.set_updated_at();

create sequence public.office_case_ref_seq;

create table public.office_cases (
  id uuid primary key default gen_random_uuid(),
  case_ref text not null unique default ('CASE-' || lpad(nextval('public.office_case_ref_seq')::text, 5, '0')),
  office_id text not null references public.telecom_offices (id) on delete restrict,
  customer_name text not null check (char_length(customer_name) between 1 and 120),
  customer_phone text not null check (char_length(customer_phone) between 5 and 30),
  customer_email text check (customer_email is null or char_length(customer_email) between 3 and 200),
  incident_type text not null check (incident_type in
    ('suspected_sim_swap', 'confirmed_unauthorized_swap', 'lost_or_stolen_phone', 'network_outage', 'unsure')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  status text not null default 'new' check (status in ('new', 'open', 'waiting_customer', 'resolved', 'closed')),
  summary text not null default '' check (char_length(summary) <= 8000),
  evidence_summary text check (evidence_summary is null or char_length(evidence_summary) <= 2000),
  assignee_id uuid references public.office_staff (id) on delete set null,
  verification_decision text not null default 'none' check (verification_decision in
    ('none', 'replacement_confirmed_unauthorized', 'no_replacement_found', 'unable_to_verify')),
  verification_checked_nin boolean not null default false,
  verification_checked_biometrics boolean not null default false,
  verification_checked_form boolean not null default false,
  verification_checked_proxy boolean not null default false,
  verification_note text check (verification_note is null or char_length(verification_note) <= 2000),
  verified_by uuid references public.office_staff (id) on delete set null,
  verified_at timestamptz,
  customer_confirmation_state text not null default 'unconfirmed' check (customer_confirmation_state in
    ('unconfirmed', 'provider_confirmed', 'provider_denied')),
  created_by uuid references public.office_staff (id) on delete set null,
  resolved_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index office_cases_office_idx on public.office_cases (office_id, updated_at desc);
create index office_cases_assignee_idx on public.office_cases (assignee_id);
create index office_cases_status_idx on public.office_cases (office_id, status);
create trigger office_cases_updated_at before update on public.office_cases
  for each row execute function public.set_updated_at();

create table public.office_case_messages (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.office_cases (id) on delete cascade,
  office_id text not null references public.telecom_offices (id) on delete restrict,
  direction text not null check (direction in ('outbound', 'inbound')),
  channel text not null check (channel in ('email', 'sms', 'phone', 'in_person')),
  subject text check (subject is null or char_length(subject) <= 200),
  body text not null check (char_length(body) between 1 and 4000),
  author_staff_id uuid references public.office_staff (id) on delete set null,
  author_name text not null check (char_length(author_name) between 1 and 120),
  created_at timestamptz not null default now()
);
create index office_case_messages_case_idx on public.office_case_messages (case_id, created_at);
create index office_case_messages_office_idx on public.office_case_messages (office_id, created_at desc);

create table public.office_case_notes (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.office_cases (id) on delete cascade,
  office_id text not null references public.telecom_offices (id) on delete restrict,
  body text not null check (char_length(body) between 1 and 4000),
  author_staff_id uuid references public.office_staff (id) on delete set null,
  author_name text not null check (char_length(author_name) between 1 and 120),
  created_at timestamptz not null default now()
);
create index office_case_notes_case_idx on public.office_case_notes (case_id, created_at);
create index office_case_notes_office_idx on public.office_case_notes (office_id, created_at desc);

create table public.office_case_events (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.office_cases (id) on delete cascade,
  office_id text not null references public.telecom_offices (id) on delete restrict,
  actor_staff_id uuid references public.office_staff (id) on delete set null,
  actor_name text not null check (char_length(actor_name) between 1 and 120),
  actor_role text not null check (char_length(actor_role) between 1 and 40),
  action text not null check (char_length(action) between 1 and 80),
  summary text not null check (char_length(summary) between 1 and 300),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index office_case_events_case_idx on public.office_case_events (case_id, created_at desc);
create index office_case_events_office_idx on public.office_case_events (office_id, created_at desc);

-- ================================================================ triggers
-- Assignee must be an active staff member of the same office.
create or replace function public.enforce_case_assignee_same_office()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.assignee_id is not null and not exists (
    select 1 from public.office_staff s
    where s.id = new.assignee_id and s.office_id = new.office_id and s.active = true
  ) then
    raise exception 'assignee must be an active staff member in the same office' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger office_cases_assignee_same_office
  before insert or update of assignee_id, office_id on public.office_cases
  for each row execute function public.enforce_case_assignee_same_office();

create or replace function public.prevent_case_office_change()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.office_id <> old.office_id then
    raise exception 'office_id cannot be changed on a case' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger office_cases_office_immutable
  before update of office_id on public.office_cases
  for each row execute function public.prevent_case_office_change();

-- Child rows must belong to a case in the same office.
create or replace function public.enforce_case_child_office()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.office_cases c where c.id = new.case_id and c.office_id = new.office_id
  ) then
    raise exception 'case % does not belong to office %', new.case_id, new.office_id using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger office_case_messages_same_office
  before insert or update of case_id, office_id on public.office_case_messages
  for each row execute function public.enforce_case_child_office();
create trigger office_case_notes_same_office
  before insert or update of case_id, office_id on public.office_case_notes
  for each row execute function public.enforce_case_child_office();
create trigger office_case_events_same_office
  before insert or update of case_id, office_id on public.office_case_events
  for each row execute function public.enforce_case_child_office();

-- ================================================================ RLS helper
create or replace function public.app_office_id()
returns text language sql stable security definer set search_path = ''
as $$
  select s.office_id
  from public.office_staff s
  where s.user_id = auth.uid() and s.active = true
  limit 1
$$;
revoke execute on function public.app_office_id() from public, anon;
grant execute on function public.app_office_id() to authenticated, service_role;

-- ================================================================ RLS
alter table public.telecom_offices enable row level security;
alter table public.office_staff enable row level security;
alter table public.office_cases enable row level security;
alter table public.office_case_messages enable row level security;
alter table public.office_case_notes enable row level security;
alter table public.office_case_events enable row level security;

create policy telecom_offices_select_staff on public.telecom_offices
  for select to authenticated using (id = (select public.app_office_id()));
create policy office_staff_select_office on public.office_staff
  for select to authenticated using (office_id = (select public.app_office_id()) or user_id = (select auth.uid()));
create policy office_cases_select_office on public.office_cases
  for select to authenticated using (office_id = (select public.app_office_id()));
create policy office_case_messages_select_office on public.office_case_messages
  for select to authenticated using (office_id = (select public.app_office_id()));
create policy office_case_notes_select_office on public.office_case_notes
  for select to authenticated using (office_id = (select public.app_office_id()));
create policy office_case_events_select_office on public.office_case_events
  for select to authenticated using (office_id = (select public.app_office_id()));

-- No write policies for authenticated. All writes use the service role after API checks.
revoke all on public.telecom_offices, public.office_staff, public.office_cases,
  public.office_case_messages, public.office_case_notes, public.office_case_events
  from anon, authenticated;
revoke all on sequence public.office_case_ref_seq from anon, authenticated;

grant select on public.telecom_offices, public.office_staff, public.office_cases,
  public.office_case_messages, public.office_case_notes, public.office_case_events
  to authenticated;

grant select, insert, update, delete on public.telecom_offices, public.office_staff, public.office_cases,
  public.office_case_messages, public.office_case_notes, public.office_case_events
  to service_role;
grant usage, select on sequence public.office_case_ref_seq to service_role;

revoke execute on function public.enforce_case_assignee_same_office() from public, anon, authenticated;
revoke execute on function public.prevent_case_office_change() from public, anon, authenticated;
revoke execute on function public.enforce_case_child_office() from public, anon, authenticated;

-- ================================================================ seed offices (match src/lib/office/catalog.ts)
insert into public.telecom_offices (id, provider_id, provider_name, branch_name, city, logo_path) values
  ('mtn-ikeja', 'mtn', 'MTN Nigeria', 'Ikeja Service Centre', 'Lagos', '/offices/mtn.svg'),
  ('mtn-wuse', 'mtn', 'MTN Nigeria', 'Wuse II Service Centre', 'Abuja', '/offices/mtn.svg'),
  ('mtn-ph', 'mtn', 'MTN Nigeria', 'GRA Service Centre', 'Port Harcourt', '/offices/mtn.svg'),
  ('airtel-opevi', 'airtel', 'Airtel Nigeria', 'Opebi Experience Centre', 'Lagos', '/offices/airtel.svg'),
  ('airtel-kano', 'airtel', 'Airtel Nigeria', 'Kano Service Centre', 'Kano', '/offices/airtel.svg'),
  ('airtel-ibadan', 'airtel', 'Airtel Nigeria', 'Ibadan Service Centre', 'Ibadan', '/offices/airtel.svg'),
  ('glo-adeola', 'glo', 'Globacom (Glo)', 'Adeola Odeku Shop', 'Lagos', '/offices/glo.svg'),
  ('glo-abuja', 'glo', 'Globacom (Glo)', 'Abuja Central Shop', 'Abuja', '/offices/glo.svg'),
  ('glo-asaba', 'glo', 'Globacom (Glo)', 'Asaba Shop', 'Asaba', '/offices/glo.svg'),
  ('9mobile-lekki', '9mobile', '9mobile', 'Lekki Experience Centre', 'Lagos', '/offices/9mobile.svg'),
  ('9mobile-ibadan', '9mobile', '9mobile', 'Ibadan Service Centre', 'Ibadan', '/offices/9mobile.svg'),
  ('9mobile-ph', '9mobile', '9mobile', 'Port Harcourt Service Centre', 'Port Harcourt', '/offices/9mobile.svg')
on conflict (id) do update set
  provider_id = excluded.provider_id,
  provider_name = excluded.provider_name,
  branch_name = excluded.branch_name,
  city = excluded.city,
  logo_path = excluded.logo_path,
  active = true;
