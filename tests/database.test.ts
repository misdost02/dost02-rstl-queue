import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, describe, it, expect } from 'vitest';
const db = new PGlite();
const clientA = '11111111-1111-4111-8111-111111111111';
const clientB = '22222222-2222-4222-8222-222222222222';
const staff = '33333333-3333-4333-8333-333333333333';
beforeAll(async () => {
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
    grant usage on schema auth to authenticated;
    grant execute on all functions in schema auth to authenticated;`);
  await db.exec(readFileSync('supabase/migrations/20261203000100_queue_foundation.sql', 'utf8'));
  await db.exec(`insert into auth.users values ('${clientA}'),('${clientB}'),('${staff}');
    insert into public.staff_members(user_id,role) values ('${staff}','RECEPTIONIST');
    insert into public.intake_tickets(ticket_prefix,ticket_sequence,client_user_id,session_token,source,client_name,contact_phone,sample_category)
    values ('W',1,'${clientA}',gen_random_uuid(),'SELF_SERVICE','Synthetic A','09000000000','POTABLE_WATER'),
    ('F',1,'${clientB}',gen_random_uuid(),'SELF_SERVICE','Synthetic B','09000000001','FEEDS');`);
}, 30000);
afterAll(async () => { await db.close(); });
async function asUser(id: string, sql: string, anonymous = true) {
  await db.exec(`begin; set local role authenticated; select set_config('request.jwt.claim.sub','${id}',true); select set_config('request.jwt.claims','{"is_anonymous":${anonymous}}',true);`);
  try { return await db.query(sql); } finally { await db.exec('rollback'); }
}
describe('database foundation (embedded PostgreSQL, synthetic Auth)', () => {
  it('isolates client rows', async () => {
    const result = await asUser(clientA, 'select client_name from public.intake_tickets');
    expect(result.rows).toEqual([{ client_name: 'Synthetic A' }]);
  });
  it('allows explicit staff to read both rows', async () => {
    expect((await asUser(staff, 'select id from public.intake_tickets', false)).rows).toHaveLength(2);
  });
  it('does not treat an anonymous session as staff even with membership', async () => {
    expect((await asUser(staff, 'select id from public.intake_tickets')).rows).toHaveLength(0);
  });
  it('denies client status mutation and staff self-enrollment', async () => {
    await expect(asUser(clientA, "update public.intake_tickets set status='NO_SHOW'")).rejects.toThrow(/permission denied/);
    await expect(asUser(clientA, `insert into public.staff_members(user_id,role) values ('${clientA}','ADMIN')`)).rejects.toThrow(/permission denied/);
  });
  it('denies unauthenticated table reads', async () => {
    await db.exec('begin; set local role anon');
    try { await expect(db.query('select * from public.intake_tickets')).rejects.toThrow(/permission denied/); }
    finally { await db.exec('rollback'); }
  });
  it('allocates separate date/prefix counters and handles values over 99', async () => {
    const result = await db.query(`select queue_private.next_ticket_sequence('2026-12-03','W') as n`);
    expect(result.rows).toEqual([{ n: 1 }]);
    expect((await db.query(`select queue_private.next_ticket_sequence('2026-12-03','W') as n`)).rows).toEqual([{ n: 2 }]);
    expect((await db.query(`select queue_private.next_ticket_sequence('2026-12-04','W') as n`)).rows).toEqual([{ n: 1 }]);
    await db.exec(`insert into public.intake_tickets(ticket_prefix,ticket_sequence,source,created_by_staff,client_name,sample_category) values ('F',100,'STAFF_ASSISTED','${staff}','Synthetic C','FEEDS')`);
    expect((await db.query("select ticket_number from public.intake_tickets where ticket_sequence=100")).rows).toEqual([{ ticket_number: 'F-100' }]);
  });
  it('denies clients internal counter allocation', async () => {
    await expect(asUser(clientA, "select queue_private.next_ticket_sequence('2026-12-03','W')")).rejects.toThrow(/permission denied/);
  });
});
