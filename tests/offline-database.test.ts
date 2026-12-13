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
  await db.exec(readFileSync('supabase/migrations/20261213120352_acceptance_schedule.sql', 'utf8'));
  await db.exec(readFileSync('supabase/migrations/20261213131309_offline_reconciliation.sql','utf8'));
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


const operation='77777777-7777-4777-8777-777777777777';
const receipt=`select reconcile_offline_receipt('${operation}',(select id from intake_tickets where ticket_prefix='W'),1,transaction_timestamp())`;
describe('offline receipt reconciliation',()=>{
 it('rejects client invocation',async()=>{await expect(asUser(clientA,receipt)).rejects.toThrow(/Staff access/);});
 it('checks optimistic version and eligibility',async()=>{
  await db.exec(`begin; update intake_tickets set row_version=2;`);
  try{await db.exec(`select set_config('request.jwt.claim.sub','${staff}',true);select set_config('request.jwt.claims','{"is_anonymous":false}',true);`);await expect(db.query(receipt)).rejects.toThrow(/changed/);}finally{await db.exec('rollback');}
 });
 it('atomically receives existing tickets with one audit event on retry',async()=>{
  await db.exec(`begin; select set_config('request.jwt.claim.sub','${staff}',true);select set_config('request.jwt.claims','{"is_anonymous":false}',true);update intake_tickets set acceptance_date=current_date-1;`);
  try{await db.query(receipt);await db.query(receipt);expect((await db.query<{status:string}>("select status from intake_tickets where ticket_prefix='W'")).rows[0].status).toBe('RECEIVED');expect((await db.query<{n:number}>("select count(*)::int n from ticket_events where event_type='OFFLINE_RECEIVE'")).rows[0].n).toBe(1);}finally{await db.exec('rollback');}
 });
});
