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
  await db.exec(readFileSync('supabase/migrations/20261203162347_queue_foundation.sql', 'utf8'));
  await db.exec(readFileSync('supabase/migrations/20261203162443_secure_queue_operations.sql', 'utf8'));
  await db.exec(readFileSync('supabase/migrations/20261204123727_private_queue_estimate.sql', 'utf8'));
  await db.exec(readFileSync('supabase/migrations/20261204123749_daily_digest.sql', 'utf8'));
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

const newClient = '44444444-4444-4444-8444-444444444444';
const serviceId = '55555555-5555-4555-8555-555555555555';
const requestId = '66666666-6666-4666-8666-666666666666';
async function identity(id: string, anonymous: boolean) {
  await db.exec(`set local role authenticated; select set_config('request.jwt.claim.sub','${id}',true); select set_config('request.jwt.claims','{"is_anonymous":${anonymous}}',true);`);
}
async function scenario(fn: () => Promise<void>, enabled = true) {
  // Isolate directly numbered foundation fixtures from today's RPC allocator.
  // Both deletes are local-test-only and rolled back with the scenario.
  await db.exec(`begin;
    delete from public.intake_tickets;
    delete from queue_private.queue_counters;
    insert into auth.users values ('${newClient}');
    insert into public.analysis_services(id,code,name,family,active) values ('${serviceId}','TEST_ONLY','Synthetic test','MICROBIOLOGICAL',true);
    insert into public.service_categories values ('${serviceId}','POTABLE_WATER');
    update queue_private.queue_control set intake_enabled=${enabled};`);
  try { await fn(); } finally { await db.exec('rollback'); }
}
async function openSession(request = requestId) {
  await identity(staff, false);
  const r = await db.query<{ id: string }>(`select public.open_queue_session('${request}') as id`);
  return r.rows[0].id;
}
const createSql = (request = requestId, category = 'POTABLE_WATER', assisted = false, phone: string | null = '09000000000') =>
  `select * from public.create_intake_ticket('${request}','Synthetic Client',null,${phone ? `'${phone}'` : 'null'},'${category}',2,array['${serviceId}']::uuid[],true,${assisted})`;
type Ticket = { id: string; row_version: number; status: string; is_rush: boolean; queue_entered_at: string; called_at: string | null; client_user_id: string | null; contact_phone: string | null; ticket_number: string; };
async function action(t: Ticket, name: string, note = 'Synthetic test reason') {
  return (await db.query<Ticket>(`select * from public.staff_ticket_action('${t.id}',${t.row_version},'${name}','${note}')`)).rows[0];
}
describe('secure workflow RPCs', () => {
  it('keeps database intake closed by default', async () => {
    await scenario(async () => {
      await openSession(); await identity(newClient, true);
      await expect(db.query(createSql())).rejects.toThrow(/Intake is closed/);
    }, false);
  });
  it('creates an owned ticket idempotently and does not auto-approve urgency', async () => {
    await scenario(async () => {
      await openSession(); await identity(newClient, true);
      const first = (await db.query<Ticket>(createSql())).rows[0];
      const retry = (await db.query<Ticket>(createSql())).rows[0];
      expect(retry.id).toBe(first.id); expect(first.is_rush).toBe(false);
      expect(first.client_user_id).toBe(newClient);
    });
  });
  it('rejects service/category mismatches', async () => {
    await scenario(async () => { await openSession(); await identity(newClient,true);
      await expect(db.query(createSql(requestId,'FEEDS'))).rejects.toThrow(/unavailable/);
    });
  });
  it('denies a client staff-assisted creation', async () => {
    await scenario(async () => { await openSession(); await identity(newClient,true);
      await expect(db.query(createSql(requestId,'POTABLE_WATER',true,null))).rejects.toThrow(/Staff access/);
    });
  });
  it('allows staff-assisted tickets with no fabricated phone or client identity', async () => {
    await scenario(async () => { await openSession();
      const t=(await db.query<Ticket>(createSql(requestId,'POTABLE_WATER',true,null))).rows[0];
      expect(t.contact_phone).toBe(null); expect(t.client_user_id).toBe(null);
    });
  });
  it('calls, recalls, approves priority, and receives with audited version changes', async () => {
    await scenario(async () => { await openSession(); await identity(newClient,true);
      let t=(await db.query<Ticket>(createSql())).rows[0]; await identity(staff,false);
      t=await action(t,'APPROVE_PRIORITY'); expect(t.is_rush).toBe(true);
      t=await action(t,'CALL'); expect(t.status).toBe('CALLED');
      const version=t.row_version; t=await action(t,'RECALL'); expect(t.row_version).toBe(version+1);
      t=await action(t,'RECEIVE'); expect(t.status).toBe('RECEIVED');
      expect((await db.query(`select id from public.ticket_events where ticket_id='${t.id}'`)).rows).toHaveLength(5);
    });
  });
  it('rejects stale staff actions', async () => {
    await scenario(async () => { await openSession(); await identity(newClient,true);
      const t=(await db.query<Ticket>(createSql())).rows[0]; await identity(staff,false);
      await action(t,'CALL'); await expect(action(t,'HOLD')).rejects.toThrow(/changed/);
    });
  });
  it('permits only one called ticket at the single Counter', async () => {
    await scenario(async () => { await openSession(); await identity(newClient,true);
      const t=(await db.query<Ticket>(createSql())).rows[0]; await identity(staff,false);
      const b=(await db.query<Ticket>(createSql('77777777-7777-4777-8777-777777777777','POTABLE_WATER',true,null))).rows[0];
      await action(t,'CALL'); await expect(action(b,'CALL')).rejects.toThrow(/already has/);
    });
  });
  it('requeues held tickets at a new queue timestamp while preserving label', async () => {
    await scenario(async () => { await openSession(); await identity(newClient,true);
      let t=(await db.query<Ticket>(createSql())).rows[0]; const label=t.ticket_number, entered=t.queue_entered_at;
      await identity(staff,false); t=await action(t,'HOLD'); t=await action(t,'REQUEUE');
      expect(t.status).toBe('WAITING'); expect(t.ticket_number).toBe(label);
      expect(new Date(t.queue_entered_at).getTime()).toBeGreaterThanOrEqual(new Date(entered).getTime());
    });
  });
  it('reopening resets prior calls once, preserves position/history, and retries do not reset fresh calls', async () => {
    await scenario(async () => { const firstSession=await openSession(); await identity(newClient,true);
      let t=(await db.query<Ticket>(createSql())).rows[0]; const entered=t.queue_entered_at;
      await identity(staff,false); t=await action(t,'CALL');
      await db.query(`select public.close_queue_session('${firstSession}')`);
      const openingRequest='88888888-8888-4888-8888-888888888888'; await openSession(openingRequest);
      t=(await db.query<Ticket>(`select * from public.intake_tickets where id='${t.id}'`)).rows[0];
      expect(t.status).toBe('WAITING'); expect(t.queue_entered_at).toEqual(entered); expect(t.called_at).not.toBe(null);
      t=await action(t,'CALL'); await openSession(openingRequest);
      expect((await db.query<Ticket>(`select * from public.intake_tickets where id='${t.id}'`)).rows[0].status).toBe('CALLED');
    });
  });
});

type Estimate={ticket_id:string;ticket_version:number;queue_position:number|null;tickets_ahead:number|null;estimated_wait_minutes:number|null;session_open:boolean};
async function estimateFixture(fn:(ids:string[])=>Promise<void>){
  await db.exec(`begin;
    insert into auth.users values ('${newClient}');
    update public.intake_tickets set status='NO_SHOW';
    insert into public.intake_tickets(id,ticket_prefix,ticket_sequence,source,created_by_staff,client_name,sample_category,sample_count,queue_entered_at)
      values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1','W',10,'STAFF_ASSISTED','${staff}','Synthetic ahead','POTABLE_WATER',3,'2026-12-01T00:00:00Z'),
      ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2','F',10,'STAFF_ASSISTED','${staff}','Synthetic behind','FEEDS',1,'2026-12-03T00:00:00Z');
    insert into public.intake_tickets(id,ticket_prefix,ticket_sequence,source,session_token,client_user_id,client_name,contact_phone,sample_category,sample_count,queue_entered_at)
      values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3','W',11,'SELF_SERVICE',gen_random_uuid(),'${newClient}','Synthetic owner','09000000000','WASTEWATER',1,'2026-12-02T00:00:00Z');`);
  try{await fn(['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3']);}finally{await db.exec('rollback');}
}
async function getEstimate(id:string){return (await db.query<Estimate>(`select * from public.get_my_queue_estimate('${id}')`)).rows[0];}
describe('private queue estimate SQL',()=>{
  it('returns only own aggregates, includes carryovers, weights extra samples',async()=>{await estimateFixture(async ids=>{await openSession();await identity(newClient,true);const e=await getEstimate(ids[2]);expect(e.queue_position).toBe(2);expect(e.tickets_ahead).toBe(1);expect(e.estimated_wait_minutes).toBe(6);expect(Object.keys(e).sort()).toEqual(['calculated_at','estimated_wait_minutes','queue_position','session_open','ticket_id','ticket_status','ticket_version','tickets_ahead']);});});
  it('does not expose another owner or staff-assisted ticket',async()=>{await estimateFixture(async ids=>{await identity(newClient,true);await expect(getEstimate(ids[0])).rejects.toThrow('Ticket unavailable');});});
  it('denies unauthenticated RPC execution',async()=>{await db.exec('begin;set local role anon');try{await expect(getEstimate('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3')).rejects.toThrow(/permission denied/);}finally{await db.exec('rollback');}});
  it('does not estimate closed hours but preserves position',async()=>{await estimateFixture(async ids=>{await identity(newClient,true);const e=await getEstimate(ids[2]);expect(e.session_open).toBe(false);expect(e.queue_position).toBe(2);expect(e.estimated_wait_minutes).toBe(null);});});
  it('orders approved urgency ahead but does not prioritize mere declarations',async()=>{await estimateFixture(async ids=>{await db.exec(`update public.intake_tickets set urgency_declared=true where id='${ids[1]}'`);await identity(newClient,true);expect((await getEstimate(ids[2])).queue_position).toBe(2);await db.exec('reset role');await db.exec(`update public.intake_tickets set is_rush=true,priority_approved_by='${staff}',priority_approved_at=now() where id='${ids[1]}'`);await identity(newClient,true);expect((await getEstimate(ids[2])).queue_position).toBe(3);});});
  it('includes called work, excludes held/no-show, and respects end-of-queue reentry',async()=>{await estimateFixture(async ids=>{const session=await openSession();await db.exec('reset role');await db.exec(`update public.intake_tickets set status='CALLED',called_at=now(),called_session_id='${session}',assigned_bay=(select id from public.intake_bays limit 1) where id='${ids[0]}'`);await identity(newClient,true);let e=await getEstimate(ids[2]);expect(e.queue_position).toBe(1);expect(e.estimated_wait_minutes).toBe(6);await db.exec('reset role');await db.exec(`update public.intake_tickets set status='HOLD' where id='${ids[0]}'`);await identity(newClient,true);expect((await getEstimate(ids[2])).estimated_wait_minutes).toBe(0);await db.exec('reset role');await db.exec(`update public.intake_tickets set status='WAITING',queue_entered_at='2026-12-04T00:00:00Z' where id='${ids[0]}'`);await identity(newClient,true);e=await getEstimate(ids[2]);expect(e.tickets_ahead).toBe(0);});});
  it('uses ID as deterministic tie-breaker and excludes self service time',async()=>{await estimateFixture(async ids=>{await openSession();await db.exec('reset role');await db.exec(`update public.intake_tickets set queue_entered_at='2026-12-02T00:00:00Z' where id in ('${ids[0]}','${ids[1]}')`);await identity(newClient,true);const e=await getEstimate(ids[2]);expect(e.queue_position).toBe(3);expect(e.estimated_wait_minutes).toBe(10);});});
  it('places an approved-priority owner ahead of ordinary arrivals',async()=>{await estimateFixture(async ids=>{await openSession();await db.exec('reset role');await db.exec(`update public.intake_tickets set is_rush=true,priority_approved_by='${staff}',priority_approved_at=now() where id='${ids[2]}'`);await identity(newClient,true);expect(await getEstimate(ids[2])).toMatchObject({queue_position:1,tickets_ahead:0,estimated_wait_minutes:0});});});
  it('returns zero for own called ticket only while session is open',async()=>{await estimateFixture(async ids=>{const session=await openSession();await db.exec('reset role');await db.exec(`update public.intake_tickets set status='CALLED',called_at=now(),called_session_id='${session}',assigned_bay=(select id from public.intake_bays limit 1) where id='${ids[2]}'`);await identity(newClient,true);expect(await getEstimate(ids[2])).toMatchObject({queue_position:null,estimated_wait_minutes:0});await identity(staff,false);await db.query(`select public.close_queue_session('${session}')`);await identity(newClient,true);expect((await getEstimate(ids[2])).estimated_wait_minutes).toBe(null);});});
  it('returns no waiting position for held or completed tickets',async()=>{await estimateFixture(async ids=>{await db.exec(`update public.intake_tickets set status='HOLD' where id='${ids[2]}'`);await identity(newClient,true);const e=await getEstimate(ids[2]);expect(e.queue_position).toBe(null);expect(e.estimated_wait_minutes).toBe(null);});});
});

describe('staff-only daily digest SQL',()=>{
  it('denies client access even through a security-definer aggregate',async()=>{await expect(asUser(clientA,'select public.get_daily_digest_metrics()')).rejects.toThrow(/Staff access/);});
  it('denies unauthenticated execution',async()=>{await db.exec('begin;set local role anon');try{await expect(db.query('select public.get_daily_digest_metrics()')).rejects.toThrow(/permission denied/);}finally{await db.exec('rollback');}});
  it('calculates Manila boundaries, receipts/carryovers, first-call wait and current status counts',async()=>{
    await db.exec(`begin;
      -- Exclude existing fixtures from this day's arrivals.
      update public.intake_tickets set created_at='2000-01-01T00:00:00Z';
      insert into public.intake_tickets(id,ticket_prefix,ticket_sequence,source,created_by_staff,client_name,sample_category,sample_count,status,created_at,completed_at)
      values
      ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1','P',101,'STAFF_ASSISTED','${staff}','Synthetic PII must not leave SQL','PLANT_EXTRACT',2,'RECEIVED',
        ((now() at time zone 'Asia/Manila')::date::timestamp at time zone 'Asia/Manila')+interval '1 hour',
        ((now() at time zone 'Asia/Manila')::date::timestamp at time zone 'Asia/Manila')+interval '2 hours'),
      ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2','F',102,'STAFF_ASSISTED','${staff}','Synthetic carryover','FEEDS',3,'RECEIVED',
        ((now() at time zone 'Asia/Manila')::date::timestamp at time zone 'Asia/Manila')-interval '1 second',
        ((now() at time zone 'Asia/Manila')::date::timestamp at time zone 'Asia/Manila')+interval '2 hours'),
      ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb3','W',103,'STAFF_ASSISTED','${staff}','Synthetic no-show','POTABLE_WATER',1,'NO_SHOW',
        ((now() at time zone 'Asia/Manila')::date::timestamp at time zone 'Asia/Manila')+interval '1 hour',null);
      insert into public.ticket_events(ticket_id,event_type,created_at) select 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1','CALL',created_at+interval '10 minutes' from public.intake_tickets where id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1';
      insert into public.ticket_events(ticket_id,event_type,created_at) select 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1','RECALL',created_at+interval '20 minutes' from public.intake_tickets where id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1';`);
    try{await identity(staff,false);const {rows}=await db.query<{m:Record<string,unknown>}>('select public.get_daily_digest_metrics() as m');const m=rows[0].m;
      expect(m).toMatchObject({checked_in_clients:2,received_clients:2,received_samples:5,average_wait_minutes:10,median_wait_minutes:10,wait_observations:1,no_show_clients:1,peak_check_in_hours:[1],peak_hour_clients:2});
      expect(m.category_check_ins).toMatchObject({PLANT_EXTRACT:1,POTABLE_WATER:1,FEEDS:0});expect(JSON.stringify(m)).not.toMatch(/Synthetic|bbbbbbbb|client_name|session_token|contact_phone/);
    }finally{await db.exec('rollback');}
  });
  it('enforces a transactional per-staff cooldown',async()=>{await db.exec('begin');try{await identity(staff,false);await db.query('select public.get_daily_digest_metrics()');await expect(db.query('select public.get_daily_digest_metrics()')).rejects.toThrow(/cooldown/);}finally{await db.exec('rollback');}});
});
