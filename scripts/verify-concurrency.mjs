// Isolated PostgreSQL only: no DATABASE_URL, hosted keys, or production writes.
import EmbeddedPostgres from 'embedded-postgres';
import { Pool } from 'pg';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, readdir } from 'node:fs/promises';
import { createServer } from 'node:net';
import assert from 'node:assert/strict';
const listener=createServer();await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve));
const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
await mkdir('.verification',{recursive:true});
const password=randomUUID();
const postgres=new EmbeddedPostgres({databaseDir:`.verification/pg-${randomUUID()}`,user:'postgres',password,port,persistent:false,postgresFlags:['-h','127.0.0.1','-c','wal_level=logical'],onLog:()=>{},onError:()=>{}});
let pool,admin;
let checks=0;
function pass(message){checks++;console.log(`PASS ${message}`);}
try{
  await postgres.initialise();await postgres.start();
  admin=postgres.getPgClient();await admin.connect();
  // Reuse the library-generated local connection settings. No external URL accepted.
  pool=new Pool({user:'postgres',password,database:'postgres',host:'127.0.0.1',port,max:24});
  await admin.query(`create role anon;create role authenticated;create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
    grant usage on schema auth to authenticated; grant execute on all functions in schema auth to authenticated;
    create publication supabase_realtime;`);
  for(const name of (await readdir('supabase/migrations')).filter(n=>n.endsWith('.sql')).sort())await admin.query(await readFile(`supabase/migrations/${name}`,'utf8'));
  pass('All migrations apply to real PostgreSQL 17 (synthetic Auth schema)');
  const staff=randomUUID(),secondStaff=randomUUID(),service=randomUUID();
  const owners=Array.from({length:16},()=>randomUUID());
  await admin.query('insert into auth.users(id) select unnest($1::uuid[])',[[staff,secondStaff,...owners]]);
  await admin.query("insert into public.staff_members(user_id,role) values($1,'RECEPTIONIST'),($2,'RECEPTIONIST')",[staff,secondStaff]);
  await admin.query("insert into public.analysis_services(id,code,name,family,active) values($1,'SYNTHETIC','Synthetic service','MICROBIOLOGICAL',true)",[service]);
  await admin.query("insert into public.service_categories values($1,'POTABLE_WATER')",[service]);
  await admin.query('update queue_private.queue_control set intake_enabled=true');
  async function asUser(owner,staffUser,operation){
    const connection=await pool.connect();
    try{await connection.query('begin');await connection.query('set local role authenticated');
      await connection.query("select set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claims',$2,true)",[owner,JSON.stringify({is_anonymous:!staffUser})]);
      const result=await operation(connection);await connection.query('commit');return result;
    }catch(error){await connection.query('rollback');throw error;}finally{connection.release();}
  }
  const openingRequest=randomUUID();
  const session=(await asUser(staff,true,c=>c.query('select public.open_queue_session($1) as id',[openingRequest]))).rows[0].id;
  const create=(owner,request)=>asUser(owner,false,c=>c.query("select * from public.create_intake_ticket($1,'Synthetic client',null,'09000000000','POTABLE_WATER',2,array[$2]::uuid[],true,false)",[request,service]));
  const created=await Promise.all(owners.map(owner=>create(owner,randomUUID())));
  const tickets=created.map(r=>r.rows[0]);
  assert.equal(new Set(tickets.map(t=>t.ticket_number)).size,16);
  assert.deepEqual(tickets.map(t=>Number(t.ticket_sequence)).sort((a,b)=>a-b),Array.from({length:16},(_,i)=>i+1));
  assert(tickets.every(t=>t.is_rush===false));
  pass('16 independent simultaneous check-ins have unique sequential numbers; declarations do not grant priority');
  const retryOwner=randomUUID(),retryId=randomUUID();await admin.query('insert into auth.users values($1)',[retryOwner]);
  const retries=await Promise.all(Array.from({length:12},()=>create(retryOwner,retryId)));
  assert.equal(new Set(retries.map(r=>r.rows[0].id)).size,1);
  assert.equal(Number((await admin.query('select count(*) as n from public.intake_tickets')).rows[0].n),17);
  pass('12 simultaneous retries create exactly one owned ticket');
  // This suite tests Counter races, not the current weekday/cutoff. Use synthetic
  // previously accepted carry-over tickets in the isolated embedded database only.
  await admin.query("update public.intake_tickets set acceptance_date=(clock_timestamp() at time zone 'Asia/Manila')::date-1");
  const contested=tickets[0];
  const call=(actor)=>asUser(actor,true,c=>c.query("select * from public.staff_ticket_action($1,$2,'CALL',null)",[contested.id,contested.row_version]));
  const calls=await Promise.allSettled([call(staff),call(secondStaff)]);
  assert.equal(calls.filter(r=>r.status==='fulfilled').length,1);assert.equal(calls.find(r=>r.status==='rejected').reason.code,'40001');
  pass('Concurrent staff calls on the same version: one success, one explicit conflict');
  const otherCall=await Promise.allSettled([asUser(staff,true,c=>c.query("select * from public.staff_ticket_action($1,$2,'CALL',null)",[tickets[1].id,tickets[1].row_version]))]);
  assert.equal(otherCall[0].status,'rejected');
  assert.equal(Number((await admin.query("select count(*) as n from public.intake_tickets where status='CALLED'")).rows[0].n),1);
  pass('Single Counter cannot hold two CALLED tickets');
  const ownerRows=await asUser(owners[0],false,c=>c.query('select id from public.intake_tickets'));
  assert.deepEqual(ownerRows.rows.map(r=>r.id),[contested.id]);
  const foreign=await asUser(owners[0],false,c=>c.query('select id from public.intake_tickets where id=$1',[tickets[1].id]));assert.equal(foreign.rowCount,0);
  const foreignEstimate=await Promise.allSettled([asUser(owners[0],false,c=>c.query('select public.get_my_queue_estimate($1)',[tickets[1].id]))]);assert.equal(foreignEstimate[0].status,'rejected');
  pass('Actual PostgreSQL roles isolate client rows and deny foreign-ticket aggregate lookup');
  for(const sql of ["update public.intake_tickets set status='RECEIVED'","insert into public.staff_members(user_id,role) values(auth.uid(),'ADMIN')","select public.get_daily_digest_metrics()"]){
    const attempt=await Promise.allSettled([asUser(owners[0],false,c=>c.query(sql))]);assert.equal(attempt[0].status,'rejected');
  }
  pass('Clients cannot directly mutate tickets, enroll staff, or read staff digest');
  await asUser(staff,true,c=>c.query('select public.close_queue_session($1)',[session]));
  const nextOpening=randomUUID();
  const openings=await Promise.all(Array.from({length:8},()=>asUser(staff,true,c=>c.query('select public.open_queue_session($1) as id',[nextOpening]))));
  assert.equal(new Set(openings.map(r=>r.rows[0].id)).size,1);
  assert.equal((await admin.query('select status from public.intake_tickets where id=$1',[contested.id])).rows[0].status,'WAITING');
  assert.equal(Number((await admin.query("select count(*) as n from public.ticket_events where event_type='REOPEN_RESET'")).rows[0].n),1);
  pass('8 concurrent reopen retries create one operating session and one reset audit event');
  const differentCalls=await Promise.allSettled([asUser(staff,true,c=>c.query("select * from public.staff_ticket_action($1,$2,'CALL',null)",[tickets[1].id,tickets[1].row_version])),asUser(secondStaff,true,c=>c.query("select * from public.staff_ticket_action($1,$2,'CALL',null)",[tickets[2].id,tickets[2].row_version]))]);
  assert.equal(differentCalls.filter(r=>r.status==='fulfilled').length,1);
  pass('Two staff racing different tickets still occupy the Counter only once');
  const unauthenticated=await pool.connect();
  try{await unauthenticated.query('begin;set local role anon');await assert.rejects(unauthenticated.query('select * from public.intake_tickets'),error=>error.code==='42501');}finally{await unauthenticated.query('rollback');unauthenticated.release();}
  pass('Unauthenticated SQL role cannot enumerate ticket records');
  const digest=await Promise.allSettled(Array.from({length:4},()=>asUser(staff,true,c=>c.query('select public.get_daily_digest_metrics()'))));
  assert.equal(digest.filter(r=>r.status==='fulfilled').length,1);
  pass('Distributed digest cooldown permits only one of 4 concurrent requests');
  const dates=await admin.query("select queue_private.next_ticket_sequence('2001-01-01','P') as a,queue_private.next_ticket_sequence('2001-01-02','P') as b");assert.deepEqual(dates.rows,[{a:'1',b:'1'}]);
  pass('Numbering allocator separates service dates');
  await admin.end();admin=null;
  console.log(`Verified ${checks} real-PostgreSQL scenarios. NOT hosted Auth/PostgREST/Realtime verification.`);
}finally{if(pool)await pool.end();if(admin)await admin.end();await postgres.stop();}
