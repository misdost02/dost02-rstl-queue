'use client';
import { useRef, useState } from 'react';
import type { QueueReport } from '@/lib/staff/reports';
export function GenerateReports({today}:{today:string}){
 const [mode,setMode]=useState('daily'),[date,setDate]=useState(today),[month,setMonth]=useState(today.slice(0,7));
 const [report,setReport]=useState<QueueReport|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const lock=useRef(false);
 async function generate(format:string){
  if(lock.current)return;lock.current=true;setBusy(true);setError('');
  try{
   const query=new URLSearchParams({mode,period:mode==='daily'?date:month,format});
   const response=await fetch(`/staff/reports/export?${query}`,{cache:'no-store'});
   if(!response.ok){const data=await response.json();throw new Error(data.error??'Report generation failed.');}
   if(format==='json')setReport(await response.json());
   else{const blob=await response.blob(),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`rstl-queue-${mode}-${mode==='daily'?date:month}.${format}`;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  }catch(e){setReport(null);setError(e instanceof Error?e.message:'Report unavailable. Check your connection.');}
  finally{lock.current=false;setBusy(false);}
 }
 return <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7" aria-labelledby="reports-heading"><h2 id="reports-heading" className="text-xl font-bold">Generate Reports</h2>
 <p className="mt-3 text-sm leading-relaxed text-slate-600">Daily or monthly queue totals by original queue date in Asia/Manila. Counts reflect current ticket statuses at generation time, not historical statuses at period end. Reports contain no client names or contact details. Queue-only reporting: not laboratory results or billing.</p>
 <form className="mt-6" onSubmit={event=>{event.preventDefault();void generate('json');}}>
 <div className="flex flex-wrap items-end gap-4"><label className="text-sm font-semibold">Report period<select disabled={busy} value={mode} onChange={e=>{setMode(e.target.value);setReport(null);}} className="mt-2 block rounded-lg border p-3"><option value="daily">Daily report</option><option value="monthly">Monthly report</option></select></label>
 {mode==='daily'?<label className="text-sm font-semibold">Date (day / month / year)<input required disabled={busy} type="date" min="2000-01-01" max="2099-12-31" value={date} onChange={e=>{setDate(e.target.value);setReport(null);}} className="mt-2 block rounded-lg border p-3"/></label>:<label className="text-sm font-semibold">Month and year<input required disabled={busy} type="month" min="2000-01" max="2099-12" value={month} onChange={e=>{setMonth(e.target.value);setReport(null);}} className="mt-2 block rounded-lg border p-3"/></label>}
 <button disabled={busy} className="min-h-12 rounded-lg bg-teal-700 px-5 py-3 font-bold text-white disabled:opacity-50">{busy?'Generating…':'Generate summary'}</button></div>
 <div className="mt-5 flex flex-wrap gap-3">{['pdf','xlsx','csv'].map(format=><button type="button" disabled={busy||!(mode==='daily'?date:month)} key={format} onClick={()=>void generate(format)} className="min-h-12 rounded-lg border border-teal-700 px-4 py-3 text-sm font-bold text-teal-800 disabled:opacity-50">Export {format==='xlsx'?'Excel (.xlsx)':format.toUpperCase()}</button>)}</div>
 </form>
 <p className="mt-4 text-xs text-slate-500">Each export is freshly generated and may differ from an earlier preview if tickets change. Exported files remain on your device; store and dispose of them under your approved staff policy. Maximum 1,000 tickets per report; larger periods are rejected, never silently truncated.</p>
 {error&&<p role="alert" className="mt-4 text-sm text-red-800">{error}</p>}
 {report&&<div className="mt-6"><h3 className="font-bold">{report.period.mode==='daily'?'Daily':'Monthly'} report · {report.period.label}</h3><p className="my-3 text-sm">Generated (UTC): {report.generatedAt}</p><table className="w-full text-left text-sm"><caption className="sr-only">Queue report totals</caption><thead><tr><th scope="col" className="border-b p-3">Metric</th><th scope="col" className="border-b p-3">Count</th></tr></thead><tbody>{report.metrics.map(([label,count])=><tr key={label}><th scope="row" className="border-b p-3 font-medium">{label}</th><td className="border-b p-3">{count}</td></tr>)}</tbody></table></div>}
 </section>;
}
