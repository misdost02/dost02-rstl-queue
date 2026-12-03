-- Foundation only. No public ticket creation/update RPC is enabled by this migration.
create schema queue_private;
revoke all on schema queue_private from public, anon, authenticated;

create type public.sample_category as enum ('POTABLE_WATER','WASTEWATER','RAW_FOOD','PROCESSED_FOOD','FEEDS','PLANT_EXTRACT');
create type public.intake_status as enum ('WAITING','CALLED','RECEIVED','NO_SHOW','HOLD');
create type public.analysis_family as enum ('MICROBIOLOGICAL','PHYSICOCHEMICAL','HEAVY_METALS','PHYTOCHEMICAL');

create table public.staff_members (
  user_id uuid primary key references auth.users(id),
  role text not null check (role in ('RECEPTIONIST','ADMIN')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create function queue_private.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff_members where user_id = (select auth.uid()) and active)
    and coalesce((select auth.jwt())->>'is_anonymous', 'false') = 'false';
$$;
revoke all on function queue_private.is_staff() from public, anon, authenticated;
grant usage on schema queue_private to authenticated;
grant execute on function queue_private.is_staff() to authenticated;

create table public.intake_bays (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(name) between 1 and 80),
  active boolean not null default true
);
insert into public.intake_bays(name) values ('Counter');

create table public.analysis_services (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  family public.analysis_family not null,
  method text,
  reference_fee_php numeric(12,2) check (reference_fee_php >= 0),
  active boolean not null default false
);
create table public.service_categories (
  service_id uuid references public.analysis_services(id),
  category public.sample_category not null,
  primary key (service_id, category)
);
create table queue_private.queue_counters (
  queue_date date not null,
  prefix text not null check (prefix in ('W','F','P')),
  last_value bigint not null check (last_value > 0),
  primary key (queue_date,prefix)
);
-- Internal allocation: UPSERT serializes concurrent increments on each date/prefix.
-- Keep private; expose only through a validated creation transaction in Step 4.
create function queue_private.next_ticket_sequence(p_date date, p_prefix text) returns bigint
language sql volatile security definer set search_path = '' as $$
  insert into queue_private.queue_counters(queue_date,prefix,last_value)
  values (p_date,p_prefix,1)
  on conflict (queue_date,prefix) do update
    set last_value = queue_private.queue_counters.last_value + 1
  returning last_value;
$$;
revoke all on function queue_private.next_ticket_sequence(date,text) from public, anon, authenticated;

create table public.intake_tickets (
  id uuid primary key default gen_random_uuid(),
  queue_date date not null default (now() at time zone 'Asia/Manila')::date,
  ticket_prefix text not null check (ticket_prefix in ('W','F','P')),
  ticket_sequence bigint not null check (ticket_sequence > 0),
  ticket_number text generated always as
    (ticket_prefix || '-' || case when ticket_sequence < 10 then '0' else '' end || ticket_sequence::text) stored,
  session_token uuid unique,
  client_user_id uuid references auth.users(id),
  source text not null check (source in ('SELF_SERVICE','STAFF_ASSISTED')),
  created_by_staff uuid references public.staff_members(user_id),
  client_name text not null check (length(trim(client_name)) between 1 and 150),
  company_name text check (length(company_name) <= 200),
  contact_phone text check (length(contact_phone) between 1 and 32),
  sample_category public.sample_category not null,
  sample_count integer not null default 1 check (sample_count >= 1),
  urgency_declared boolean not null default false,
  is_rush boolean not null default false,
  priority_approved_by uuid references public.staff_members(user_id),
  priority_approved_at timestamptz,
  assigned_bay uuid references public.intake_bays(id),
  status public.intake_status not null default 'WAITING',
  created_at timestamptz not null default now(),
  queue_entered_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  called_at timestamptz,
  completed_at timestamptz,
  unique (queue_date,ticket_prefix,ticket_sequence),
  check (ticket_prefix = case when sample_category in ('POTABLE_WATER','WASTEWATER') then 'W' when sample_category in ('RAW_FOOD','PROCESSED_FOOD','FEEDS') then 'F' else 'P' end),
  check ((source='SELF_SERVICE' and client_user_id is not null and session_token is not null and contact_phone is not null and created_by_staff is null)
      or (source='STAFF_ASSISTED' and created_by_staff is not null and client_user_id is null and session_token is null)),
  check (not is_rush or (priority_approved_by is not null and priority_approved_at is not null)),
  check (status <> 'CALLED' or (assigned_bay is not null and called_at is not null)),
  check (status <> 'RECEIVED' or completed_at is not null)
);
create index intake_queue_order on public.intake_tickets(is_rush desc, queue_entered_at, id) where status='WAITING';
create index intake_client_owner on public.intake_tickets(client_user_id);

create table public.ticket_analysis_requests (
  ticket_id uuid references public.intake_tickets(id),
  service_id uuid references public.analysis_services(id),
  primary key(ticket_id,service_id)
);
create table public.ticket_events (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.intake_tickets(id),
  actor_user_id uuid references auth.users(id),
  event_type text not null,
  previous_status public.intake_status,
  next_status public.intake_status,
  note text check (length(note) <= 1000),
  created_at timestamptz not null default now()
);
create index ticket_events_history on public.ticket_events(ticket_id,created_at);

-- Explicit table grants: all mutations await permission-checked RPCs.
revoke all on public.staff_members, public.intake_bays, public.analysis_services,
  public.service_categories, public.intake_tickets, public.ticket_analysis_requests,
  public.ticket_events from anon, authenticated;
grant select on public.staff_members, public.intake_bays, public.analysis_services,
  public.service_categories, public.intake_tickets, public.ticket_analysis_requests,
  public.ticket_events to authenticated;

alter table public.staff_members enable row level security;
alter table public.intake_bays enable row level security;
alter table public.analysis_services enable row level security;
alter table public.service_categories enable row level security;
alter table public.intake_tickets enable row level security;
alter table public.ticket_analysis_requests enable row level security;
alter table public.ticket_events enable row level security;
alter table queue_private.queue_counters enable row level security;
create policy staff_members_read on public.staff_members for select to authenticated using (user_id = (select auth.uid()) or (select queue_private.is_staff()));
create policy bays_read on public.intake_bays for select to authenticated using (active or (select queue_private.is_staff()));
create policy services_read on public.analysis_services for select to authenticated using (active or (select queue_private.is_staff()));
create policy categories_read on public.service_categories for select to authenticated using (exists (select 1 from public.analysis_services s where s.id=service_id));
create policy tickets_read on public.intake_tickets for select to authenticated using (client_user_id=(select auth.uid()) or (select queue_private.is_staff()));
create policy requests_read on public.ticket_analysis_requests for select to authenticated using (exists (select 1 from public.intake_tickets t where t.id=ticket_id));
-- Event notes may contain internal information: clients cannot read them.
create policy events_staff_read on public.ticket_events for select to authenticated using ((select queue_private.is_staff()));

-- Realtime publication is deliberately deferred until Step 4 isolation testing.
-- Do not enable a broad anonymous read policy to make subscriptions work.
