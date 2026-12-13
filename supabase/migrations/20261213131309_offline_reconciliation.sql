-- Apply only after review; existing tickets only. No offline live CALL notification.
create table queue_private.offline_receipts (
 operation_id uuid primary key,
 actor_id uuid not null references auth.users(id),
 ticket_id uuid not null references public.intake_tickets(id),
 recorded_at timestamptz not null,
 synced_at timestamptz not null default clock_timestamp()
);
revoke all on queue_private.offline_receipts from public,anon,authenticated;
create function public.reconcile_offline_receipt(p_operation_id uuid,p_ticket_id uuid,p_expected_version bigint,p_recorded_at timestamptz) returns void
language plpgsql security definer set search_path='' as $$
declare t public.intake_tickets; prior queue_private.offline_receipts; old_status public.intake_status;
begin
 if not coalesce(queue_private.is_staff(),false) then raise exception 'Staff access required' using errcode='42501'; end if;
 if p_operation_id is null or p_recorded_at is null or p_recorded_at>clock_timestamp()+interval '5 minutes' or p_recorded_at<clock_timestamp()-interval '24 hours' then raise exception 'Invalid or expired offline receipt'; end if;
 -- Serialize idempotent retries, including uncertain network responses.
 perform pg_advisory_xact_lock(hashtextextended(p_operation_id::text,0));
 select * into prior from queue_private.offline_receipts where operation_id=p_operation_id;
 if found then
  if prior.actor_id<>auth.uid() or prior.ticket_id<>p_ticket_id or prior.recorded_at<>p_recorded_at then raise exception 'Operation mismatch'; end if;
  return;
 end if;
 select * into t from public.intake_tickets where id=p_ticket_id for update;
 if not found or t.row_version<>p_expected_version or t.status not in ('WAITING','CALLED') then raise exception 'Ticket changed; review manually' using errcode='40001'; end if;
 if p_recorded_at<t.created_at or t.acceptance_date>(p_recorded_at at time zone 'Asia/Manila')::date then raise exception 'Ticket not eligible at recorded time'; end if;
 old_status:=t.status;
 update public.intake_tickets set status='RECEIVED',completed_at=p_recorded_at,assigned_bay=null,called_session_id=null,row_version=row_version+1,updated_at=clock_timestamp() where id=t.id;
 insert into public.ticket_events(ticket_id,actor_user_id,event_type,previous_status,next_status,note)
 values(t.id,auth.uid(),'OFFLINE_RECEIVE',old_status,'RECEIVED','Staff confirms manual call and actual sample receipt at '||p_recorded_at::text||'; reconciled after outage. No live call alert sent.');
 insert into queue_private.offline_receipts(operation_id,actor_id,ticket_id,recorded_at) values(p_operation_id,auth.uid(),t.id,p_recorded_at);
end $$;
revoke all on function public.reconcile_offline_receipt(uuid,uuid,bigint,timestamptz) from public,anon;
grant execute on function public.reconcile_offline_receipt(uuid,uuid,bigint,timestamptz) to authenticated;
