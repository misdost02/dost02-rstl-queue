import Link from 'next/link';
import { IntakePortal } from '@/components/client/intake-portal';
export const metadata = { title:'Check-in Demo | DOST Region II RSTL' };
export default function DemoPage() {
  return <div className="mx-auto max-w-3xl px-5 py-8 sm:px-8"><header className="border-b border-slate-200 pb-6"><Link href="/" className="text-sm font-bold text-teal-800">← Laboratory intake</Link><p className="mt-6 text-xs font-bold uppercase tracking-widest text-amber-900">Interactive demo · Not a real queue</p><h1 className="mt-3 text-3xl font-bold">See your visit take shape</h1><p className="mt-4 text-sm leading-relaxed text-slate-600">Explore the sample form and digital ticket with fixed synthetic contact details. No Auth account is created and nothing is submitted or stored. After creating a ticket, tap Enable sound & vibration, then use the CALLED demo control to try the alert. Refreshing this page resets the demonstration.</p></header><main id="main"><IntakePortal demo/></main><footer className="mt-10 border-t border-slate-200 py-6 text-xs text-slate-500">Reference fees only. Demonstration subset; no quotations, billing, or payments.</footer></div>;
}
