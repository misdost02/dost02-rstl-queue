-- Staff-only aggregates. No raw client records leave the function.
create table queue_private.digest_requests (
  user_id uuid primary key references public.staff_members(user_id),
  requested_at timestamptz not null
);
alter table queue_private.digest_requests enable row level security;
revoke all on queue_private.digest_requests from public,anon,authenticated;
create function public.get_daily_digest_metrics() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare day date; starts timestamptz; ends timestamptz; result jsonb; claimed uuid;
begin
  if not coalesce(queue_private.is_staff(),false) then raise exception 'Staff access required' using errcode='42501'; end if;
  -- Distributed per-staff cooldown, not an in-memory/server-instance rate limiter.
  insert into queue_private.digest_requests(user_id,requested_at) values(auth.uid(),clock_timestamp())
    on conflict(user_id) do update set requested_at=excluded.requested_at
    where queue_private.digest_requests.requested_at <= clock_timestamp()-interval '60 seconds'
    returning user_id into claimed;
  if claimed is null then raise exception 'Report cooldown: retry after 60 seconds' using errcode='P0001'; end if;
  day := (statement_timestamp() at time zone 'Asia/Manila')::date;
  starts := day::timestamp at time zone 'Asia/Manila';
  ends := (day+1)::timestamp at time zone 'Asia/Manila';
  with arrivals as (
    select id,sample_category,status from public.intake_tickets where created_at>=starts and created_at<ends
  ), first_calls as (
    select t.id,extract(epoch from (min(e.created_at)-t.created_at))/60.0 as minutes
    from public.intake_tickets t join public.ticket_events e on e.ticket_id=t.id and e.event_type='CALL'
    where t.created_at>=starts and t.created_at<ends and e.created_at>=t.created_at
    group by t.id,t.created_at
  ), hours as (
    select extract(hour from created_at at time zone 'Asia/Manila')::integer as hour,count(*) as clients
    from public.intake_tickets where created_at>=starts and created_at<ends group by 1
  )
  select jsonb_build_object(
    'report_date',day,'timezone','Asia/Manila','generated_at',statement_timestamp(),
    'checked_in_clients',(select count(*) from arrivals),
    'received_clients',(select count(*) from public.intake_tickets where status='RECEIVED' and completed_at>=starts and completed_at<ends),
    'received_samples',(select coalesce(sum(sample_count::bigint),0) from public.intake_tickets where status='RECEIVED' and completed_at>=starts and completed_at<ends),
    'average_wait_minutes',(select round(avg(minutes),2) from first_calls),
    'median_wait_minutes',(select round((percentile_cont(0.5) within group(order by minutes))::numeric,2) from first_calls),
    'wait_observations',(select count(*) from first_calls),
    'no_show_clients',(select count(*) from arrivals where status='NO_SHOW'),
    'held_clients',(select count(*) from arrivals where status='HOLD'),
    'unresolved_clients',(select count(*) from arrivals where status in ('WAITING','CALLED','HOLD')),
    'open_backlog_clients',(select count(*) from public.intake_tickets where status in ('WAITING','CALLED','HOLD')),
    'peak_check_in_hours',coalesce((select jsonb_agg(hour order by hour) from hours where clients=(select max(clients) from hours)),'[]'::jsonb),
    'peak_hour_clients',coalesce((select max(clients) from hours),0),
    'category_check_ins',(select jsonb_object_agg(category,clients) from (
      select c::text as category,(select count(*) from arrivals a where a.sample_category=c) as clients
      from unnest(enum_range(null::public.sample_category)) c
    ) categories)
  ) into result;
  return result;
end $$;
revoke all on function public.get_daily_digest_metrics() from public,anon,authenticated;
grant execute on function public.get_daily_digest_metrics() to authenticated;
