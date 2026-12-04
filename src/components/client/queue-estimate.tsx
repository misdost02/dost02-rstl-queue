'use client';
import { useEffect,useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { demoEstimate,estimateMatchesTicket,ordinal,type QueueEstimate } from '@/lib/intake/estimate';
import type { ClientTicket } from '@/lib/intake/types';
export function QueueEstimatePanel({ticket,demo}:{ticket:ClientTicket;demo:boolean}){
  const [result,setResult]=useState<{estimate:QueueEstimate|null;failed:boolean}>({estimate:null,failed:false});
  useEffect(()=>{
    if(demo)return;
    const client=createClient();let disposed=false,loading=false;
    async function sync(){
      if(disposed||loading||document.visibilityState!=='visible')return;
      loading=true;
      try{
        const {data:{user},error:authError}=await client.auth.getUser();
        if(authError||!user||user.is_anonymous!==true)throw new Error('Identity unavailable');
        const {data,error}=await client.rpc('get_my_queue_estimate',{p_ticket_id:ticket.id}).single();
        if(error||!data)throw new Error('Estimate unavailable');
        if(!disposed)setResult({estimate:data as QueueEstimate,failed:false});
      }catch{if(!disposed)setResult({estimate:null,failed:true});}finally{loading=false;}
    }
    // Other clients' changes cannot be subscribed to safely. Refresh only the
    // aggregate RPC every 30s, on visibility return, and after own ticket updates.
    const first=setTimeout(()=>void sync(),0);const timer=setInterval(()=>void sync(),30000);
    const visible=()=>{if(document.visibilityState==='visible')void sync();};
    document.addEventListener('visibilitychange',visible);window.addEventListener('online',visible);window.addEventListener('focus',visible);
    return()=>{disposed=true;clearTimeout(first);clearInterval(timer);document.removeEventListener('visibilitychange',visible);window.removeEventListener('online',visible);window.removeEventListener('focus',visible);};
  },[demo,ticket.id,ticket.row_version,ticket.status]);
  useEffect(()=>{
    if(demo||!result.estimate)return;
    const timer=setTimeout(()=>setResult({estimate:null,failed:true}),90000);
    return()=>clearTimeout(timer);
  },[demo,result.estimate]);
  const estimate=demo?demoEstimate(ticket):result.estimate;
  const matching=estimate&&estimateMatchesTicket(estimate,ticket)?estimate:null;
  const data=matching;
  return <div className="mt-5 rounded-xl border border-current/20 p-4" aria-label="Queue position and estimated wait">
    {demo&&<p className="mb-2 text-xs font-bold">ILLUSTRATIVE ESTIMATE · NOT A REAL QUEUE</p>}
    {!data?<p className="text-sm">{result.failed?'Position and estimate unavailable. Please ask staff; your ticket remains valid.':'Checking your private queue position…'}</p>:<>
      {ticket.status==='WAITING'?<><p className="text-lg font-bold">{data.queue_position===1?'You are next in the waiting queue':`You are ${ordinal(data.queue_position!)} in the waiting queue`}</p><p className="mt-2 text-sm">{data.tickets_ahead} waiting client{data.tickets_ahead===1?'':'s'} ahead.</p>{data.session_open?<p className="mt-2 text-lg font-bold">{data.estimated_wait_minutes===0?'Counter may be ready soon':`Estimated wait: about ${data.estimated_wait_minutes} minutes`}</p>:<p className="mt-2 text-sm font-semibold">Operating session closed. Your queue position is retained; a wait time is unavailable until reopening.</p>}</>:ticket.status==='CALLED'?<p className="font-bold">{data.session_open?'Your turn — proceed to Counter.':'Operating session closed. Confirm the next step with staff; this call may be from the previous session.'}</p>:<p className="text-sm">{ticket.status==='HOLD'?'No active waiting position while held. Staff must return your ticket to the queue.':ticket.status==='NO_SHOW'?'No active waiting position. Ask staff about returning to the queue.':'Intake completed — no remaining queue wait.'}</p>}
      <p className="mt-3 text-xs leading-relaxed">Estimate only—not an appointment. Uses 4 minutes per client plus 1 minute per extra sample, including estimated work at the single Counter. Staff-approved urgency and requeues can change your position. Closed hours are not included in a predicted arrival time.</p>
      <p className="mt-2 text-xs">Updated {new Date(data.calculated_at).toLocaleTimeString('en-PH',{timeZone:'Asia/Manila'})} · refreshes about every 30 seconds while visible.</p>
    </>}
  </div>;
}
