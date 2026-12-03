import Link from 'next/link';
import { ArrowRight, FlaskConical, Leaf, Droplets, Utensils, ShieldCheck } from 'lucide-react';
import { laboratory, sampleCategories } from '@/lib/config';
export default function Home() {
  return <div className="mx-auto min-h-screen max-w-5xl px-5 py-7 sm:px-10 sm:py-10">
    <header className="flex items-center justify-between gap-4 border-b border-slate-200 pb-6">
      <div className="flex items-center gap-3"><div className="rounded-2xl bg-teal-700 p-3 text-white"><FlaskConical aria-hidden="true" /></div><div><p className="text-xs font-bold tracking-[.18em] text-teal-800">DOST REGION II</p><p className="mt-1 text-sm font-semibold">Regional Standards &amp; Testing Laboratory</p></div></div>
      <Link href="/staff" className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-white">Staff access</Link>
    </header>
    <main id="main" className="py-12 sm:py-18">
      <p className="mb-5 text-xs font-bold uppercase tracking-[.2em] text-teal-800">Sample drop-off & client queue</p>
      <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl">A simpler arrival.<br/><span className="text-teal-700">A clearer next step.</span></h1>
      <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">Your laboratory visit, organized. Check in, keep your private ticket open, and know when to proceed to the Counter.</p>
      <section aria-labelledby="setup-heading" className="mt-9 max-w-2xl rounded-2xl border border-amber-200 bg-amber-50 p-6">
        <p className="text-xs font-bold uppercase tracking-widest text-amber-900">Development preview · Not accepting check-ins</p>
        <h2 id="setup-heading" className="mt-3 text-xl font-bold">We’re preparing your intake experience</h2>
        <p className="mt-2 leading-relaxed text-slate-700">Online registration is not available yet. Please speak with laboratory staff at the Counter. Do not submit personal information through this preview.</p>
      </section>
      <section aria-labelledby="samples-heading" className="mt-12">
        <h2 id="samples-heading" className="text-lg font-bold">Samples we accept</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">{[
          { title: 'Water', detail: 'Potable water & wastewater', Icon: Droplets },
          { title: 'Food & Feeds', detail: 'Raw food, processed food & Feeds', Icon: Utensils },
          { title: 'Plant Extract', detail: 'Chemical & microbiological testing', Icon: Leaf },
        ].map(({ title, detail, Icon }) => <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6"><Icon className="mb-5 text-teal-700" aria-hidden="true"/><h3 className="font-bold">{title}</h3><p className="mt-2 text-sm leading-relaxed text-slate-600">{detail}</p></div>)}</div>
        <p className="mt-4 text-xs text-slate-500">{sampleCategories.length} sample categories · One receiving counter · No app download needed</p>
      </section>
      <div className="mt-10 flex items-start gap-3 text-sm leading-relaxed text-slate-600"><ShieldCheck className="shrink-0 text-teal-700" aria-hidden="true"/><p>Private tickets and login-free client check-in are planned. Live intake will open only after security checks and operational approvals.</p></div>
    </main><footer className="flex flex-wrap justify-between gap-4 border-t border-slate-200 py-6 text-xs text-slate-500"><span>{laboratory.organization} · RSTL</span><Link href="/staff/login" className="inline-flex items-center gap-2 font-semibold text-teal-800">Reception workspace <ArrowRight size={14} aria-hidden="true"/></Link></footer>
  </div>;
}
