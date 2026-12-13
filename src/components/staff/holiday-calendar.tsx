'use client';
import { useActionState } from 'react';
import { setHoliday } from '@/app/staff/actions';
export function HolidayCalendar({holidays,unavailable}:{holidays:{holiday_date:string;reason:string}[];unavailable:boolean}) {
  const [state,action,pending]=useActionState(setHoliday,{});
  return <section className="mb-6 rounded-xl border bg-white p-5" aria-labelledby="holidays-heading">
    <h2 id="holidays-heading" className="font-bold">Shared laboratory holidays</h2>
    <p className="mt-2 text-sm">Microbiology: Mon–Wed. Chemical: Mon–Thu. Acceptance: 8 AM–3 PM, Philippine time. Mixed requests follow Mon–Wed. After cutoff, new requests queue for the next eligible day; existing tickets can still be processed.</p>
    {unavailable?<p role="alert">Holiday calendar unavailable. Refresh before making changes.</p>:<ul className="mt-3 text-sm">{holidays.map(h=><li key={h.holiday_date}>{h.holiday_date} — {h.reason}</li>)}{!holidays.length&&<li>No holidays recorded.</li>}</ul>}
    <form action={action} className="mt-4 flex flex-wrap items-end gap-3">
      <label className="text-sm">Date<input required type="date" name="date" className="block min-h-11 rounded border p-2"/></label>
      <label className="text-sm">Reason<input name="reason" maxLength={200} className="block min-h-11 rounded border p-2"/></label>
      <button disabled={pending} name="operation" value="close" className="min-h-11 rounded border p-3">Mark holiday for both labs</button>
      <button disabled={pending} name="operation" value="reopen" className="min-h-11 rounded border p-3">Remove holiday</button>
    </form>
    <p className="mt-2 text-xs">Adding a holiday moves uncalled tickets to their next eligible date. Removing it does not pull scheduled dates forward. Already called tickets stay unchanged.</p>
    {state.error&&<p role="alert">{state.error}</p>}{state.success&&<p role="status">{state.success}</p>}
  </section>;
}
