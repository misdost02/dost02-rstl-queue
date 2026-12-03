import Link from 'next/link';
import { FlaskConical, ShieldCheck } from 'lucide-react';
import { requireStaff } from '@/lib/auth/staff';
import { signOut } from './actions';
import { TicketActions } from '@/components/staff/ticket-actions';
import { sampleCategories } from '@/lib/config';
export const dynamic = 'force-dynamic';
type Ticket = { id: string; ticket_number: string; queue_date: string; client_name: string; company_name: string | null; sample_category: string; sample_count: number; status: string; is_rush: boolean; urgency_declared: boolean; row_version: number; created_at: string };
export default async function StaffPage() {
  const { supabase, membership } = await requireStaff();
  const { data, error } = await supabase.from('intake_tickets').select('id,ticket_number,queue_date,client_name,company_name,sample_category,sample_count,status,is_rush,urgency_declared,row_version,created_at')
    .in('status',['WAITING','CALLED','HOLD','NO_SHOW']).order('is_rush',{ ascending:false }).order('queue_entered_at',{ ascending:true }).order('id').limit(100);
  const tickets = (data ?? []) as Ticket[];
  return <div className="mx-auto max-w-6xl px-5 py-8"><header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6"><div className="flex items-center gap-3"><FlaskConical className="text-teal-700" aria-hidden="true"/><div><p className="text-xs font-bold tracking-widest text-teal-800">DOST REGION II · RSTL</p><h1 className="mt-1 text-2xl font-bold">Reception workspace</h1></div></div><form action={signOut}><button className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-semibold">Sign out</button></form></header>
    <main id="main" className="py-8"><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><p className="flex items-center gap-2 text-sm text-slate-600"><ShieldCheck size={18} aria-hidden="true"/>Approved {membership.role.toLowerCase()} · Counter</p><Link href="/staff" prefetch={false} className="rounded-lg bg-teal-700 px-4 py-3 text-sm font-semibold text-white">Refresh queue</Link></div>
      <div className="mb-8 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm leading-relaxed text-amber-950"><strong>Integration in progress.</strong> Client check-in remains disabled in this application. Operating-session controls, staff-assisted creation, service details, and live updates are not wired into this workspace yet. Refresh manually; actions require an open database operating session.</div>
      {error ? <p role="alert" className="rounded-xl bg-red-50 p-5 text-red-900">The queue could not be loaded. Check the database connection and permissions, then refresh. No ticket data is shown.</p> : <>
        <h2 className="mb-4 text-lg font-bold">Unresolved tickets <span className="text-slate-500">({tickets.length})</span></h2>
        {!tickets.length && <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><h3 className="text-lg font-bold">No unresolved tickets</h3><p className="mt-2 text-sm text-slate-600">Waiting, called, held, and no-show tickets will appear here.</p></section>}
        <div className="grid gap-5 md:grid-cols-2">{tickets.map(t=><article key={t.id} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-start justify-between gap-4"><div><h3 className="text-2xl font-bold text-teal-800">#{t.ticket_number}</h3><p className="mt-1 text-xs text-slate-500">Original queue date: {t.queue_date}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">{t.status.replace('_',' ')}</span></div><p className="mt-4 font-bold">{t.client_name}</p>{t.company_name && <p className="mt-1 text-sm text-slate-600">{t.company_name}</p>}<p className="mt-3 text-sm">{sampleCategories.find(c=>c.code===t.sample_category)?.label ?? t.sample_category} · {t.sample_count} sample{t.sample_count===1?'':'s'}</p>{t.is_rush ? <p className="mt-2 text-xs font-bold text-amber-900">Staff-approved priority</p> : t.urgency_declared && <p className="mt-2 text-xs font-bold text-amber-900">Urgency declared · awaiting review</p>}<TicketActions id={t.id} version={t.row_version} status={t.status} priority={t.is_rush}/></article>)}</div>
        <p className="mt-5 text-xs text-slate-500">Showing up to 100 unresolved records, including carryovers. Pagination and separate queue sections will follow.</p>
      </>}
    </main></div>;
}
