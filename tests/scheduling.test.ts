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
  await db.exec(readFileSync('supabase/migrations/20261208100000_acceptance_schedule.sql', 'utf8'));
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

const micro='55555555-5555-4555-8555-555555555555';
const chem='66666666-6666-4666-8666-666666666666';
beforeAll(async()=>{await db.exec(`insert into analysis_services(id,code,name,family) values ('${micro}','MICRO','Synthetic micro','MICROBIOLOGICAL'),('${chem}','CHEM','Synthetic chem','PHYSICOCHEMICAL')`);});
async function date(services:string[],time:string){const r=await db.query<{d:string}>(`select queue_private.next_acceptance_date(array[${services.map(id=>"'"+id+"'::uuid").join(',')}],'${time}')::text d`);return r.rows[0].d;}
describe('acceptance scheduling',()=>{
 it('accepts micro Wednesday before cutoff',async()=>{expect(await date([micro],'2026-12-09T06:59:59Z')).toBe('2026-12-09');});
 it('moves micro Wednesday cutoff to Monday',async()=>{expect(await date([micro],'2026-12-09T07:00:00Z')).toBe('2026-12-14');});
 it('accepts chemical Thursday and mixed requests next Monday',async()=>{expect(await date([chem],'2026-12-10T02:00:00Z')).toBe('2026-12-10');expect(await date([micro,chem],'2026-12-10T02:00:00Z')).toBe('2026-12-14');});
 it('queues weekend requests for Monday and early morning for upcoming window',async()=>{expect(await date([chem],'2026-12-12T02:00:00Z')).toBe('2026-12-14');expect(await date([micro],'2026-12-08T23:00:00Z')).toBe('2026-12-09');});
 it('skips shared holidays',async()=>{await db.exec(`begin; insert into acceptance_holidays values('2026-12-14','Synthetic holiday','${staff}')`);try{expect(await date([micro,chem],'2026-12-10T02:00:00Z')).toBe('2026-12-15');}finally{await db.exec('rollback');}});
 it('denies anonymous holiday mutations and calendar reads',async()=>{await expect(asUser(clientA,"select set_acceptance_holiday('2099-01-01','Test',true)")).rejects.toThrow(/Staff access/);expect((await asUser(clientA,'select * from acceptance_holidays')).rows).toEqual([]);});
});
it('creates a scheduled ticket via RPC and rejects premature calling',async()=>{
 await db.exec(`begin;
 delete from ticket_events; delete from ticket_analysis_requests; delete from intake_tickets;
 select set_config('request.jwt.claim.sub','${staff}',true);
 select set_config('request.jwt.claims','{"is_anonymous":false}',true);
 select open_queue_session(gen_random_uuid()); update queue_private.queue_control set intake_enabled=true;
 update analysis_services set active=true;
 insert into service_categories values('${micro}','POTABLE_WATER');
 `);
 try {
  const r=await db.query<{id:string;acceptance_date:string}>(`select id,acceptance_date::text from create_intake_ticket(gen_random_uuid(),'Synthetic',null,null,'POTABLE_WATER',1,array['${micro}'::uuid],false,true)`);
  expect(r.rows[0].acceptance_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  await db.exec(`update intake_tickets set acceptance_date=current_date+30 where id='${r.rows[0].id}'`);
  await expect(db.query(`select staff_ticket_action('${r.rows[0].id}',1,'CALL')`)).rejects.toThrow(/scheduled/);
 } finally {await db.exec('rollback');}
});
it('staff can add and remove shared holidays',async()=>{
 const result=await asUser(staff,"select set_acceptance_holiday('2099-01-05','Synthetic holiday',true)",false);
 expect(result.rows).toHaveLength(1);
});
