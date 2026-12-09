// Operator-run only. Never opens intake, seeds tickets, or uses a service-role key.
import assert from 'node:assert/strict';
import { mkdir,writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { chromium as playwright,devices } from '@playwright/test';
import chromium,{inflate,setupLambdaEnvironment} from '@sparticuz/chromium';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const origin='https://dost02-rstl-queue.vercel.app';
const expectedSupabase='https://ezisgvhbwabszmutwwek.supabase.co';
const report={target:origin,startedAt:new Date().toISOString(),checks:[],anonymousUserIds:[],limitations:[
  'Empty-row reads do not prove two-ticket isolation.',
  'WebSocket subscription readiness does not prove authorized or denied event delivery.',
  'No check-in, ticket transitions, device alerts, or database intake opening is attempted.',
]};
let browser;const clients=[];
const output=`.verification/hosted-${randomUUID()}.json`;
await mkdir('.verification',{recursive:true});
const save=()=>writeFile(output,JSON.stringify(report,null,2)+'\n',{mode:0o600});
const pass=name=>{report.checks.push({name,status:'PASS'});console.log(`PASS ${name}`);};
async function probe(name,fn){try{await fn();pass(name);}catch{report.checks.push({name,status:'FAIL'});throw new Error(name);}}
async function main(){
  if(process.env.HOSTED_VERIFY_APPROVED!=='yes')throw new Error('approval required');
  const email=process.env.HOSTED_STAFF_EMAIL,password=process.env.HOSTED_STAFF_PASSWORD;
  assert.equal(Boolean(email),Boolean(password),'Supply both staff credentials or neither');
  if(process.env.HOSTED_VERIFY_ANONYMOUS==='yes'){
    assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,expectedSupabase);
    assert(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_'),'Use the publishable key, never a secret/service-role key');
  }
  let launch={};
  if(process.platform==='linux'){
    await inflate(fileURLToPath(new URL('../node_modules/@sparticuz/chromium/bin/al2023.tar.br',import.meta.url)));
    setupLambdaEnvironment(join(tmpdir(),'al2023','lib'));
    const args=chromium.args.filter(arg=>!['--disable-web-security','--allow-running-insecure-content','--disable-site-isolation-trials'].includes(arg)&&!arg.includes('IsolateOrigins'));
    launch={executablePath:await chromium.executablePath(),args};
  }
  browser=await playwright.launch({headless:true,...launch});
  const context=await browser.newContext({...devices['Pixel 7']});
  const page=await context.newPage();page.setDefaultTimeout(20000);
  await probe('Public intake stays closed',async()=>{
    const response=await page.goto(origin);assert.equal(response.status(),200);
    await page.getByText('Online check-in is not open yet',{exact:true}).waitFor();
  });
  await probe('Signed-out staff page redirects to login',async()=>{
    await page.goto(`${origin}/staff`);await page.waitForURL(`${origin}/staff/login`);
    await page.getByLabel('Staff email',{exact:true}).waitFor();
  });
  await probe('Digest endpoint rejects foreign Origin',async()=>{
    const response=await context.request.post(`${origin}/api/daily-digest`,{headers:{Origin:'https://example.invalid'},data:{}});
    assert.equal(response.status(),403);assert.match(response.headers()['cache-control']??'',/no-store/);
  });
  await probe('Same-origin signed-out digest requires authentication',async()=>{
    const response=await context.request.post(`${origin}/api/daily-digest`,{headers:{Origin:origin},data:{}});
    assert.equal(response.status(),401);
  });
  if(email&&password){
    await probe('Real staff sign-in opens reception workspace',async()=>{
      await page.getByLabel('Staff email',{exact:true}).fill(email);
      await page.getByLabel('Password',{exact:true}).fill(password);
      await page.getByRole('button',{name:'Sign in to reception',exact:true}).click();
      await page.waitForURL(`${origin}/staff`);
      await page.getByRole('heading',{name:'Reception workspace',exact:true}).waitFor();
      assert.equal(await page.getByRole('alert').count(),0);
    });
    await probe('Staff sign-out blocks workspace access',async()=>{
      await page.getByRole('button',{name:'Sign out',exact:true}).click();
      await page.waitForURL(`${origin}/staff/login`);await page.goto(`${origin}/staff`);
      await page.waitForURL(`${origin}/staff/login`);
    });
  }else report.checks.push({name:'Real staff sign-in/sign-out',status:'SKIPPED'});
  // Two persistent Auth users are created ONLY with the explicit opt-in below.
  // Their IDs are saved immediately for operator cleanup in the Supabase dashboard.
  if(process.env.HOSTED_VERIFY_ANONYMOUS==='yes'){
    for(let i=0;i<2;i++){
      const client=createClient(expectedSupabase,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
      clients.push(client);
      await probe(`Anonymous client ${i+1}: real Auth issuance`,async()=>{
        const {data,error}=await client.auth.signInAnonymously();
        if(data?.user?.id){report.anonymousUserIds.push(data.user.id);await save();}
        assert.equal(error,null);assert.equal(data.user.is_anonymous,true);
      });
      await probe(`Anonymous client ${i+1}: no staff membership or digest access`,async()=>{
        const membership=await client.from('staff_members').select('user_id');
        assert.equal(membership.error,null);assert.deepEqual(membership.data,[]);
        const digest=await client.rpc('get_daily_digest_metrics');assert.equal(digest.error?.code,'42501');
        const estimate=await client.rpc('get_my_queue_estimate',{p_ticket_id:randomUUID()});assert.equal(estimate.error?.code,'42501');
      });
      await probe(`Anonymous client ${i+1}: Realtime subscription ready (not delivery)`,async()=>{
        const {data}=await client.auth.getSession();await client.realtime.setAuth(data.session.access_token);
        const channel=client.channel(`controlled-probe-${randomUUID()}`).on('postgres_changes',{event:'UPDATE',schema:'public',table:'intake_tickets'},()=>{});
        try{await new Promise((resolve,reject)=>{
          const timer=setTimeout(()=>reject(new Error('timeout')),15000);
          channel.subscribe(status=>{if(status==='SUBSCRIBED'){clearTimeout(timer);resolve();}else if(['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(status)){clearTimeout(timer);reject(new Error('channel unavailable'));}});
        });}finally{await client.removeChannel(channel);}
      });
    }
    assert.equal(new Set(report.anonymousUserIds).size,2);
  }else report.checks.push({name:'Anonymous Auth/WebSocket probes',status:'SKIPPED'});
}
try{await main();report.status='PASS';}catch{
  // Never print raw errors, network payloads, page contents, cookies or credentials.
  report.status='FAIL';console.error('Hosted checks did not complete. Check configuration, network access and the named failed check in the report.');process.exitCode=1;
}finally{
  for(const client of clients){try{await client.removeAllChannels();await client.auth.signOut({scope:'local'});}catch{/* Cleanup requirement remains in manifest. */}}
  if(browser)await browser.close();
  report.finishedAt=new Date().toISOString();
  report.cleanup=report.anonymousUserIds.length?'ACTION REQUIRED: delete only the listed anonymous user UUIDs in Supabase Authentication → Users. Sign-out does not delete users.':'No Auth users or queue fixtures created.';
  await save();console.log(`Report: ${output}`);console.log(report.cleanup);
}
