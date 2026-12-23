import { GenerateReports } from '@/components/staff/generate-reports';
import { ReceptionNavigation } from '@/components/staff/reception-navigation';
import { dateViews, manilaDate, parseDateView, dateConstraint } from '@/lib/staff/date-views';
import { StaffSignOut } from '@/components/staff/staff-sign-out';
import { OfflineReconciliation } from '@/components/staff/offline-reconciliation';
import { CalendarDays, ChevronDown } from 'lucide-react';
import { DostLogo } from '@/components/brand/dost-logo';
import { requireStaff } from '@/lib/auth/staff';
import { QueueBoard, type BoardSection, type Ticket } from '@/components/staff/queue-board';
import { LiveRefresh } from '@/components/staff/live-refresh';
import { HolidayCalendar } from '@/components/staff/holiday-calendar';
import { AssistedCheckIn } from '@/components/staff/assisted-check-in';
import { laboratory } from '@/lib/config';
import { pageNumber, queueSections } from '@/lib/staff/queue';
import type { AnalysisService, Category } from '@/lib/intake/types';
export const dynamic = 'force-dynamic';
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
  const board:BoardSection[]=sections.map(s=>({status:s.status,label:s.label,page:s.page,count:s.count,failed:!!s.error,tickets:s.tickets,previous:s.page>1?pageLink(s.status,s.page-1):null,next:s.page*25<s.count?pageLink(s.status,s.page+1):null}));
  const main=board.find(s=>s.status==='WAITING'||s.status==='RECEIVED');
  const headline=!main||main.failed?'Queue':main.status==='RECEIVED'?`${main.count} received`:main.count===0?'No one is waiting':`${main.count} ${main.count===1?'client is':'clients are'} waiting`;
  const viewLabel=`${dateViews.find(v=>v.value===selection.view)?.label??''}${['date','history'].includes(selection.view)?` · ${selection.date}`:''}`;
  const longDate=new Intl.DateTimeFormat('en-PH',{weekday:'long',month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(`${today}T00:00:00Z`));
  return <div className="dash">
    <header className="dash-top"><div className="flex items-center gap-4"><DostLogo height={34} bare/><div className="border-l border-slate-300 pl-4"><h1 className="text-lg font-extrabold leading-tight tracking-tight">Reception workspace</h1><p className="text-xs text-slate-600">Approved {membership.role.toLowerCase()} · Counter</p></div></div>
      <div className="flex flex-wrap items-center gap-3">
        <details className="dash-pop"><summary className={laboratory.checkInEnabled?'bg-amber-100 text-amber-900':'bg-white/80 text-slate-700'}><span className={`size-2 rounded-full ${laboratory.checkInEnabled?'bg-amber-500':'bg-slate-500'}`} aria-hidden="true"/>{laboratory.checkInEnabled?'Test check-in is on: made-up details only':'Public check-in is closed'}<ChevronDown size={14} aria-hidden="true"/></summary><div className="dash-pop-body text-sm leading-relaxed text-slate-600"><strong className="text-slate-900">Release gates remain in effect.</strong> {laboratory.checkInEnabled?'Temporary synthetic test check-in is enabled; database intake is controlled separately. Do not use real personal or sample details.':'Public check-in is disabled.'} Assisted creation requires enabled database intake, approved services, and an open operating session. Ticket Realtime publication is configured; delivery verification is still required. Timed refresh remains available.</div></details>
        <LiveRefresh/><StaffSignOut/>
      </div></header>
    <main id="main">
      <ReceptionNavigation
        reports={<GenerateReports today={today}/>}
        calendar={laboratory.schedulingEnabled?<HolidayCalendar holidays={holidays?.data??[]} unavailable={!!holidays?.error}/>:<p className="rounded-xl border bg-white p-5">Calendar controls are unavailable while acceptance scheduling is disabled.</p>}
        offline={offline?<OfflineReconciliation owner={user.id} tickets={offline.error||!offline.data||offline.data.length>500?null:offline.data}/>:<p className="rounded-xl border bg-white p-5">Offline reconciliation is not enabled in this environment.</p>}
        assisted={<><p className="mb-4 text-sm text-slate-600">Staff-assisted creation requires enabled database intake and an open operating session. If either is closed, a new ticket cannot be created.</p>{catalogError?<p role="alert" className="mb-6 rounded-xl bg-red-50 p-4 text-red-900">Analysis catalog unavailable. Assisted creation is hidden until it loads successfully.</p>:<AssistedCheckIn services={services}/>}</>}
        queue={<>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold text-slate-600">{longDate}</p><p className="text-3xl font-extrabold tracking-tight sm:text-4xl">{headline}</p></div>
            {laboratory.schedulingEnabled&&<details className="dash-pop"><summary className="bg-white/80 text-teal-800"><CalendarDays size={16} aria-hidden="true"/>{viewLabel}<ChevronDown size={14} aria-hidden="true"/></summary><div className="dash-pop-body"><form action="/staff" method="get" className="grid gap-3"><label className="text-sm font-bold">Show<select name="view" defaultValue={selection.view} className="mt-1 block min-h-11 w-full px-3">{dateViews.map(v=><option key={v.value} value={v.value}>{v.label}</option>)}</select></label><label className="text-sm font-bold">Acceptance date<span className="block text-xs font-normal text-slate-500">Only for Specific date and History</span><input name="date" type="date" defaultValue={selection.date} className="mt-1 block min-h-11 w-full px-3"/></label><button className="min-h-11 rounded-xl bg-teal-700 px-5 text-sm font-bold text-white hover:bg-teal-800">Show these tickets</button></form><p className="mt-3 text-xs leading-relaxed text-slate-500">Carry-over keeps its queue position, subject to approved priority. History shows received tickets for the selected acceptance date, not the completion date. Counts apply to this view. Offline cache still covers all active dates.</p></div></details>}</div>
          <QueueBoard sections={board} today={today} canCallNext={selection.view==='today'||selection.view==='all'}/>
        </>}/>
    </main></div>;
}
