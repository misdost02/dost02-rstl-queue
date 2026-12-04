-- Owner-only aggregate RPC. No table read grants or broad Realtime policies.
create function public.get_my_queue_estimate(p_ticket_id uuid)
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
  if own.status='WAITING' then
    select count(*),coalesce(sum(4::bigint + sample_count::bigint - 1),0)::bigint
      into v_ahead,v_work from public.intake_tickets t
      where t.status='WAITING' and (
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
