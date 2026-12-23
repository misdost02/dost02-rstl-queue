'use client';
import { useEffect, useState } from 'react';
import { usePendingReceipts } from './reception-navigation';
import { reconcileOfflineReceipt } from '@/app/staff/actions';
import { readOfflineCache, offlineLifetime, type OfflineCache, type OfflineTicket } from '@/lib/staff/offline';
const key='rstl-staff-offline-v1';
export function OfflineReconciliation({owner,tickets}:{owner:string;tickets:OfflineTicket[]|null}) {
 const reportPending=usePendingReceipts();
 const [cache,setCache]=useState<OfflineCache|null>(null),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{reportPending(cache?.entries.filter(t=>t.receivedAt).length??0);},[cache,reportPending]);
 useEffect(()=>{
  const initial=setTimeout(()=>{try {const raw=localStorage.getItem(key),saved=readOfflineCache(raw,owner);if(raw&&!saved)localStorage.removeItem(key);setCache(saved);}catch{setMessage('Device storage unavailable; use paper records.');}},0);
  const timer=setInterval(()=>{try{const raw=localStorage.getItem(key);if(raw&&!readOfflineCache(raw,owner)){localStorage.removeItem(key);setCache(null);setMessage('Offline cache expired. Use manual records.');}}catch{/* Storage failure is reported on next write. */}},60000);
  return ()=>{clearTimeout(initial);clearInterval(timer);};
 },[owner]);
 function save(next:OfflineCache|null){try{if(next)localStorage.setItem(key,JSON.stringify(next));else localStorage.removeItem(key);setCache(next);return true;}catch{setMessage('Could not save locally. Use paper records; this action was not recorded.');return false;}}
 function record(id:string,received:boolean){if(!cache)return;if(new Date().getTime()-cache.savedAt>offlineLifetime){setMessage('Cache expired; reconcile manually.');return;}const now=new Date().toISOString();save({...cache,entries:cache.entries.map(t=>t.id!==id?t:received?{...t,receivedAt:now}:{...t,calledAt:now})});}
 async function sync(){if(!cache||busy)return;if(!navigator.onLine){setMessage('No network. Keep this page open; records remain pending.');return;}setBusy(true);try{for(const t of cache.entries.filter(t=>t.receivedAt)){
  const result=await reconcileOfflineReceipt({operationId:t.operationId,ticketId:t.id,version:t.row_version,receivedAt:t.receivedAt!});
  if(result.error){setMessage(`${t.ticket_number}: ${result.error}`);return;}
  // Persist after each confirmation. Retrying the same operation is idempotent.
  const raw=readOfflineCache(localStorage.getItem(key),owner);if(!raw||!save({...raw,entries:raw.entries.filter(e=>e.operationId!==t.operationId)}))return;
 }setMessage('Confirmed receipts synced. Call-only entries remain manual notes.');}catch{setMessage('Sync not confirmed. Retain records and retry; do not create duplicates.');}finally{setBusy(false);}}
 const quiet='mt-auto min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-teal-800 hover:bg-teal-50 disabled:opacity-50';
 return <section><h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Offline Syncing</h2><p className="mt-1 text-sm text-slate-600">Keep receiving samples when the internet is down. For existing tickets only.</p>
 <ol className="mt-5 grid gap-5 lg:grid-cols-3">
 <li className="dash-panel-box flex flex-col gap-3 p-5"><h3 className="text-lg font-extrabold">1. Before an outage</h3><p className="text-sm leading-relaxed text-slate-600">Use one designated staff device. Explicitly save up to 500 active tickets (numbers, dates and versions only; no names or contacts). Cache expires after 24 hours and is cleared on sign-out.</p><button disabled={busy||!tickets||!!cache?.entries.some(t=>t.calledAt)} onClick={()=>save({owner,savedAt:Date.now(),entries:(tickets??[]).map(t=>({...t,operationId:crypto.randomUUID()}))})} className="mt-auto min-h-12 w-full rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-50">Save current active queue on this device</button></li>
 <li className="dash-panel-box flex flex-col gap-3 p-5"><h3 className="text-lg font-extrabold">2. While offline</h3><p className="text-sm leading-relaxed text-slate-600">Manually call the number, then record actual sample receipt in the list below. Keep this page open during an outage; offline reload is not supported. Storage can be lost—keep paper backup. Clients get no live alerts while offline. No new tickets, urgency, holidays or session operations offline.</p></li>
 <li className="dash-panel-box flex flex-col gap-3 p-5"><h3 className="text-lg font-extrabold">3. Back online</h3><p className="text-sm leading-relaxed text-slate-600">Call-only notes do not change server status. Review before syncing; newer server changes require manual review.</p><button disabled={busy||!cache?.entries.some(t=>t.receivedAt)} onClick={()=>{if(confirm('Confirm these samples were actually received and sync pending receipts?'))void sync();}} className={quiet}>{busy?'Syncing…':'Review confirmed receipts and sync'}</button></li>
 </ol>
 {message&&<p role="status" className="dash-panel-box mt-5 p-4 text-sm font-bold">{message}</p>}
 {cache&&<div className="dash-panel-box mt-5 p-5"><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><p className="text-sm font-bold">Saved {new Date(cache.savedAt).toLocaleString()} · {cache.entries.filter(t=>t.receivedAt).length} receipts pending</p><button disabled={busy} onClick={()=>{if(confirm('Delete all local offline records, including unsynced receipts?'))save(null);}} className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-red-800 hover:bg-red-50 disabled:opacity-50">Clear local cache</button></div><ul>{cache.entries.map(t=><li key={t.id} className="flex flex-wrap items-center gap-3 border-t border-slate-200 py-3 text-sm"><strong className="text-lg font-black text-teal-800">{t.ticket_number}</strong><span className="min-w-0 flex-1">{t.queue_date} · {t.receivedAt?'Receipt pending sync':t.calledAt?'Called manually — not synced':'Cached'}</span><button disabled={busy||!!t.calledAt} onClick={()=>record(t.id,false)} className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 font-bold text-teal-800 hover:bg-teal-50 disabled:opacity-50">Record manual call</button><button disabled={busy||!t.calledAt||!!t.receivedAt} onClick={()=>record(t.id,true)} className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 font-bold text-teal-800 hover:bg-teal-50 disabled:opacity-50">Confirm samples received</button></li>)}</ul></div>}
 </section>;
}
