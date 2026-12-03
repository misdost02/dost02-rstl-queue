-- Pending hosted application and real two-client Realtime verification.
-- Publish only ticket updates; keep internal event notes and
-- membership/control tables out of the publication. RLS remains the read boundary.
-- Default replica identity avoids full previous-row personal data on updates.
do $$
begin
  if not exists(select 1 from pg_publication where pubname='supabase_realtime') then
    raise exception 'Supabase Realtime publication is missing';
  end if;
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime'
    and schemaname='public' and tablename='intake_tickets') then
    alter publication supabase_realtime add table public.intake_tickets;
  end if;
end $$;
-- No additional SELECT policies, grants, broad broadcasts, or replica identity FULL.
