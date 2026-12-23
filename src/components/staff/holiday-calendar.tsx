'use client';
import { useActionState, useState } from 'react';
import { CalendarOff, ChevronLeft, ChevronRight, FlaskConical, Microscope } from 'lucide-react';
import { setHoliday } from '@/app/staff/actions';

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const pad = (n: number) => String(n).padStart(2, '0');
const utc = (date: string) => new Date(`${date}T00:00:00Z`);
const long = (date: string) => new Intl.DateTimeFormat('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(utc(date));
/** Monday = 0. Matches the acceptance schedule: Microbiology Mon–Wed, Chemical Mon–Thu. */
const weekday = (date: string) => (utc(date).getUTCDay() + 6) % 7;
function shiftMonth(month: string, by: number) {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}

export function HolidayCalendar({ holidays, unavailable, today }: { holidays: { holiday_date: string; reason: string }[]; unavailable: boolean; today: string }) {
  const [state, action, pending] = useActionState(setHoliday, {});
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState(today);
  const reasons = new Map(holidays.map((h) => [h.holiday_date, h.reason]));
  const [year, monthNumber] = month.split('-').map(Number);
  const total = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const days = Array.from({ length: total }, (_, i) => `${month}-${pad(i + 1)}`);
  const holiday = reasons.has(selected);
  const day = weekday(selected);
  const upcoming = holidays.filter((h) => h.holiday_date >= today);
  return (
    <section aria-labelledby="holidays-heading">
      <h2 id="holidays-heading" className="text-3xl font-extrabold tracking-tight sm:text-4xl">Laboratory calendar</h2>
      <p className="mt-1 text-sm text-slate-600">Samples are accepted from 8 AM to 3 PM, Philippine time. Pick a day to see it or mark a holiday.</p>
      {unavailable ? <p role="alert" className="dash-panel-box mt-5 p-6 font-bold text-red-900">Holiday calendar unavailable. Refresh before making changes.</p> : (
        <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="dash-panel-box p-4 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="text-xl font-extrabold" aria-live="polite">{new Intl.DateTimeFormat('en-PH', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(utc(`${month}-01`))}</h3>
              <div className="flex gap-2">
                <button type="button" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Previous month" className="cal-nav"><ChevronLeft size={20} aria-hidden="true" /></button>
                <button type="button" onClick={() => { setMonth(today.slice(0, 7)); setSelected(today); }} className="cal-nav px-4 text-sm font-bold">Today</button>
                <button type="button" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Next month" className="cal-nav"><ChevronRight size={20} aria-hidden="true" /></button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {weekdays.map((d) => <span key={d} className="pb-1 text-center text-xs font-bold text-slate-500">{d}</span>)}
              {days.map((date, i) => {
                const w = weekday(date), off = reasons.has(date);
                const labs = off ? 'Holiday' : w < 3 ? 'Both laboratories open' : w === 3 ? 'Chemical only' : 'Closed';
                return (
                  <button key={date} type="button" onClick={() => setSelected(date)} aria-pressed={date === selected} aria-current={date === today ? 'date' : undefined} aria-label={`${long(date)}. ${labs}`}
                    style={i === 0 ? { gridColumnStart: w + 1 } : undefined}
                    className={`cal-day ${off ? 'cal-off' : w > 3 ? 'cal-closed' : ''} ${date < today ? 'cal-past' : ''}`}>
                    <span className={date === today ? 'cal-today' : ''}>{i + 1}</span>
                    <span className="mt-auto flex w-full gap-1" aria-hidden="true">{off ? <span className="w-full truncate text-[11px] font-bold">{reasons.get(date)}</span> : <>{w < 3 && <i className="cal-bar bg-sky-400" />}{w < 4 && <i className="cal-bar bg-teal-700" />}</>}</span>
                  </button>
                );
              })}
            </div>
            <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs font-semibold text-slate-600">
              <li className="flex items-center gap-2"><i className="h-1.5 w-5 rounded-full bg-sky-400" />Microbiology, Mon–Wed</li>
              <li className="flex items-center gap-2"><i className="h-1.5 w-5 rounded-full bg-teal-700" />Chemical, Mon–Thu</li>
              <li className="flex items-center gap-2"><i className="size-3 rounded bg-rose-200" />Holiday, both closed</li>
            </ul>
          </div>

          <div className="grid gap-5">
            <div className="dash-panel-box p-5">
              <h3 className="text-lg font-extrabold leading-snug">{long(selected)}</h3>
              {holiday ? <p className="mt-3 flex gap-2.5 text-sm font-semibold text-rose-800"><CalendarOff size={18} className="shrink-0" aria-hidden="true" />{reasons.get(selected)}</p>
                : <ul className="mt-3 grid gap-2 text-sm font-semibold">
                  <li className="flex items-center gap-2.5"><Microscope size={18} className="text-sky-600" aria-hidden="true" />Microbiology: {day < 3 ? 'open' : 'closed'}</li>
                  <li className="flex items-center gap-2.5"><FlaskConical size={18} className="text-teal-700" aria-hidden="true" />Chemical: {day < 4 ? 'open' : 'closed'}</li>
                </ul>}
              {selected < today ? <p className="mt-4 text-sm text-slate-500">Past days cannot be changed.</p> : (
                <form key={`${selected}-${holiday}`} action={action} className="mt-4 border-t border-slate-200 pt-4">
                  <input type="hidden" name="date" value={selected} />
                  {holiday ? <><input type="hidden" name="reason" value="" /><button disabled={pending} name="operation" value="reopen" className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-teal-800 hover:bg-teal-50 disabled:opacity-50">{pending ? 'Saving…' : 'Remove holiday'}</button></>
                    : <><label className="text-sm font-bold">Holiday name or reason<input required name="reason" maxLength={200} className="mt-1 block min-h-11 w-full px-3 font-normal" /></label><button disabled={pending} name="operation" value="close" className="mt-3 min-h-12 w-full rounded-xl bg-teal-700 px-4 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-50">{pending ? 'Saving…' : 'Mark holiday for both labs'}</button></>}
                </form>
              )}
              {state.error && <p role="alert" className="mt-3 text-sm text-red-800">{state.error}</p>}{state.success && <p role="status" className="mt-3 text-sm text-teal-800">{state.success}</p>}
              <p className="mt-3 text-xs leading-relaxed text-slate-500">Adding a holiday moves uncalled tickets to their next eligible date. Removing it does not pull scheduled dates forward. Already called tickets stay unchanged.</p>
            </div>
            <div className="dash-panel-box p-5">
              <h3 className="font-extrabold">Upcoming holidays</h3>
              {upcoming.length ? <ul className="mt-3 grid gap-2">{upcoming.map((h) => <li key={h.holiday_date}><button type="button" onClick={() => { setSelected(h.holiday_date); setMonth(h.holiday_date.slice(0, 7)); }} className="parked-row"><span className="whitespace-nowrap text-sm font-black text-teal-800">{new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(utc(h.holiday_date))}</span><span className="min-w-0 truncate text-sm">{h.reason}</span></button></li>)}</ul> : <p className="mt-2 text-sm text-slate-600">No holidays recorded.</p>}
              <p className="mt-4 text-xs leading-relaxed text-slate-500">Mixed requests follow Mon–Wed. After cutoff, new requests queue for the next eligible day; existing tickets can still be processed.</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
