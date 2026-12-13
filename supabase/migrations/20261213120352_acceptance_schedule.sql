alter table queue_private.queue_control add column intake_expires_at timestamptz;
-- Shared holiday calendar; numbering remains based on original queue_date.
create table public.acceptance_holidays (
 holiday_date date primary key,
 reason text not null check(length(trim(reason)) between 1 and 200),
 marked_by uuid not null references public.staff_members(user_id)
);
alter table public.acceptance_holidays enable row level security;
revoke all on public.acceptance_holidays from public,anon,authenticated;
grant select on public.acceptance_holidays to authenticated;
create policy holidays_staff_read on public.acceptance_holidays for select to authenticated using ((select queue_private.is_staff()));
alter table public.intake_tickets add column acceptance_date date;
update public.intake_tickets set acceptance_date=queue_date;
alter table public.intake_tickets alter column acceptance_date set not null;
alter table public.intake_tickets alter column acceptance_date set default ((now() at time zone 'Asia/Manila')::date);
-- Before 08:00 the upcoming window is today; at 15:00 it is the next eligible day.
create function queue_private.next_acceptance_date(p_services uuid[], p_now timestamptz) returns date
language plpgsql stable security definer set search_path='' as $$
declare d date := (p_now at time zone 'Asia/Manila')::date; micro boolean;
begin
 if p_services is null or cardinality(p_services)=0 then raise exception 'Analysis services required'; end if;
 select bool_or(family='MICROBIOLOGICAL') into micro from public.analysis_services where id=any(p_services);
 if micro is null then raise exception 'Analysis services unavailable'; end if;
 if (p_now at time zone 'Asia/Manila')::time >= time '15:00' then d:=d+1; end if;
 for i in 0..3660 loop
  if extract(isodow from d) between 1 and (case when micro then 3 else 4 end)
   and not exists(select 1 from public.acceptance_holidays where holiday_date=d) then return d; end if;
  d:=d+1;
 end loop;
 raise exception 'No acceptance day available';
end $$;
revoke all on function queue_private.next_acceptance_date(uuid[],timestamptz) from public,anon,authenticated;
create function public.set_acceptance_holiday(p_date date,p_reason text,p_closed boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not coalesce(queue_private.is_staff(),false) then raise exception 'Staff access required' using errcode='42501'; end if;
 perform 1 from queue_private.queue_control where singleton for update;
 if p_date is null or p_date < (clock_timestamp() at time zone 'Asia/Manila')::date or p_closed is null then raise exception 'Choose today or a future date'; end if;
 if p_closed then
  insert into public.acceptance_holidays values(p_date,trim(p_reason),auth.uid())
   on conflict(holiday_date) do update set reason=excluded.reason,marked_by=excluded.marked_by;
  -- Only uncalled tickets move; already called/received tickets retain history.
  update public.intake_tickets t set acceptance_date=queue_private.next_acceptance_date(
   array(select service_id from public.ticket_analysis_requests where ticket_id=t.id),
   (p_date + time '15:00') at time zone 'Asia/Manila'),
   row_version=row_version+1,updated_at=clock_timestamp()
   where acceptance_date=p_date and status in ('WAITING','HOLD','NO_SHOW');
 else
  delete from public.acceptance_holidays where holiday_date=p_date;
  -- Removing a holiday does not silently pull promised dates forward.
 end if;
end $$;
revoke all on function public.set_acceptance_holiday(date,text,boolean) from public,anon,authenticated;
grant execute on function public.set_acceptance_holiday(date,text,boolean) to authenticated;
create or replace function public.create_intake_ticket(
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
  if not (select intake_enabled and (intake_expires_at is null or clock_timestamp() < intake_expires_at) from queue_private.queue_control where singleton)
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
    sample_category,sample_count,urgency_declared,acceptance_date)
  values(v_date,v_prefix,queue_private.next_ticket_sequence(v_date,v_prefix),p_request_id,
    case when not p_staff_assisted then p_request_id end,case when not p_staff_assisted then auth.uid() end,
    case when p_staff_assisted then 'STAFF_ASSISTED' else 'SELF_SERVICE' end,case when p_staff_assisted then auth.uid() end,
    trim(p_client_name),nullif(trim(p_company_name),''),nullif(trim(p_contact_phone),''),p_sample_category,p_sample_count,p_urgency_declared,queue_private.next_acceptance_date(p_service_ids,clock_timestamp()))
  returning * into t;
  insert into public.ticket_analysis_requests(ticket_id,service_id) select t.id,unnest(p_service_ids);
  insert into public.ticket_events(ticket_id,actor_user_id,event_type,next_status) values(t.id,auth.uid(),'CREATED','WAITING');
  return t;
end $$;

create or replace function public.staff_ticket_action(p_ticket_id uuid, p_expected_version bigint, p_action text, p_note text default null)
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
      if (t.acceptance_date = (clock_timestamp() at time zone 'Asia/Manila')::date and (clock_timestamp() at time zone 'Asia/Manila')::time < time '08:00') or t.acceptance_date > (clock_timestamp() at time zone 'Asia/Manila')::date or exists(select 1 from public.acceptance_holidays where holiday_date=(clock_timestamp() at time zone 'Asia/Manila')::date) then raise exception 'Ticket is scheduled for a later acceptance day or today is a holiday'; end if;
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

-- Owner-only aggregate RPC. No table read grants or broad Realtime policies.
create or replace function public.get_my_queue_estimate(p_ticket_id uuid)
returns table (
  ticket_id uuid, ticket_version bigint, ticket_status public.intake_status,
  queue_position bigint, tickets_ahead bigint, estimated_wait_minutes bigint,
  session_open boolean, calculated_at timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
declare own public.intake_tickets; v_ahead bigint; v_work bigint; v_called bigint; v_open boolean;
begin
  -- Validate ownership BEFORE reading any other queue rows. Staff do not get an
  -- arbitrary client lookup through this endpoint; their console has separate access.
  if auth.uid() is null then raise exception 'Ticket unavailable' using errcode='42501'; end if;
  select * into own from public.intake_tickets where id=p_ticket_id and client_user_id=auth.uid();
  if not found then raise exception 'Ticket unavailable' using errcode='42501'; end if;
  select exists(
    select 1 from queue_private.queue_control c join public.operating_sessions s on s.id=c.current_session_id
    where c.singleton and s.closed_at is null
  ) into v_open;
  if own.acceptance_date > (statement_timestamp() at time zone 'Asia/Manila')::date then
    return query select own.id,own.row_version,own.status,null::bigint,null::bigint,null::bigint,false,statement_timestamp();
    return;
  end if;
  if own.status='WAITING' then
    select count(*),coalesce(sum(4::bigint + sample_count::bigint - 1),0)::bigint
      into v_ahead,v_work from public.intake_tickets t
      where t.status='WAITING' and t.acceptance_date <= (statement_timestamp() at time zone 'Asia/Manila')::date and (
        (t.is_rush and not own.is_rush)
        or (t.is_rush=own.is_rush and (t.queue_entered_at,t.id)<(own.queue_entered_at,own.id))
      );
    -- Include the full heuristic workload of the current called client. Do not
    -- subtract elapsed time: called_at can change on recall and is not service progress.
    select coalesce(sum(4::bigint + sample_count::bigint - 1),0)::bigint into v_called
      from public.intake_tickets where status='CALLED';
    return query select own.id,own.row_version,own.status,v_ahead+1,v_ahead,
      case when v_open then v_work+v_called else null::bigint end,v_open,statement_timestamp();
  else
    -- HOLD/NO_SHOW/RECEIVED have no active waiting position; CALLED proceeds now.
    return query select own.id,own.row_version,own.status,null::bigint,null::bigint,
      case when own.status='CALLED' and v_open then 0::bigint else null::bigint end,v_open,statement_timestamp();
  end if;
end $$;
revoke all on function public.get_my_queue_estimate(uuid) from public,anon,authenticated;
grant execute on function public.get_my_queue_estimate(uuid) to authenticated;
