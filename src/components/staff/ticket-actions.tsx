'use client';
import { useActionState } from 'react';
import { performTicketAction } from '@/app/staff/actions';
import type { StaffAction } from '@/lib/auth/validation';
export function TicketActions({ id, version, status, priority, callBlockedReason }: { id: string; version: number; status: string; priority: boolean; callBlockedReason?:string }) {
  const [state, action, pending] = useActionState(performTicketAction, {});
  const actions: [StaffAction,string][] = status === 'WAITING' ? [['CALL','Call to Counter'],['HOLD','Hold']] : status === 'CALLED' ? [['RECEIVE','Sample received'],['RECALL','Recall'],['HOLD','Hold'],['NO_SHOW','No-show']] : [['REQUEUE','Return to queue']];
  if (status==='WAITING' || status==='HOLD') actions.push(priority ? ['REMOVE_PRIORITY','Remove priority'] : ['APPROVE_PRIORITY','Approve priority']);
  const blocked = (value: StaffAction) => pending || (value === 'CALL' && !!callBlockedReason);
  const [main, ...others] = actions;
  return <form action={action}>
    <input type="hidden" name="ticket_id" value={id}/><input type="hidden" name="row_version" value={version}/>
    <button name="action" value={main[0]} disabled={blocked(main[0])} title={main[0]==='CALL'?callBlockedReason:undefined} className="min-h-14 w-full rounded-2xl bg-teal-700 px-5 text-base font-extrabold text-white shadow-lg shadow-teal-900/20 transition-colors hover:bg-teal-800 disabled:opacity-50">{pending ? 'Please wait…' : main[1]}</button>
    <label htmlFor={`note-${id}`} className="mt-4 block text-xs font-semibold text-slate-600">Staff note (required for Hold / Approve priority)</label>
    <input id={`note-${id}`} name="note" maxLength={1000} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="Reason for action"/>
    {others.length>0&&<div className="mt-3 flex flex-wrap gap-2">{others.map(([value,label])=><button key={value} name="action" value={value} disabled={blocked(value)} className="min-h-11 flex-1 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-teal-800 hover:bg-teal-50 disabled:opacity-50">{label}</button>)}</div>}
    {callBlockedReason&&status==='WAITING'&&<p className="mt-3 text-sm text-amber-900">{callBlockedReason} Calling remains subject to server eligibility checks.</p>}
    {state.error && <p role="alert" className="mt-3 text-sm text-red-800">{state.error}</p>}{state.success && <p role="status" className="mt-3 text-sm text-teal-800">{state.success}</p>}
  </form>;
}
