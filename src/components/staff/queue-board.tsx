'use client';
import { useActionState, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BellRing, Check, Clock, PauseCircle, UserX, X } from 'lucide-react';
import { performTicketAction } from '@/app/staff/actions';
import { sampleCategories } from '@/lib/config';
import { dateBadge } from '@/lib/staff/date-views';
import { TicketActions } from './ticket-actions';
import { WaitTimer } from './wait-timer';

export type Ticket = { acceptance_date:string; id:string; ticket_number:string; queue_date:string; client_name:string; company_name:string|null; sample_category:string; sample_count:number; status:string; is_rush:boolean; urgency_declared:boolean; row_version:number; created_at:string; called_at:string|null; ticket_analysis_requests: { analysis_services:{name:string;family:string;method:string|null}|null }[] };
export type BoardSection = { status:'CALLED'|'WAITING'|'HOLD'|'NO_SHOW'|'RECEIVED'; label:string; page:number; count:number; failed:boolean; tickets:Ticket[]; previous:string|null; next:string|null };

function samplesLabel(t: Ticket) {
  const category = sampleCategories.find((c) => c.code === t.sample_category)?.label ?? t.sample_category;
  return `${category} · ${t.sample_count} sample${t.sample_count === 1 ? '' : 's'}`;
}
function shortWait(from: string, now: number | null) {
  if (now === null) return '…';
  const minutes = Math.max(0, Math.floor((now - new Date(from).getTime()) / 60000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours}h ${minutes % 60}m` : `${Math.floor(hours / 24)}d ${hours % 24}h`;
}

function Flags({ ticket, today }: { ticket: Ticket; today: string }) {
  const badge = ticket.acceptance_date ? dateBadge(ticket.acceptance_date, today, ticket.status) : null;
  const flags = [ticket.is_rush ? 'Priority' : ticket.urgency_declared ? 'Urgent? Needs review' : null, badge].filter(Boolean);
  if (!flags.length) return null;
  return <span className="flex flex-wrap gap-1.5">{flags.map((f) => <span key={f} className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">{f}</span>)}</span>;
}

function Analyses({ ticket }: { ticket: Ticket }) {
  return (
    <div>
      <h4 className="text-xs font-bold text-slate-500">Requested analyses</h4>
      {ticket.ticket_analysis_requests.length ? (
        <ul className="mt-2 grid gap-2 text-sm">{ticket.ticket_analysis_requests.map((r, i) => (
          <li key={i} className="flex gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-teal-600" aria-hidden="true" /><span>{r.analysis_services ? <><strong>{r.analysis_services.name}</strong><span className="block text-xs text-slate-500">{r.analysis_services.family.replaceAll('_', ' ')}{r.analysis_services.method ? ` · ${r.analysis_services.method}` : ''}</span></> : 'Analysis details unavailable'}</span></li>
        ))}</ul>
      ) : <p className="mt-2 text-sm text-amber-900">No analysis selections recorded. Confirm with client.</p>}
    </div>
  );
}

function Actions({ ticket, today }: { ticket: Ticket; today: string }) {
  return <TicketActions id={ticket.id} version={ticket.row_version} status={ticket.status} priority={ticket.is_rush} callBlockedReason={ticket.acceptance_date > today ? `Eligible from ${ticket.acceptance_date} (Asia/Manila).` : undefined} />;
}

/** Fine engraved rings, like the pattern printed on real tickets. */
const engraving = Array.from({ length: 18 }, (_, i) => i * 10);
function Engraving() {
  return <svg viewBox="-130 -130 260 260" className="big-engraving" aria-hidden="true">{engraving.map((a) => <ellipse key={a} rx="122" ry="46" transform={`rotate(${a})`} fill="none" stroke="currentColor" strokeWidth=".7" />)}</svg>;
}

/** The person being served, drawn as a large ticket: number on the stub, work on the body. */
function ServingTicket({ ticket, today }: { ticket: Ticket; today: string }) {
  return (
    <article className="big-ticket">
      <div className="big-stub"><Engraving />
        <p className="flex items-center gap-2 text-sm font-bold text-sky-200"><BellRing size={16} aria-hidden="true" />Now serving</p>
        <h3 className="my-3 text-[clamp(3.25rem,7vw,5.75rem)] font-black leading-none tracking-tight">{ticket.ticket_number}</h3>
        <p className="break-words text-xl font-extrabold">{ticket.client_name}</p>
        {ticket.company_name && <p className="mt-0.5 break-words text-sm text-white/75">{ticket.company_name}</p>}
        <p className="mt-3 text-sm font-semibold text-white/90">{samplesLabel(ticket)}</p>
        <div className="big-wait"><WaitTimer createdAt={ticket.created_at} calledAt={ticket.called_at} /></div>
      </div>
      <div className="big-body">
        <Flags ticket={ticket} today={today} />
        <Analyses ticket={ticket} />
        <Actions ticket={ticket} today={today} />
      </div>
    </article>
  );
}

function CallNext({ ticket }: { ticket: Ticket }) {
  const [state, action, pending] = useActionState(performTicketAction, {});
  return (
    <form action={action}>
      <input type="hidden" name="ticket_id" value={ticket.id} /><input type="hidden" name="row_version" value={ticket.row_version} />
      <button name="action" value="CALL" disabled={pending} className="group flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl bg-teal-700 px-6 text-lg font-extrabold text-white shadow-xl shadow-teal-900/25 transition-colors hover:bg-teal-800 disabled:opacity-60">
        <BellRing size={22} aria-hidden="true" />{pending ? 'Calling…' : `Call ${ticket.ticket_number}`}
      </button>
      {state.error && <p role="alert" className="mt-3 text-sm text-red-800">{state.error}</p>}
      {state.success && <p role="status" className="mt-3 text-sm text-teal-800">{state.success}</p>}
    </form>
  );
}

function FreeCounter({ next, waiting, today }: { next?: Ticket; waiting: number; today: string }) {
  return (
    <div className="big-ticket">
      <div className="big-stub"><Engraving />
        <p className="flex items-center gap-2 text-sm font-bold text-sky-200"><span className="size-2.5 rounded-full bg-emerald-300" aria-hidden="true" />Open</p>
        <p className="mt-3 text-4xl font-black leading-tight tracking-tight sm:text-5xl">The Counter is free</p>
        <p className="mt-3 max-w-xs text-sm text-white/75">{next ? 'Call the next client when you are ready.' : waiting ? 'Pick a ticket from the line below.' : 'New tickets will appear here on their own.'}</p>
      </div>
      <div className="big-body justify-center">
        {next ? <>
          <div><p className="text-sm font-bold text-slate-500">Next in line</p><p className="mt-1 text-5xl font-black tracking-tight text-teal-800">{next.ticket_number}</p><p className="mt-2 break-words text-lg font-bold">{next.client_name}</p><p className="text-sm text-slate-600">{samplesLabel(next)}</p></div>
          <Flags ticket={next} today={today} />
          <CallNext key={next.id} ticket={next} />
        </> : <p className="text-lg font-bold text-slate-600">{waiting ? 'No ticket is ready to call from this view.' : 'No one is in line.'}</p>}
      </div>
    </div>
  );
}

function Pages({ section }: { section: BoardSection }) {
  if (!section.previous && !section.next) return null;
  return <nav aria-label={`${section.label} pages`} className="mt-4 flex items-center gap-5 text-sm font-bold text-teal-800">{section.previous && <Link href={section.previous}>← Previous</Link>}<span className="font-semibold text-slate-500">Page {section.page} · 25 per page</span>{section.next && <Link href={section.next}>Next →</Link>}</nav>;
}
const Failed = () => <p role="alert" className="rounded-2xl bg-red-50 p-5 text-sm text-red-900">This section could not be loaded. Refresh before acting; no stale records are displayed.</p>;

export function QueueBoard({ sections, today, canCallNext }: { sections: BoardSection[]; today: string; canCallNext: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 20000);
    return () => { clearTimeout(first); clearInterval(timer); };
  }, []);
  function open(id: string) { setOpenId(id); drawer.current?.showModal(); }

  const called = sections.find((s) => s.status === 'CALLED');
  const line = sections.find((s) => s.status === 'WAITING' || s.status === 'RECEIVED');
  const parked = sections.filter((s) => s.status === 'HOLD' || s.status === 'NO_SHOW');
  const history = line?.status === 'RECEIVED';
  const next = canCallNext && line && !history && line.page === 1 ? line.tickets.find((t) => !(t.acceptance_date > today)) : undefined;
  const oldest = line && !history && line.tickets.length && line.count === line.tickets.length ? line.tickets.reduce((a, t) => (t.created_at < a ? t.created_at : a), line.tickets[0].created_at) : null;
  const selected = openId ? sections.flatMap((s) => s.tickets).find((t) => t.id === openId) : undefined;

  return (
    <>
      {called && (
        <section id="CALLED" aria-labelledby="heading-CALLED" className="scroll-mt-6">
          <h2 id="heading-CALLED" className="sr-only">At the Counter ({called.failed ? 'unavailable' : called.count})</h2>
          {called.failed ? <Failed /> : called.tickets.length
            ? <div className="grid gap-4">{called.tickets.map((t) => <ServingTicket key={t.id} ticket={t} today={today} />)}</div>
            : <FreeCounter next={next} waiting={line?.count ?? 0} today={today} />}
          <Pages section={called} />
        </section>
      )}

      <div className={`mt-8 grid items-start gap-6 ${parked.length ? 'xl:grid-cols-[minmax(0,1fr)_20rem]' : ''}`}>
        {line && (
          <section id={line.status} aria-labelledby="heading-line" className="scroll-mt-6">
            <div className="mb-4 flex items-baseline gap-3"><h2 id="heading-line" className="text-2xl font-extrabold tracking-tight">{history ? 'Received history' : 'The line'}</h2><p className="text-sm font-semibold text-slate-500">{line.failed ? 'Unavailable' : `${line.count} ${history ? 'received' : 'waiting'}${oldest && now !== null ? ` · longest wait ${shortWait(oldest, now)}` : ''}`}</p></div>
            {line.failed ? <Failed /> : line.tickets.length ? (
              <ol className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,13.5rem),1fr))] gap-4">
                {line.tickets.map((t, i) => {
                  const position = (line.page - 1) * 25 + i + 1;
                  return (
                    <li key={t.id}>
                      <button type="button" onClick={() => open(t.id)} aria-haspopup="dialog" className={`stub ${t.id === next?.id ? 'stub-next' : ''}`}>
                        <span className="flex w-full items-center justify-between gap-2 text-xs font-bold text-slate-500"><span>{history ? 'Received' : t.id === next?.id ? 'Next' : `No. ${position} in line`}</span>{!history && <span className="flex items-center gap-1 tabular-nums"><Clock size={13} aria-hidden="true" />{shortWait(t.created_at, now)}</span>}</span>
                        <span className="mt-2 block text-3xl font-black tracking-tight text-teal-800">{t.ticket_number}</span>
                        <span className="stub-tear" aria-hidden="true" />
                        <span className="block w-full truncate text-sm font-bold">{t.client_name}</span>
                        <span className="mb-2 block w-full truncate text-xs text-slate-500">{samplesLabel(t)}</span>
                        <Flags ticket={t} today={today} />
                      </button>
                    </li>
                  );
                })}
              </ol>
            ) : <p className="dash-panel-box p-8 text-center text-sm font-semibold text-slate-600">{history ? 'No tickets were received for this date.' : 'No one is waiting. New tickets will show up here.'}</p>}
            <Pages section={line} />
          </section>
        )}

        {parked.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
            {parked.map((s) => {
              const hold = s.status === 'HOLD';
              return (
                <section key={s.status} id={s.status} aria-labelledby={`heading-${s.status}`} className="dash-panel-box scroll-mt-6 p-4">
                  <div className="flex items-center gap-3">
                    <span className={`grid size-10 place-items-center rounded-xl ${hold ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700'}`}>{hold ? <PauseCircle size={20} aria-hidden="true" /> : <UserX size={20} aria-hidden="true" />}</span>
                    <div className="flex-1"><h2 id={`heading-${s.status}`} className="font-extrabold leading-tight">{s.label}</h2><p className="text-xs text-slate-500">{hold ? 'Paused by staff' : 'Called but did not come'}</p></div>
                    <span className="text-2xl font-black tabular-nums text-slate-900">{s.failed ? '—' : s.count}</span>
                  </div>
                  {s.failed ? <div className="mt-3"><Failed /></div> : s.tickets.length > 0 && <ul className="mt-3 grid gap-2">{s.tickets.map((t) => (
                    <li key={t.id}><button type="button" onClick={() => open(t.id)} aria-haspopup="dialog" className="parked-row"><span className="font-black text-teal-800">{t.ticket_number}</span><span className="min-w-0 flex-1 truncate text-sm">{t.client_name}</span><ArrowRight size={16} className="text-slate-500" aria-hidden="true" /></button></li>
                  ))}</ul>}
                  <Pages section={s} />
                </section>
              );
            })}
          </div>
        )}
      </div>

      <dialog ref={drawer} className="ticket-drawer" aria-labelledby="drawer-heading" onClose={() => setOpenId(null)} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div className="flex min-h-full flex-col gap-5 p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 id="drawer-heading" className="text-5xl font-black tracking-tight text-teal-800">{selected?.ticket_number ?? 'Ticket'}</h2>
            <button type="button" onClick={() => drawer.current?.close()} aria-label="Close ticket details" className="grid size-11 shrink-0 place-items-center rounded-full bg-slate-100 hover:bg-slate-200"><X size={20} aria-hidden="true" /></button>
          </div>
          {!selected ? <p className="text-sm text-slate-600">This ticket is no longer in this view. Close this panel to go back to the queue.</p>
            : selected.status === 'CALLED' ? <p role="status" className="rounded-2xl bg-teal-50 p-5 font-bold text-teal-800">{selected.client_name} is now at the Counter. Close this panel to continue.</p>
            : <>
              <div><p className="break-words text-xl font-extrabold">{selected.client_name}</p>{selected.company_name && <p className="break-words text-sm text-slate-600">{selected.company_name}</p>}<p className="mt-2 text-sm font-semibold">{samplesLabel(selected)}</p></div>
              <Flags ticket={selected} today={today} />
              <div className="rounded-2xl bg-slate-50 px-4 pb-3 pt-1.5"><WaitTimer createdAt={selected.created_at} calledAt={selected.called_at} /><p className="mt-1 text-xs text-slate-600">{selected.acceptance_date && <>Acceptance: {selected.acceptance_date} · </>}Original queue date: {selected.queue_date}</p></div>
              <Analyses ticket={selected} />
              {selected.status !== 'RECEIVED' && <Actions key={selected.id} ticket={selected} today={today} />}
            </>}
        </div>
      </dialog>
    </>
  );
}
