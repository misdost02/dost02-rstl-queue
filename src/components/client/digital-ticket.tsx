'use client';
import { sampleCategories } from '@/lib/config';
import { preparationReminders } from '@/lib/intake/preparation';
import type { AnalysisService, ClientTicket } from '@/lib/intake/types';
export function DigitalTicket({ ticket, services, demo, refresh, newVisit }: { ticket: ClientTicket; services: AnalysisService[]; demo: boolean; refresh?: () => Promise<void>; newVisit: () => void }) {
  const called=ticket.status==='CALLED';
  const terminal=ticket.status==='RECEIVED'||ticket.status==='NO_SHOW';
  const label=sampleCategories.find(c=>c.code===ticket.sample_category)?.label;
  const reminders=preparationReminders(ticket.sample_category,services.map(s=>s.family));
  return <section className={`mt-7 rounded-3xl border p-6 sm:p-8 ${called?'border-emerald-600 bg-emerald-600 text-white':'border-slate-200 bg-white'}`} aria-labelledby="ticket-heading">
    <p className="text-xs font-bold uppercase tracking-widest">{demo?'Demonstration ticket':'Your private intake ticket'}</p>
    <h2 id="ticket-heading" className="mt-4 text-6xl font-bold tracking-tight">#{ticket.ticket_number}</h2>
    <p className={`mt-3 text-sm ${called?'text-emerald-50':'text-slate-500'}`}>Original queue date: {ticket.queue_date} · {ticket.status.replace('_',' ')}</p>
    <div role="status" aria-live="polite" className="mt-7">
      {called?<h3 className="text-3xl font-bold">PROCEED TO INTAKE: Counter</h3>:<h3 className="text-xl font-bold">{ticket.status==='WAITING'?'You’re on the intake list':ticket.status==='HOLD'?'Your ticket is on hold':ticket.status==='RECEIVED'?'Your samples have been received':'Please speak with reception staff'}</h3>}
      {ticket.status==='HOLD'&&<p className="mt-2 text-sm">Staff will advise you about the next steps. Returning from hold places your ticket at the end of the queue under the priority rules.</p>}
      {ticket.status==='NO_SHOW'&&<p className="mt-2 text-sm">You were marked no-show. Staff can return your ticket to the queue; please ask before starting a new visit.</p>}
      {ticket.status==='WAITING'&&<p className="mt-2 text-sm">Keep this ticket open and listen for your number. Queue position and wait estimates are not available yet.</p>}
    </div>
    <div className={`mt-6 border-t pt-5 text-sm ${called?'border-emerald-400':'border-slate-100'}`}><p className="font-bold">{label} · {ticket.sample_count} sample{ticket.sample_count===1?'':'s'}</p>{services.length>0&&<ul className="mt-3 list-disc space-y-1 pl-5">{services.map(s=><li key={s.id}>{s.name}</li>)}</ul>}{ticket.urgency_declared&&<p className="mt-3">{ticket.is_rush?'Staff-approved priority':'Urgency declared — subject to staff review'}</p>}</div>
    {!called&&!terminal&&<div className="mt-6"><h3 className="font-bold">Preparation reminders</h3><ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed">{reminders.map(r=><li key={r}>{r}</li>)}</ul></div>}
    <p className={`mt-6 text-xs leading-relaxed ${called?'text-emerald-50':'text-slate-500'}`}>{demo?'Demo only: no live queue position, phone alerts, or background monitoring.':'Updates are manual at this stage. Refresh your ticket to check its status. Automatic sound, vibration, and Wake Lock will be added next.'}</p>
    {refresh&&<button onClick={()=>void refresh()} className="mt-5 min-h-12 rounded-xl border border-current px-5 py-3 font-semibold">Refresh my ticket</button>}
    {terminal&&<button onClick={newVisit} className="mt-5 block min-h-12 rounded-xl border border-current px-5 py-3 font-semibold">{demo?'Start another demo':'Clear this ticket from this browser'}</button>}
  </section>;
}
