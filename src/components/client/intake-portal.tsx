'use client';
import { useCallback, useState } from 'react';
import Link from 'next/link';
import { laboratory } from '@/lib/config';
import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/environment';
import { clearRequestToken, ensureAnonymousClient, getRequestToken } from '@/lib/intake/session';
import { demoServices, makeDemoTicket } from '@/lib/intake/demo';
import { ticketColumns, type AnalysisService, type Category, type ClientTicket, type IntakeInput } from '@/lib/intake/types';
import { CheckInForm } from './check-in-form';
import { acceptTicketSnapshot } from '@/lib/alerts/call-state';
import { usePrivateTicket } from '@/hooks/use-private-ticket';
import { DigitalTicket } from './digital-ticket';

export function IntakePortal({ demo = false }: { demo?: boolean }) {
  const [services,setServices]=useState<AnalysisService[]>(demo?demoServices:[]);
  const [chosen,setChosen]=useState<AnalysisService[]>([]);
  const [ticket,setTicket]=useState<ClientTicket|null>(null);
  const [ready,setReady]=useState(demo);
  const [busy,setBusy]=useState(false); const [error,setError]=useState('');
  // Both UI and submit paths enforce the app gate; the database has a separate gate.
  const enabled = laboratory.checkInEnabled && isSupabaseConfigured();
  const lostIdentity=useCallback(()=>{setTicket(null);setChosen([]);setReady(false);setError('Your client session changed. Restore your ticket on its original browser or ask staff for help.');},[]);
  const liveStatus=usePrivateTicket(enabled&&!demo?ticket?.id??null:null,demo,setTicket,lostIdentity);
  async function begin() {
    if(!enabled||demo) return;
    setBusy(true);setError('');
    try {
      const client=createClient(); const user=await ensureAnonymousClient(client);
      const {data:catalog,error:catalogError}=await client.from('analysis_services').select('id,name,family,method,reference_fee_php,service_categories(category)').eq('active',true);
      if(catalogError) throw new Error('The approved analysis list is unavailable. Please ask staff for help.');
      const loaded=(catalog??[]).map(s=>({id:s.id,name:s.name,family:s.family,method:s.method,reference_fee_php:s.reference_fee_php===null?null:Number(s.reference_fee_php),categories:s.service_categories.map((c:{category:Category})=>c.category)})) as AnalysisService[];
      setServices(loaded);
      const {data:active,error:activeError}=await client.from('intake_tickets').select(ticketColumns).eq('client_user_id',user.id).in('status',['WAITING','CALLED','HOLD']).maybeSingle();
      if(activeError) throw new Error('Your current ticket could not be restored. Please retry before creating another.');
      let recovered=active as ClientTicket|null;
      if(!recovered) {
        const token=getRequestToken(window.localStorage,()=>crypto.randomUUID());
        const {data:previous,error:previousError}=await client.from('intake_tickets').select(ticketColumns).eq('creation_request_id',token).eq('client_user_id',user.id).maybeSingle();
        if(previousError) throw new Error('Your previous submission could not be checked. Please retry.');
        recovered=previous as ClientTicket|null;
      }
      if(recovered) {
        setTicket(recovered);
        const {data:requests,error:requestError}=await client.from('ticket_analysis_requests').select('service_id').eq('ticket_id',recovered.id);
        if(requestError) setError('Ticket restored, but analysis details could not be loaded. Ask staff to confirm them.');
        setChosen(loaded.filter(s=>requests?.some(r=>r.service_id===s.id)));
      }
      setReady(true);
    } catch(e) {setError(e instanceof Error?e.message:'Unable to start check-in. Please ask staff for help.');}
    finally {setBusy(false);}
  }
  async function submit(input: IntakeInput) {
    if(demo) {setChosen(services.filter(s=>input.serviceIds.includes(s.id)));setTicket(makeDemoTicket(input));return;}
    if(!enabled) throw new Error('Online check-in is not open. Please speak with staff at the Counter.');
    const client=createClient(); await ensureAnonymousClient(client);
    let token: string;
    try {token=getRequestToken(window.localStorage,()=>crypto.randomUUID());} catch {throw new Error('This browser cannot save your ticket recovery token. Allow browser storage or ask staff to check you in.');}
    const {data,error:submitError}=await client.rpc('create_intake_ticket',{
      p_request_id:token,p_client_name:input.clientName,p_company_name:input.companyName,
      p_contact_phone:input.phone,p_sample_category:input.category,p_sample_count:input.sampleCount,
      p_service_ids:input.serviceIds,p_urgency_declared:input.urgency,p_staff_assisted:false,
    }).select(ticketColumns).single();
    if(submitError||!data) throw new Error('Check-in was not confirmed. It may be closed or you may already have a ticket. Retry with this page or restore your ticket; do not clear browser storage.');
    setChosen(services.filter(s=>input.serviceIds.includes(s.id)));setTicket(data as ClientTicket);
  }
  async function refresh() {
    if(demo||!ticket||busy||!enabled) return;
    setBusy(true);setError('');
    try {const client=createClient();const user=await ensureAnonymousClient(client);
      const {data,error:readError}=await client.from('intake_tickets').select(ticketColumns).eq('id',ticket.id).eq('client_user_id',user.id).single();
      if(readError||!data) throw new Error('Ticket refresh failed. Your last confirmed state is shown; please retry or ask staff.');
      const next=data as ClientTicket;
      setTicket(current=>current&&acceptTicketSnapshot(current,next)?next:current);
    } catch(e) {setError(e instanceof Error?e.message:'Unable to refresh ticket.');} finally {setBusy(false);}
  }
  function newVisit() {
    if(!demo) {try {clearRequestToken(window.localStorage);} catch {setError('Unable to clear this ticket in browser storage. Please ask staff for help.');return;}}
    setTicket(null);setChosen([]);setError('');setReady(demo);
  }
  return <section aria-labelledby="check-in-heading" className="mt-10 max-w-2xl">
    {!demo&&enabled&&<p role="status" className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm font-semibold">Controlled synthetic testing only — do not enter real personal or sample details. Ticket creation remains blocked until the operator opens database intake.</p>}
    <h2 id="check-in-heading" className="text-2xl font-bold">{demo?'Try the check-in experience':ticket?'Your sample intake ticket':'Client check-in'}</h2>
    {!demo&&!enabled?<div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-6"><p className="text-xs font-bold uppercase tracking-widest text-amber-900">Not accepting online check-ins</p><p className="mt-3 text-sm leading-relaxed">Please speak with staff at the Counter. Live intake remains closed while laboratory configuration, privacy approval, and security verification are completed.</p><Link href="/demo" className="mt-5 inline-block min-h-11 rounded-lg bg-teal-700 px-4 py-3 text-sm font-bold text-white">Try a demo with synthetic details →</Link></div>:
      ticket?<DigitalTicket ticket={ticket} services={chosen} demo={demo} liveStatus={liveStatus} demoReset={demo?()=>setTicket({...ticket,status:'WAITING',row_version:ticket.row_version+1}):undefined} refresh={!demo?refresh:undefined} newVisit={newVisit}/>:
      ready?<CheckInForm services={services} demo={demo} submit={submit}/>:<div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6"><p className="text-sm leading-relaxed">No account or password is needed. This device will store a private session and ticket token to restore your ticket. Use only your own device. If browser storage is cleared, ask staff for help.</p><button onClick={()=>void begin()} disabled={busy} className="mt-5 min-h-12 rounded-xl bg-teal-700 px-5 py-3 font-bold text-white disabled:opacity-50">{busy?'Checking your session…':'Begin / restore my ticket'}</button></div>}
    {demo&&ticket&&<div className="mt-5 rounded-xl border border-dashed border-teal-400 p-5"><h3 className="text-sm font-bold">Demo controls — simulate staff actions</h3><div className="mt-3 flex flex-wrap gap-3">{(['WAITING','CALLED','HOLD','RECEIVED'] as const).map(status=><button key={status} onClick={()=>setTicket({...ticket,status,row_version:ticket.row_version+1,called_at:status==='CALLED'?new Date().toISOString():ticket.called_at})} className="min-h-11 rounded-lg border border-slate-300 px-3 py-2 text-sm">{status.replace('_',' ')}</button>)}</div></div>}
    {!demo&&enabled&&ready&&!ticket&&<button onClick={()=>void begin()} disabled={busy} className="mt-5 min-h-11 rounded-lg border border-teal-700 px-4 py-2 text-sm font-semibold text-teal-800">Restore an existing ticket instead</button>}
    {error&&<p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-900">{error}</p>}
    {busy&&<p role="status" className="mt-3 text-sm text-slate-600">Checking your ticket…</p>}
  </section>;
}
