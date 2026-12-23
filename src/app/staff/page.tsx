import Link from 'next/link';
import { Fragment } from 'react';
import { GenerateReports } from '@/components/staff/generate-reports';
import { ReceptionNavigation } from '@/components/staff/reception-navigation';
import { dateViews, manilaDate, parseDateView, dateConstraint, dateBadge } from '@/lib/staff/date-views';
import { StaffSignOut } from '@/components/staff/staff-sign-out';
import { OfflineReconciliation } from '@/components/staff/offline-reconciliation';
import { ArrowRight, BellRing, CalendarDays, CheckCheck, ChevronDown, Coffee, Hourglass, Inbox, PauseCircle, ShieldCheck, UserX, Users } from 'lucide-react';
import { DostLogo } from '@/components/brand/dost-logo';
import { requireStaff } from '@/lib/auth/staff';
import { TicketActions } from '@/components/staff/ticket-actions';
import { WaitTimer } from '@/components/staff/wait-timer';
import { LiveRefresh } from '@/components/staff/live-refresh';
import { HolidayCalendar } from '@/components/staff/holiday-calendar';
import { AssistedCheckIn } from '@/components/staff/assisted-check-in';
import { laboratory, sampleCategories } from '@/lib/config';
import { pageNumber, queueSections } from '@/lib/staff/queue';
import type { AnalysisService, Category } from '@/lib/intake/types';
export const dynamic = 'force-dynamic';
const sectionLooks = {
  CALLED: { Icon: BellRing, hint: 'Being served now', tone: '#38bdf8' },
  WAITING: { Icon: Users, hint: 'In line to be called', tone: '#a9d0ff' },
  HOLD: { Icon: PauseCircle, hint: 'Paused for a while', tone: '#fbbf24' },
  NO_SHOW: { Icon: UserX, hint: 'Called but did not come', tone: '#fb7185' },
  RECEIVED: { Icon: CheckCheck, hint: 'Samples already received', tone: '#34d399' },
} as const;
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
  type Section = (typeof sections)[number];
  function ticketCard(t: Ticket, section: Section, variant: 'stage' | 'next' | 'row', position?: number) {
    const tone = sectionLooks[section.status].tone;
    const category = sampleCategories.find(c=>c.code===t.sample_category)?.label??t.sample_category;
    const badge = t.acceptance_date ? dateBadge(t.acceptance_date,today,t.status) : null;
    return <details key={t.id} open={variant!=='row'} className={`deck-ticket deck-${variant} rounded-3xl`} style={{['--tone' as string]:tone}}>
      <summary className="flex cursor-pointer list-none items-center gap-4 p-4">
        {position!==undefined&&<span className="deck-pos grid size-9 shrink-0 place-items-center rounded-full text-sm font-black">{position}</span>}
        <span className="min-w-0 flex-1">
          <span role="heading" aria-level={3} className="deck-number block font-black tracking-tight text-teal-800">#{t.ticket_number}</span>
          <span className="mt-1 block truncate text-sm font-bold">{t.client_name}</span>
          <span className="block truncate text-xs text-slate-500">{category} · {t.sample_count} sample{t.sample_count===1?'':'s'}</span>
        </span>
        <span className="flex flex-col items-end gap-1.5">
          <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold">{t.status.replace('_',' ')}</span>
          {t.is_rush?<span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">Staff-approved priority</span>:t.urgency_declared&&<span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">Urgency declared · awaiting review</span>}
          <ChevronDown size={18} className="deck-chevron text-slate-400" aria-hidden="true"/>
        </span>
      </summary>
      <div className="border-t border-slate-200 px-4 pb-5 pt-3">
        {t.company_name&&<p className="text-sm font-semibold text-slate-700">{t.company_name}</p>}
        <p className="mt-1 text-xs text-slate-500">{t.acceptance_date&&<>Acceptance: {t.acceptance_date} · </>}Original queue date: {t.queue_date}</p>
        {badge&&<p className="mt-1 text-xs font-bold text-amber-900">{badge}</p>}
        <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 pb-1.5 text-teal-800"><Hourglass size={14} className="mt-2" aria-hidden="true"/><WaitTimer createdAt={t.created_at} calledAt={t.called_at}/></div>
        <div className="mt-4"><h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Requested analyses</h4><ul className="mt-2 flex flex-wrap gap-2 text-sm">{t.ticket_analysis_requests.map((r,i)=><li key={i} className="rounded-xl bg-slate-100 px-3 py-2">{r.analysis_services?<><strong>{r.analysis_services.name}</strong><span className="block text-xs text-slate-500">{r.analysis_services.family.replaceAll('_',' ')}{r.analysis_services.method?` · ${r.analysis_services.method}`:''}</span></>:'Analysis details unavailable'}</li>)}</ul>{!t.ticket_analysis_requests.length&&<p className="mt-2 text-sm text-amber-900">No analysis selections recorded. Confirm with client.</p>}</div>
        {t.status!=='RECEIVED'&&<TicketActions id={t.id} version={t.row_version} status={t.status} priority={t.is_rush} callBlockedReason={t.acceptance_date>today?`Eligible from ${t.acceptance_date} (Asia/Manila).`:undefined}/>}
      </div>
    </details>;
  }
  const titles = { CALLED: 'Now at the Counter', WAITING: 'Up next', HOLD: 'On hold', NO_SHOW: 'No-show', RECEIVED: 'Received history' } as const;
  function lane(section: Section) {
    const {Icon,hint,tone}=sectionLooks[section.status];
    const stage=section.status==='CALLED';
    return <section id={section.status} key={section.status} className={`scroll-mt-5 ${stage?'deck-stage':''}`} aria-labelledby={`heading-${section.status}`} style={{['--tone' as string]:tone}}>
      <div className="mb-3 flex items-center gap-3"><span className="deck-icon grid size-10 place-items-center rounded-2xl"><Icon size={20} aria-hidden="true"/></span><div className="flex-1"><h2 id={`heading-${section.status}`} className="text-lg font-extrabold leading-tight text-white">{titles[section.status]}</h2><p className="text-xs text-white/60">{hint}</p></div><span className="text-3xl font-black tabular-nums text-white">{section.error?'—':section.count}</span></div>
      {section.error?<p role="alert" className="rounded-xl bg-red-50 p-5 text-red-900">This section could not be loaded. Refresh before acting; no stale records are displayed.</p>:<>
        {!section.tickets.length&&(stage
          ?<div className="dash-glass dash-empty grid min-h-64 place-items-center rounded-3xl p-8 text-center"><div><span className="deck-free mx-auto grid size-20 place-items-center rounded-full"><Coffee size={32} aria-hidden="true"/></span><p className="mt-4 text-2xl font-extrabold">The Counter is free</p><p className="mt-1 text-sm text-white/70">Press <strong>Call to Counter</strong> on the next ticket in line.</p></div></div>
          :<p className="dash-glass dash-empty flex items-center gap-3 rounded-2xl px-5 py-4 text-sm"><Inbox size={20} className="shrink-0 text-sky-200" aria-hidden="true"/>Nothing here right now.</p>)}
        <div className={section.status==='WAITING'?'deck-line grid gap-3':'grid gap-3'}>{section.tickets.map((t,i)=>ticketCard(t,section,stage?'stage':section.status==='WAITING'&&i===0&&section.page===1?'next':'row',section.status==='WAITING'?(section.page-1)*25+i+1:undefined))}</div>
        {(section.count>25||section.page>1)&&<nav aria-label={`${section.label} pages`} className="mt-4 flex items-center gap-5 text-sm font-semibold text-white">{section.page>1&&<Link href={pageLink(section.status,section.page-1)}>← Previous</Link>}<span>Page {section.page} · 25 per page</span>{section.page*25<section.count&&<Link href={pageLink(section.status,section.page+1)}>Next →</Link>}</nav>}
      </>}
    </section>;
  }
  const called=sections.find(s=>s.status==='CALLED'),waiting=sections.find(s=>s.status==='WAITING');
  const parked=sections.filter(s=>s.status==='HOLD'||s.status==='NO_SHOW'),history=sections.filter(s=>s.status==='RECEIVED');
  return <div className="dash"><div className="tricolor" aria-hidden="true"/><div className="mx-auto max-w-6xl px-4 pb-32 sm:px-6">
    <header className="dash-glass mt-4 flex flex-wrap items-center justify-between gap-4 rounded-3xl px-5 py-4"><div className="flex items-center gap-4"><DostLogo height={40}/><div><p className="text-[11px] font-bold uppercase tracking-[.22em] text-sky-200">DOST Region II · RSTL</p><h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white">Reception workspace</h1></div></div><StaffSignOut/></header>
    <main id="main" className="py-5"><div className="dash-bar mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-2.5"><p className="flex items-center gap-2 text-sm font-semibold text-slate-700"><ShieldCheck size={18} className="text-teal-700" aria-hidden="true"/>Approved {membership.role.toLowerCase()} · Counter</p><LiveRefresh/></div>
      <details open={laboratory.checkInEnabled} className="dash-glass dash-notice mb-5 rounded-2xl px-4 py-3 text-sm"><summary className="flex cursor-pointer list-none items-center gap-3"><span className="size-2.5 shrink-0 rounded-full bg-amber-300 shadow-[0_0_12px_#fcd34d]" aria-hidden="true"/><span className="flex-1 font-bold">{laboratory.checkInEnabled?'Test check-in is on. Use made-up details only.':'Public check-in is closed.'}</span><span className="flex items-center gap-1 text-xs font-semibold text-sky-200">System details <ChevronDown size={14} aria-hidden="true"/></span></summary><p className="mt-3 border-t border-white/15 pt-3 leading-relaxed text-white/80"><strong className="text-white">Release gates remain in effect.</strong> {laboratory.checkInEnabled?'Temporary synthetic test check-in is enabled; database intake is controlled separately. Do not use real personal or sample details.':'Public check-in is disabled.'} Assisted creation requires enabled database intake, approved services, and an open operating session. Ticket Realtime publication is configured; delivery verification is still required. Timed refresh remains available.</p></details>
      <ReceptionNavigation
        reports={<GenerateReports today={today}/>}
        calendar={laboratory.schedulingEnabled?<HolidayCalendar holidays={holidays?.data??[]} unavailable={!!holidays?.error}/>:<p className="rounded-xl border bg-white p-5">Calendar controls are unavailable while acceptance scheduling is disabled.</p>}
        offline={offline?<OfflineReconciliation owner={user.id} tickets={offline.error||!offline.data||offline.data.length>500?null:offline.data}/>:<p className="rounded-xl border bg-white p-5">Offline reconciliation is not enabled in this environment.</p>}
        assisted={<><p className="mb-4 text-sm text-slate-600">Staff-assisted creation requires enabled database intake and an open operating session. If either is closed, a new ticket cannot be created.</p>{catalogError?<p role="alert" className="mb-6 rounded-xl bg-red-50 p-4 text-red-900">Analysis catalog unavailable. Assisted creation is hidden until it loads successfully.</p>:<AssistedCheckIn services={services}/>}</>}
        queue={<>
      {laboratory.schedulingEnabled&&<details open={selection.view==='date'||selection.view==='history'} aria-label="Queue date views" className="dash-glass dash-notice mb-6 rounded-2xl px-4 py-3">
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 text-sm"><CalendarDays size={18} className="text-sky-200" aria-hidden="true"/><span className="flex-1"><strong>{dateViews.find(v=>v.value===selection.view)?.label}{['date','history'].includes(selection.view)?` · ${selection.date}`:''}</strong><span className="ml-2 text-white/60">Today in Asia/Manila: {today}</span></span><span className="flex items-center gap-1 text-xs font-semibold text-sky-200">Change date view <ChevronDown size={14} aria-hidden="true"/></span></summary>
        <form action="/staff" method="get" className="mt-3 flex flex-wrap items-end gap-3 border-t border-white/15 pt-3"><label className="text-xs font-bold">View<select name="view" defaultValue={selection.view} className="mt-1 block min-h-11 rounded-xl border px-3">{dateViews.map(v=><option key={v.value} value={v.value}>{v.label}</option>)}</select></label><label className="text-xs font-bold">Acceptance date (Specific date / History)<input name="date" type="date" defaultValue={selection.date} className="mt-1 block min-h-11 rounded-xl border px-3"/></label><button className="min-h-11 rounded-xl bg-white px-5 text-sm font-bold text-teal-800">Apply date view</button></form>
        <p className="mt-3 text-xs leading-relaxed text-white/70" role="status">Carry-over keeps its queue position, subject to approved priority. History shows received tickets for the selected acceptance date, not the completion date. Counts apply to this view. Offline cache still covers all active dates.</p>
      </details>}
      <nav aria-label="Queue sections" className="dash-glass deck-flow mb-6 flex items-stretch overflow-x-auto rounded-full p-1.5">{[waiting,called,...parked,...history].filter((s):s is Section=>!!s).map((s,i)=>{const look=sectionLooks[s.status];return <Fragment key={s.status}>{i===1&&<ArrowRight size={16} className="shrink-0 self-center text-white/35" aria-hidden="true"/>}<a href={`#${s.status}`} className="flex min-h-12 flex-1 shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-full px-4 text-sm font-bold hover:bg-white/10"><look.Icon size={18} style={{color:look.tone}} aria-hidden="true"/>{s.label}<span className="rounded-full bg-white px-2.5 py-0.5 text-sm font-black tabular-nums text-teal-800">{s.error?'—':s.count}</span></a></Fragment>;})}</nav>
      {called&&waiting&&<div className="grid items-start gap-6 lg:grid-cols-[1.25fr_1fr]">{lane(called)}{lane(waiting)}</div>}
      {parked.length>0&&<div className="mt-8 grid items-start gap-6 md:grid-cols-2">{parked.map(lane)}</div>}
      {history.map(lane)}
      </>}/>
    </main></div></div>;
}
