import Link from 'next/link';
import { GenerateReports } from '@/components/staff/generate-reports';
import { ReceptionNavigation } from '@/components/staff/reception-navigation';
import { dateViews, manilaDate, parseDateView, dateConstraint, dateBadge } from '@/lib/staff/date-views';
import { StaffSignOut } from '@/components/staff/staff-sign-out';
import { OfflineReconciliation } from '@/components/staff/offline-reconciliation';
import { ShieldCheck } from 'lucide-react';
import { DostLogo } from '@/components/brand/dost-logo';
import { requireStaff } from '@/lib/auth/staff';
import { TicketActions } from '@/components/staff/ticket-actions';
import { WaitTimer } from '@/components/staff/wait-timer';
import { LiveRefresh } from '@/components/staff/live-refresh';
import { DailyDigest } from '@/components/staff/daily-digest';
import { HolidayCalendar } from '@/components/staff/holiday-calendar';
import { AssistedCheckIn } from '@/components/staff/assisted-check-in';
import { laboratory, sampleCategories } from '@/lib/config';
import { pageNumber, queueSections } from '@/lib/staff/queue';
import type { AnalysisService, Category } from '@/lib/intake/types';
export const dynamic = 'force-dynamic';
type Ticket = { acceptance_date:string; id:string; ticket_number:string; queue_date:string; client_name:string; company_name:string|null; sample_category:string; sample_count:number; status:string; is_rush:boolean; urgency_declared:boolean; row_version:number; created_at:string; called_at:string|null; ticket_analysis_requests: { analysis_services:{name:string;family:string;method:string|null}|null }[] };
export default async function StaffPage({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}) {
  const {supabase,membership,user}=await requireStaff();const params=await searchParams;
  const today=manilaDate();
  const selection=laboratory.schedulingEnabled?parseDateView(params,today):{view:'all' as const,date:today};
  const visibleSections=selection.view==='history'?[{status:'RECEIVED' as const,label:'Received history'}]:queueSections;
  const constraint=dateConstraint(selection.view,selection.date,today);
  const sections=await Promise.all(visibleSections.map(async section=>{
    const page=pageNumber(params[section.status]);
    let query=supabase.from('intake_tickets').select((laboratory.schedulingEnabled?'acceptance_date,':'')+'id,ticket_number,queue_date,client_name,company_name,sample_category,sample_count,status,is_rush,urgency_declared,row_version,created_at,called_at,ticket_analysis_requests(analysis_services(name,family,method))',{count:'exact'})
      .eq('status',section.status);
    if(laboratory.schedulingEnabled&&constraint){
      if(constraint.operator==='lte')query=query.lte('acceptance_date',constraint.date);
      else if(constraint.operator==='gt')query=query.gt('acceptance_date',constraint.date);
      else query=query.eq('acceptance_date',constraint.date);
    }
    query=selection.view==='history'?query.order('completed_at',{ascending:false}):query.order('is_rush',{ascending:false}).order('queue_entered_at',{ascending:true});
    const {data,error,count}=await query.order('id').range((page-1)*25,page*25-1);
    return {...section,page,count:count??0,error,tickets:(data??[]) as unknown as Ticket[]};
  }));
  const offline=process.env.STAFF_OFFLINE_RECONCILIATION==='true'?await supabase.from('intake_tickets').select('id,ticket_number,queue_date,row_version,status').in('status',['WAITING','CALLED']).order('queue_entered_at').limit(501):null;
  const {data:catalog,error:catalogError}=await supabase.from('analysis_services').select('id,name,family,method,reference_fee_php,service_categories(category)').eq('active',true);
  const services:AnalysisService[]=(catalog??[]).map(s=>({id:s.id,name:s.name,family:s.family,method:s.method,reference_fee_php:s.reference_fee_php===null?null:Number(s.reference_fee_php),categories:s.service_categories.map((c:{category:Category})=>c.category)}));
  const holidays=laboratory.schedulingEnabled ? await supabase.from('acceptance_holidays').select('holiday_date,reason').order('holiday_date') : null;
  function pageLink(status:string,page:number){const query=new URLSearchParams();if(laboratory.schedulingEnabled){query.set('view',selection.view);if(['date','history'].includes(selection.view))query.set('date',selection.date);}for(const s of visibleSections){const n=s.status===status?page:pageNumber(params[s.status]);if(n>1)query.set(s.status,String(n));}return `/staff?${query.toString()}#${status}`;}
  return <div><div className="hero"><div className="tricolor" aria-hidden="true"/><header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-6"><div className="flex items-center gap-4"><DostLogo height={40}/><div><p className="text-[11px] font-bold uppercase tracking-[.22em] text-dost-gold">DOST Region II · RSTL</p><h1 className="mt-1 text-2xl font-extrabold tracking-tight">Reception workspace</h1></div></div><StaffSignOut/></header></div><div className="mx-auto max-w-6xl px-5 py-2">
    <main id="main" className="py-8"><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><p className="flex items-center gap-2 text-sm text-slate-600"><ShieldCheck size={18} aria-hidden="true"/>Approved {membership.role.toLowerCase()} · Counter</p><LiveRefresh/></div>
      <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm leading-relaxed text-amber-950"><strong>Release gates remain in effect.</strong> {laboratory.checkInEnabled?'Temporary synthetic test check-in is enabled; database intake is controlled separately. Do not use real personal or sample details.':'Public check-in is disabled.'} Assisted creation requires enabled database intake, approved services, and an open operating session. Ticket Realtime publication is configured; delivery verification is still required. Timed refresh remains available.</div>
      <ReceptionNavigation
        reports={<GenerateReports today={today}/>}
        calendar={laboratory.schedulingEnabled?<HolidayCalendar holidays={holidays?.data??[]} unavailable={!!holidays?.error}/>:<p className="rounded-xl border bg-white p-5">Calendar controls are unavailable while acceptance scheduling is disabled.</p>}
        offline={offline?<OfflineReconciliation owner={user.id} tickets={offline.error||!offline.data||offline.data.length>500?null:offline.data}/>:<p className="rounded-xl border bg-white p-5">Offline reconciliation is not enabled in this environment.</p>}
        assisted={<><p className="mb-4 text-sm text-slate-600">Staff-assisted creation requires enabled database intake and an open operating session. If either is closed, a new ticket cannot be created.</p>{catalogError?<p role="alert" className="mb-6 rounded-xl bg-red-50 p-4 text-red-900">Analysis catalog unavailable. Assisted creation is hidden until it loads successfully.</p>:<AssistedCheckIn services={services}/>}</>}
        queue={<>
      <details className="mb-6 rounded-xl border border-slate-200 bg-white p-5"><summary className="cursor-pointer font-bold">Daily summary</summary><div className="mt-4"><DailyDigest/></div></details>
      {laboratory.schedulingEnabled&&<section aria-label="Queue date views" className="mb-6 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-xl font-bold">Queue by acceptance date</h2><p className="my-3 text-sm">Today in Asia/Manila: {today}. Carry-over keeps its queue position, subject to approved priority. History shows received tickets for the selected acceptance date, not the completion date.</p>
        <form action="/staff" method="get" className="flex flex-wrap items-end gap-4"><label className="text-sm font-semibold">View<select name="view" defaultValue={selection.view} className="mt-2 block rounded border p-3">{dateViews.map(v=><option key={v.value} value={v.value}>{v.label}</option>)}</select></label><label className="text-sm font-semibold">Acceptance date (Specific date / History)<input name="date" type="date" defaultValue={selection.date} className="mt-2 block rounded border p-3"/></label><button className="rounded bg-teal-700 p-3 font-semibold text-white">Apply date view</button></form>
        <p className="mt-3 text-sm" role="status">Showing: {dateViews.find(v=>v.value===selection.view)?.label}{['date','history'].includes(selection.view)?` · ${selection.date}`:''}. Counts apply to this view. Offline cache still covers all active dates.</p>
      </section>}
      <nav aria-label="Queue sections" className="mb-8 flex flex-wrap gap-3">{sections.map(s=><a href={`#${s.status}`} key={s.status} className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold">{s.label} <span className="ml-2 text-teal-800">{s.error?'—':s.count}</span></a>)}</nav>
      {sections.map(section=><section id={section.status} key={section.status} className="mb-10 scroll-mt-5" aria-labelledby={`heading-${section.status}`}><h2 id={`heading-${section.status}`} className="mb-4 text-xl font-bold">{section.label} <span className="text-slate-500">({section.error?'unavailable':section.count})</span></h2>
        {section.error?<p role="alert" className="rounded-xl bg-red-50 p-5 text-red-900">This section could not be loaded. Refresh before acting; no stale records are displayed.</p>:<>
          {!section.tickets.length&&<p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">No tickets on this page in {section.label.toLowerCase()}.</p>}
          <div className="grid gap-5 md:grid-cols-2">{section.tickets.map(t=><article key={t.id} className="lift rounded-3xl border border-slate-200 border-t-4 border-t-teal-700 bg-white p-5"><div className="flex items-start justify-between gap-4"><div><h3 className="text-2xl font-bold text-teal-800">#{t.ticket_number}</h3><p className="mt-1 text-sm font-bold">{t.acceptance_date&&<>Acceptance: {t.acceptance_date}</>}</p>{t.acceptance_date&&dateBadge(t.acceptance_date,today,t.status)&&<p className="mt-2 text-xs font-bold text-amber-900">{dateBadge(t.acceptance_date,today,t.status)}</p>}<p className="mt-1 text-xs text-slate-500">Original queue date: {t.queue_date}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">{t.status.replace('_',' ')}</span></div><p className="mt-4 font-bold">{t.client_name}</p>{t.company_name&&<p className="mt-1 text-sm text-slate-600">{t.company_name}</p>}<p className="mt-3 text-sm">{sampleCategories.find(c=>c.code===t.sample_category)?.label??t.sample_category} · {t.sample_count} sample{t.sample_count===1?'':'s'}</p><WaitTimer createdAt={t.created_at} calledAt={t.called_at}/>
            <div className="mt-4"><h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Requested analyses</h4><ul className="mt-2 space-y-2 text-sm">{t.ticket_analysis_requests.map((r,i)=><li key={i}>{r.analysis_services?<><strong>{r.analysis_services.name}</strong><span className="block text-xs text-slate-500">{r.analysis_services.family.replaceAll('_',' ')}{r.analysis_services.method?` · ${r.analysis_services.method}`:''}</span></>:'Analysis details unavailable'}</li>)}</ul>{!t.ticket_analysis_requests.length&&<p className="mt-2 text-sm text-amber-900">No analysis selections recorded. Confirm with client.</p>}</div>
            {t.is_rush?<p className="mt-3 text-xs font-bold text-amber-900">Staff-approved priority</p>:t.urgency_declared&&<p className="mt-3 text-xs font-bold text-amber-900">Urgency declared · awaiting review</p>}{t.status!=='RECEIVED'&&<TicketActions id={t.id} version={t.row_version} status={t.status} priority={t.is_rush} callBlockedReason={t.acceptance_date>today?`Eligible from ${t.acceptance_date} (Asia/Manila).`:undefined}/>}</article>)}</div>
          {(section.count>25||section.page>1)&&<nav aria-label={`${section.label} pages`} className="mt-4 flex items-center gap-5 text-sm font-semibold">{section.page>1&&<Link href={pageLink(section.status,section.page-1)}>← Previous</Link>}<span>Page {section.page} · 25 per page</span>{section.page*25<section.count&&<Link href={pageLink(section.status,section.page+1)}>Next →</Link>}</nav>}
        </>}
      </section>)}
      </>}/>
    </main></div></div>;
}
