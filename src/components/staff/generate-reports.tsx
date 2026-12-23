'use client';
import { useRef, useState } from 'react';
import { FileBarChart, FileDown } from 'lucide-react';
import { sampleCategories } from '@/lib/config';
import type { QueueReport } from '@/lib/staff/reports';
const statuses=[['RECEIVED','Received','#0f3a94'],['CALLED','At the Counter','#38a3f5'],['WAITING','Waiting','#8db3fa'],['HOLD','On hold','#f0b429'],['NO_SHOW','No-show','#e5577a']] as const;
function ReportView({report}:{report:QueueReport}){
 const value=new Map(report.metrics),tickets=value.get('Total tickets')??0,samples=value.get('Total declared samples')??0;
 const categories=sampleCategories.map(c=>({label:c.label,count:value.get(`Category tickets: ${c.code}`)??0}));
 const most=Math.max(1,...categories.map(c=>c.count));
 return <div className="dash-panel-box p-5 sm:p-7"><h3 className="text-xl font-extrabold">{report.period.mode==='daily'?'Daily':'Monthly'} report · {report.period.label}</h3><p className="mt-1 text-xs text-slate-500">Generated (UTC): {report.generatedAt}</p>
  <dl className="mt-6 flex flex-wrap gap-x-12 gap-y-4"><div className="flex flex-col-reverse"><dt className="text-sm font-semibold text-slate-600">Total tickets</dt><dd className="text-6xl font-black leading-none tracking-tight tabular-nums text-teal-800">{tickets}</dd></div><div className="flex flex-col-reverse"><dt className="text-sm font-semibold text-slate-600">Total declared samples</dt><dd className="text-6xl font-black leading-none tracking-tight tabular-nums text-teal-800">{samples}</dd></div></dl>
  <h4 className="mt-8 font-extrabold">Where the tickets are now</h4>
  <div className="mt-3 flex h-4 gap-0.5 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">{statuses.map(([code,,color])=>{const n=value.get(`Status: ${code}`)??0;return n>0&&<span key={code} style={{flexGrow:n,background:color}}/>;})}</div>
  <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">{statuses.map(([code,label,color])=><div key={code} className="flex items-center gap-2.5"><span className="size-3 rounded-full" style={{background:color}} aria-hidden="true"/><dt className="text-sm">{label}</dt><dd className="font-black tabular-nums">{value.get(`Status: ${code}`)??0}</dd></div>)}</dl>
  <h4 className="mt-8 font-extrabold">Tickets by sample type</h4>
  <dl className="mt-3 grid gap-2.5">{categories.map(c=><div key={c.label} className="grid grid-cols-[8.5rem_minmax(0,1fr)_2.5rem] items-center gap-3"><dt className="text-sm">{c.label}</dt><dd className="order-3 text-right font-black tabular-nums">{c.count}</dd><span className="h-3 overflow-hidden rounded-full bg-slate-100" aria-hidden="true"><span className="block h-full rounded-full bg-teal-600" style={{width:`${c.count/most*100}%`}}/></span></div>)}</dl>
 </div>;
}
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
 const field='mt-1 block min-h-12 w-full px-3 font-normal';
 return <section aria-labelledby="reports-heading"><h2 id="reports-heading" className="text-3xl font-extrabold tracking-tight sm:text-4xl">Generate Reports</h2>
 <p className="mt-1 text-sm text-slate-600">See queue totals for a day or a month, then save them as a file.</p>
 <div className="mt-5 grid items-start gap-5 lg:grid-cols-[20rem_minmax(0,1fr)]">
 <form className="dash-panel-box grid gap-4 p-5" onSubmit={event=>{event.preventDefault();void generate('json');}}>
 <fieldset disabled={busy}><legend className="text-sm font-bold">Report period</legend><div className="mt-1 grid grid-cols-2 gap-1 rounded-xl bg-slate-200/70 p-1">{[['daily','Daily'],['monthly','Monthly']].map(([value,label])=><label key={value} className="seg"><input type="radio" name="report-mode" value={value} checked={mode===value} onChange={()=>{setMode(value);setReport(null);}} className="sr-only"/>{label}</label>)}</div></fieldset>
 {mode==='daily'?<label className="text-sm font-bold">Date<input required disabled={busy} type="date" min="2000-01-01" max="2099-12-31" value={date} onChange={e=>{setDate(e.target.value);setReport(null);}} className={field}/></label>:<label className="text-sm font-bold">Month and year<input required disabled={busy} type="month" min="2000-01" max="2099-12" value={month} onChange={e=>{setMonth(e.target.value);setReport(null);}} className={field}/></label>}
 <button disabled={busy} className="min-h-14 rounded-2xl bg-teal-700 px-5 font-extrabold text-white shadow-lg shadow-teal-900/20 hover:bg-teal-800 disabled:opacity-50">{busy?'Generating…':'Generate summary'}</button>
 <div><p className="text-sm font-bold">Save as a file</p><div className="mt-2 grid grid-cols-3 gap-2">{[['pdf','PDF'],['xlsx','Excel'],['csv','CSV']].map(([format,label])=><button type="button" disabled={busy||!(mode==='daily'?date:month)} key={format} onClick={()=>void generate(format)} aria-label={`Export ${label}`} className="flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-teal-800 hover:bg-teal-50 disabled:opacity-50"><FileDown size={15} aria-hidden="true"/>{label}</button>)}</div></div>
 {error&&<p role="alert" className="text-sm text-red-800">{error}</p>}
 <details className="text-xs leading-relaxed text-slate-500"><summary className="cursor-pointer py-1 font-bold text-slate-600">About these numbers</summary><p className="mt-1">Daily or monthly queue totals by original queue date in Asia/Manila. Counts reflect current ticket statuses at generation time, not historical statuses at period end. Reports contain no client names or contact details. Queue-only reporting: not laboratory results or billing.</p><p className="mt-2">Each export is freshly generated and may differ from an earlier preview if tickets change. Exported files remain on your device; store and dispose of them under your approved staff policy. Maximum 1,000 tickets per report; larger periods are rejected, never silently truncated.</p></details>
 </form>
 {report?<ReportView report={report}/>:<div className="grid min-h-72 place-items-center rounded-3xl border-2 border-dashed border-teal-200 p-8 text-center"><div><FileBarChart size={40} strokeWidth={1.5} className="mx-auto text-teal-400" aria-hidden="true"/><p className="mt-3 font-bold text-slate-600">Your report will show here</p><p className="mt-1 text-sm text-slate-500">Choose a period and press Generate summary.</p></div></div>}
 </div></section>;
}
