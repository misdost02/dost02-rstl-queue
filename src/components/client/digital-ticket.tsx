'use client';
import { QueueEstimatePanel } from './queue-estimate';
import { useTicketAlerts } from '@/hooks/use-ticket-alerts';
import { useScreenAwake } from '@/hooks/use-screen-awake';
import type { LiveStatus } from '@/hooks/use-private-ticket';
import { sampleCategories } from '@/lib/config';
import { preparationReminders } from '@/lib/intake/preparation';
import type { AnalysisService, ClientTicket } from '@/lib/intake/types';
export function DigitalTicket({ ticket, services, demo, liveStatus, refresh, newVisit, demoReset }: { ticket: ClientTicket; services: AnalysisService[]; demo: boolean; liveStatus: LiveStatus; demoReset?: () => void; refresh?: () => Promise<void>; newVisit: () => void }) {
  const called=ticket.status==='CALLED';
  const alerts=useTicketAlerts(ticket);
  const wake=useScreenAwake(ticket.status==='WAITING'||called);
  const connectionText=demo?'Demo — no network connection':liveStatus==='live'?'Live connection · private ticket':liveStatus==='offline'?'Connection interrupted — last confirmed state':liveStatus==='fallback'?'Reconnecting · checking every 30 seconds':'Connecting to private updates';
  const terminal=ticket.status==='RECEIVED'||ticket.status==='NO_SHOW';
  const label=sampleCategories.find(c=>c.code===ticket.sample_category)?.label;
  const reminders=preparationReminders(ticket.sample_category,services.map(s=>s.family));
  return <section className={`border p-6 sm:p-8 ${called?'fixed inset-0 z-40 overflow-y-auto border-emerald-600 bg-emerald-600 text-white':'mt-7 rounded-3xl border-slate-200 bg-white'}`} aria-labelledby="ticket-heading">
    <p className="text-xs font-bold uppercase tracking-widest">{demo?'Demonstration ticket':'Your private intake ticket'}</p>
    <h2 id="ticket-heading" className="mt-4 text-6xl font-bold tracking-tight">#{ticket.ticket_number}</h2>
    <p className={`mt-3 text-sm ${called?'text-emerald-50':'text-slate-500'}`}>Original queue date: {ticket.queue_date} · {ticket.status.replace('_',' ')}</p>
    {ticket.acceptance_date&&<p className="mt-3 rounded-xl border p-3 text-sm font-semibold">Scheduled acceptance: {ticket.acceptance_date} · Philippine time. Queue position only—not an appointment or guaranteed service time. Holidays may move this date.</p>}
    <div role="status" aria-live="polite" className="mt-7">
      {called?<h3 className="text-3xl font-bold">PROCEED TO INTAKE: Counter</h3>:<h3 className="text-xl font-bold">{ticket.status==='WAITING'?'You’re on the intake list':ticket.status==='HOLD'?'Your ticket is on hold':ticket.status==='RECEIVED'?'Your samples have been received':'Please speak with reception staff'}</h3>}
      {ticket.status==='HOLD'&&<p className="mt-2 text-sm">Staff will advise you about the next steps. Returning from hold places your ticket at the end of the queue under the priority rules.</p>}
      {ticket.status==='NO_SHOW'&&<p className="mt-2 text-sm">You were marked no-show. Staff can return your ticket to the queue; please ask before starting a new visit.</p>}
      {ticket.status==='WAITING'&&<p className="mt-2 text-sm">Keep this ticket open and listen for your number. Your position can change after staff review urgent samples.</p>}
    </div>
    <QueueEstimatePanel ticket={ticket} demo={demo}/>
    <div className={`mt-6 border-t pt-5 text-sm ${called?'border-emerald-400':'border-slate-100'}`}><p className="font-bold">{label} · {ticket.sample_count} sample{ticket.sample_count===1?'':'s'}</p>{services.length>0&&<ul className="mt-3 list-disc space-y-1 pl-5">{services.map(s=><li key={s.id}>{s.name}</li>)}</ul>}{ticket.urgency_declared&&<p className="mt-3">{ticket.is_rush?'Staff-approved priority':'Urgency declared — subject to staff review'}</p>}</div>
    {!called&&!terminal&&<div className="mt-6"><h3 className="font-bold">Preparation reminders</h3><ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed">{reminders.map(r=><li key={r}>{r}</li>)}</ul></div>}
    <div className="mt-6 space-y-3 border-t border-current/20 pt-5">
      <p role="status" className="text-xs font-semibold">{connectionText}</p>
      <p className="text-xs">{wake==='awake'?'Screen kept awake for live alert':wake==='requesting'?'Requesting screen wake lock…':wake==='inactive'?'Screen wake lock released':'Screen may sleep — keep this page visible; Wake Lock is unavailable or was released.'}</p>
      {!terminal&&<div className="flex flex-wrap gap-3"><button onClick={()=>void alerts.enable()} className="min-h-12 rounded-xl border border-current px-4 py-3 text-sm font-bold">{alerts.enabled?'Re-enable / test sound':'Enable sound & vibration'}</button>{alerts.enabled&&<button onClick={alerts.silence} className="min-h-12 rounded-xl border border-current px-4 py-3 text-sm">Disable sound & vibration</button>}</div>}
      {called&&<button onClick={alerts.acknowledge} className="min-h-14 w-full rounded-xl bg-white px-5 py-4 text-lg font-bold text-emerald-900">{alerts.acknowledged?'Acknowledged — proceed to Counter':"I’m on my way"}</button>}
      {alerts.error&&<p role="alert" className="text-sm font-semibold">{alerts.error}</p>}
      <p className="text-xs leading-relaxed">Keep this page open and visible. Sound needs your tap; vibration is not supported on every phone. Locked/backgrounded phones cannot guarantee alerts. Listen for your ticket number as a fallback.</p>
      {demo&&<p className="text-xs font-semibold">Demo only: these controls can play real sound/vibration on this device. No live queue or database connection.</p>}
      {demo&&called&&demoReset&&<button onClick={demoReset} className="min-h-12 rounded-xl border border-white px-4 py-3 text-sm font-semibold">Return to demo waiting screen</button>}
    </div>
    {refresh&&<button onClick={()=>void refresh()} className="mt-5 min-h-12 rounded-xl border border-current px-5 py-3 font-semibold">Refresh my ticket</button>}
    {terminal&&<button onClick={newVisit} className="mt-5 block min-h-12 rounded-xl border border-current px-5 py-3 font-semibold">{demo?'Start another demo':'Clear this ticket from this browser'}</button>}
  </section>;
}
