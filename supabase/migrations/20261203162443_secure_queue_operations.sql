-- Operations stay closed at the DATABASE level until explicit release approval.
create table queue_private.queue_control (
  singleton boolean primary key default true check(singleton),
  intake_enabled boolean not null default false,
  current_session_id uuid
);
insert into queue_private.queue_control(singleton) values (true);
create table public.operating_sessions (
  id uuid primary key default gen_random_uuid(),
  opening_request_id uuid not null unique,
  opened_by uuid not null references public.staff_members(user_id),
  opened_at timestamptz not null default clock_timestamp(),
  closed_at timestamptz,
  closed_by uuid references public.staff_members(user_id)
);
alter table queue_private.queue_control add foreign key(current_session_id) references public.operating_sessions(id);
alter table queue_private.queue_control enable row level security;
alter table public.operating_sessions enable row level security;
revoke all on public.operating_sessions from anon, authenticated;
grant select on public.operating_sessions to authenticated;
create policy sessions_staff_read on public.operating_sessions for select to authenticated using ((select queue_private.is_staff()));

alter table public.intake_tickets
  add column row_version bigint not null default 1,
  add column creation_request_id uuid unique,
  add column called_session_id uuid references public.operating_sessions(id);
create unique index one_active_ticket_per_client on public.intake_tickets(client_user_id)
  where client_user_id is not null and status in ('WAITING','CALLED','HOLD');
create unique index one_called_ticket_at_counter on public.intake_tickets ((true)) where status='CALLED';

create or replace function queue_private.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff_members where user_id = (select auth.uid()) and active)
    and (select auth.jwt())->>'is_anonymous' = 'false';
$$;

create function public.open_queue_session(p_request_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare s public.operating_sessions; old_id uuid; new_id uuid;
begin
  if not coalesce(queue_private.is_staff(),false) then raise exception 'Staff access required' using errcode='42501'; end if;
  if p_request_id is null then raise exception 'Opening request ID required'; end if;
  select current_session_id into old_id from queue_private.queue_control where singleton for update;
  select * into s from public.operating_sessions where opening_request_id=p_request_id;
  if found then return s.id; end if;
  if old_id is not null and exists(select 1 from public.operating_sessions where id=old_id and closed_at is null) then
    raise exception 'Close the current operating session first';
  end if;
  insert into public.operating_sessions(opening_request_id,opened_by) values(p_request_id,auth.uid()) returning id into new_id;
  -- Only unresolved calls from previous sessions are reset. Queue position/history survive.
  with reset as (
    update public.intake_tickets set status='WAITING', assigned_bay=null,
      called_session_id=null, updated_at=clock_timestamp(), row_version=row_version+1
    where status='CALLED' and called_session_id is distinct from new_id returning id
  ) insert into public.ticket_events(ticket_id,actor_user_id,event_type,previous_status,next_status)
      select id,auth.uid(),'REOPEN_RESET','CALLED','WAITING' from reset;
  update queue_private.queue_control set current_session_id=new_id where singleton;
  return new_id;
end $$;

create function public.close_queue_session(p_session_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare current_id uuid;
begin
  if not coalesce(queue_private.is_staff(),false) then raise exception 'Staff access required' using errcode='42501'; end if;
  select current_session_id into current_id from queue_private.queue_control where singleton for update;
  if p_session_id is null or current_id is distinct from p_session_id then raise exception 'Operating session conflict' using errcode='40001'; end if;
  update public.operating_sessions set closed_at=clock_timestamp(),closed_by=auth.uid() where id=p_session_id and closed_at is null;
end $$;

create function public.create_intake_ticket(
  p_request_id uuid, p_client_name text, p_company_name text,
  p_contact_phone text, p_sample_category public.sample_category,
  p_sample_count integer, p_service_ids uuid[], p_urgency_declared boolean default false,
  p_staff_assisted boolean default false
) returns public.intake_tickets
language plpgsql security definer set search_path = '' as $$
declare t public.intake_tickets; v_staff boolean; v_session uuid; v_date date; v_prefix text;
begin
  if auth.uid() is null then raise exception 'Client session required' using errcode='42501'; end if;
  v_staff := coalesce(queue_private.is_staff(),false);
  if p_request_id is null or p_staff_assisted is null then raise exception 'Request ID and source required'; end if;
  if p_staff_assisted and not v_staff then raise exception 'Staff access required' using errcode='42501'; end if;
  -- Global control lock serializes operating-session changes with all mutations.
  select current_session_id into v_session from queue_private.queue_control where singleton for update;
  -- Request retries return only to the original owner/creating staff member, even after closure.
  select * into t from public.intake_tickets where creation_request_id=p_request_id;
  if found then
    if (not p_staff_assisted and t.client_user_id=auth.uid()) or (p_staff_assisted and v_staff and t.created_by_staff=auth.uid()) then return t; end if;
    raise exception 'Request ID unavailable' using errcode='42501';
  end if;
  if not (select intake_enabled from queue_private.queue_control where singleton)
    or not exists(select 1 from public.operating_sessions where id=v_session and closed_at is null) then
    raise exception 'Intake is closed';
  end if;
  if p_client_name is null or length(trim(p_client_name)) not between 1 and 150
    or length(p_company_name)>200 or p_sample_category is null
    or p_sample_count is null or p_sample_count < 1 or p_urgency_declared is null then raise exception 'Invalid intake details'; end if;
  if (not p_staff_assisted and nullif(trim(p_contact_phone),'') is null)
    or (nullif(trim(p_contact_phone),'') is not null and trim(p_contact_phone) !~ '^\+?[0-9][0-9 ()-]{5,30}$') then raise exception 'Valid contact number required'; end if;
  if p_service_ids is null or cardinality(p_service_ids)=0 or cardinality(p_service_ids)>50
    or (select count(distinct x) from unnest(p_service_ids) x) <> cardinality(p_service_ids) then raise exception 'Select distinct analysis services'; end if;
  if (select count(*) from public.analysis_services s join public.service_categories c on c.service_id=s.id
      where s.id=any(p_service_ids) and s.active and c.category=p_sample_category) <> cardinality(p_service_ids) then
    raise exception 'Analysis service unavailable for this category';
  end if;
  if not p_staff_assisted and exists(select 1 from public.intake_tickets where client_user_id=auth.uid() and status in ('WAITING','CALLED','HOLD')) then
    raise exception 'An active ticket already exists';
  end if;
  v_date := (clock_timestamp() at time zone 'Asia/Manila')::date;
  v_prefix := case when p_sample_category in ('POTABLE_WATER','WASTEWATER') then 'W' when p_sample_category in ('RAW_FOOD','PROCESSED_FOOD','FEEDS') then 'F' else 'P' end;
  insert into public.intake_tickets(queue_date,ticket_prefix,ticket_sequence,creation_request_id,
    session_token,client_user_id,source,created_by_staff,client_name,company_name,contact_phone,
    sample_category,sample_count,urgency_declared)
  values(v_date,v_prefix,queue_private.next_ticket_sequence(v_date,v_prefix),p_request_id,
    case when not p_staff_assisted then p_request_id end,case when not p_staff_assisted then auth.uid() end,
    case when p_staff_assisted then 'STAFF_ASSISTED' else 'SELF_SERVICE' end,case when p_staff_assisted then auth.uid() end,
    trim(p_client_name),nullif(trim(p_company_name),''),nullif(trim(p_contact_phone),''),p_sample_category,p_sample_count,p_urgency_declared)
  returning * into t;
  insert into public.ticket_analysis_requests(ticket_id,service_id) select t.id,unnest(p_service_ids);
  insert into public.ticket_events(ticket_id,actor_user_id,event_type,next_status) values(t.id,auth.uid(),'CREATED','WAITING');
  return t;
end $$;

create function public.staff_ticket_action(p_ticket_id uuid, p_expected_version bigint, p_action text, p_note text default null)
returns public.intake_tickets language plpgsql security definer set search_path = '' as $$
declare t public.intake_tickets; old_status public.intake_status; v_session uuid; counter_id uuid;
begin
  if not coalesce(queue_private.is_staff(),false) then raise exception 'Staff access required' using errcode='42501'; end if;
  if p_note is not null and length(p_note)>1000 then raise exception 'Note too long'; end if;
  select current_session_id into v_session from queue_private.queue_control where singleton for update;
  if not exists(select 1 from public.operating_sessions where id=v_session and closed_at is null) then raise exception 'Operating session is closed'; end if;
  select * into t from public.intake_tickets where id=p_ticket_id for update;
  if not found then raise exception 'Ticket not found'; end if;
  if p_expected_version is null or t.row_version<>p_expected_version then raise exception 'Ticket changed; refresh and retry' using errcode='40001'; end if;
  old_status:=t.status;
  case p_action
    when 'CALL' then
      if t.status<>'WAITING' then raise exception 'Only waiting tickets can be called'; end if;
      if exists(select 1 from public.intake_tickets where status='CALLED') then raise exception 'Counter already has a called ticket'; end if;
      select id into counter_id from public.intake_bays where name='Counter' and active;
      if counter_id is null then raise exception 'Counter unavailable'; end if;
      t.status:='CALLED'; t.assigned_bay:=counter_id; t.called_at:=clock_timestamp(); t.called_session_id:=v_session;
    when 'RECALL' then
      if t.status<>'CALLED' then raise exception 'Only called tickets can be recalled'; end if;
      t.called_at:=clock_timestamp();
    when 'RECEIVE' then
      if t.status<>'CALLED' then raise exception 'Call the ticket before receiving'; end if;
      t.status:='RECEIVED'; t.completed_at:=clock_timestamp();
    when 'HOLD' then
      if t.status not in ('WAITING','CALLED') or nullif(trim(p_note),'') is null then raise exception 'Hold requires active ticket and reason'; end if;
      t.status:='HOLD'; t.assigned_bay:=null; t.called_session_id:=null;
    when 'NO_SHOW' then
      if t.status<>'CALLED' then raise exception 'Only called tickets can be marked no-show'; end if;
      t.status:='NO_SHOW'; t.assigned_bay:=null; t.called_session_id:=null;
    when 'REQUEUE' then
      if t.status not in ('HOLD','NO_SHOW') then raise exception 'Only held/no-show tickets can requeue'; end if;
      if t.client_user_id is not null and exists(select 1 from public.intake_tickets where client_user_id=t.client_user_id and id<>t.id and status in ('WAITING','CALLED','HOLD')) then raise exception 'Client already has an active ticket'; end if;
      t.status:='WAITING'; t.queue_entered_at:=clock_timestamp(); t.assigned_bay:=null; t.called_session_id:=null;
    when 'APPROVE_PRIORITY' then
      if t.status not in ('WAITING','HOLD') or nullif(trim(p_note),'') is null then raise exception 'Priority approval requires waiting/held ticket and reason'; end if;
      t.is_rush:=true; t.priority_approved_by:=auth.uid(); t.priority_approved_at:=clock_timestamp();
    when 'REMOVE_PRIORITY' then
      if t.status not in ('WAITING','HOLD') then raise exception 'Priority change requires waiting/held ticket'; end if;
      t.is_rush:=false; t.priority_approved_by:=null; t.priority_approved_at:=null;
    else raise exception 'Unknown ticket action';
  end case;
  update public.intake_tickets set status=t.status, assigned_bay=t.assigned_bay, called_at=t.called_at,
    completed_at=t.completed_at, called_session_id=t.called_session_id,queue_entered_at=t.queue_entered_at,
    is_rush=t.is_rush,priority_approved_by=t.priority_approved_by,priority_approved_at=t.priority_approved_at,
    updated_at=clock_timestamp(),row_version=row_version+1 where id=t.id returning * into t;
  insert into public.ticket_events(ticket_id,actor_user_id,event_type,previous_status,next_status,note)
    values(t.id,auth.uid(),p_action,old_status,t.status,nullif(trim(p_note),''));
  return t;
end $$;

revoke all on function public.open_queue_session(uuid), public.close_queue_session(uuid),
 public.create_intake_ticket(uuid,text,text,text,public.sample_category,integer,uuid[],boolean,boolean),
 public.staff_ticket_action(uuid,bigint,text,text) from public,anon,authenticated;
grant execute on function public.open_queue_session(uuid), public.close_queue_session(uuid),
 public.create_intake_ticket(uuid,text,text,text,public.sample_category,integer,uuid[],boolean,boolean),
 public.staff_ticket_action(uuid,bigint,text,text) to authenticated;
-- No auth settings, staff accounts, PII, or Realtime publication changes here.
