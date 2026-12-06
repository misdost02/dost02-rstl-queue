import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { IntakePortal } from '@/components/client/intake-portal';
import { DostLogo } from '@/components/brand/dost-logo';
export const metadata = { title:'Check-in Demo | DOST Region II RSTL' };
export default function DemoPage() {
  return <div className="min-h-screen">
    <div className="hero"><div className="tricolor" aria-hidden="true"/>
      <header className="mx-auto max-w-3xl px-5 pb-24 pt-6 sm:px-8">
        <div className="flex items-center justify-between gap-4"><Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-white/85 hover:text-white"><ArrowLeft size={16} aria-hidden="true"/>Laboratory intake</Link><DostLogo height={34}/></div>
        <p className="glass mt-10 inline-flex rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-widest text-dost-gold">Interactive demo · Not a real queue</p>
        <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">See your visit take shape</h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/75">Explore the sample form and digital ticket with fixed synthetic contact details. No Auth account is created and nothing is submitted or stored. After creating a ticket, tap Enable sound &amp; vibration, then use the CALLED demo control to try the alert. Refreshing this page resets the demonstration.</p>
      </header>
    </div>
    <div className="mx-auto max-w-3xl px-5 pb-10 sm:px-8">
      <main id="main" className="relative z-10 -mt-14 rounded-3xl border border-white bg-white/90 p-6 shadow-2xl shadow-teal-900/15 backdrop-blur sm:p-10"><IntakePortal demo/></main>
      <footer className="mt-10 border-t border-slate-200 py-6 text-xs text-slate-500">Reference fees only. Demonstration subset; no quotations, billing, or payments.</footer>
    </div>
  </div>;
}
