import Link from 'next/link';
import { IntakePortal } from '@/components/client/intake-portal';
import { DostLogo } from '@/components/brand/dost-logo';
import { Reveal } from '@/components/fx/reveal';
import { LabFlask } from '@/components/fx/lab-flask';
import { ScrollProgress } from '@/components/fx/scroll-progress';
import { HeroShowcase } from '@/components/fx/hero-showcase';
import { HeroWaves } from '@/components/fx/hero-waves';
import { SampleShowcase } from '@/components/fx/sample-showcase';
import { ArrowRight, BellRing, ShieldCheck } from 'lucide-react';
import { laboratory, sampleCategories } from '@/lib/config';

const S = 'none' as const;
const Private = () => <svg viewBox="0 0 120 100" className="h-24" aria-hidden="true"><circle className="once-ring" cx="60" cy="50" r="34" fill={S} stroke="#a9d0ff" strokeWidth="2" /><path className="shield-shine" d="M60 16 94 28v24c0 20-15 31-34 38C41 83 26 72 26 52V28z" fill={S} stroke="#fff" strokeWidth="3" strokeLinejoin="round" /><path className="draw-path" d="M60 16 94 28v24c0 20-15 31-34 38C41 83 26 72 26 52V28z" fill="rgba(169,208,255,.12)" stroke="#fff" strokeWidth="3" strokeLinejoin="round" /><path className="draw-path late" d="m45 52 11 11 20-23" fill={S} stroke="#a9d0ff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Live = () => <svg viewBox="0 0 160 60" className="w-full max-w-[9.5rem]" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <circle key={i} className="qdot" style={{ ["--k" as string]: i }} cx={14 + i * 24} cy="30" r="9" fill="rgba(255,255,255,.75)" />)}<g className="you-dot"><circle cx="134" cy="30" r="11" fill="#a9d0ff" /><circle cx="134" cy="30" r="11" fill="none" stroke="#a9d0ff" className="you-ring" /></g><text x="80" y="56" fontSize="9" fill="#a9d0ff" textAnchor="middle">You move up as others are called</text></svg>;
const Alert = () => <div className="relative grid size-20 place-items-center"><span className="pulse-ring absolute inset-0 rounded-full !border-sky-200/70" /><span className="pulse-ring pulse-ring-2 absolute inset-0 rounded-full !border-sky-200/70" /><span className="relative grid size-14 place-items-center rounded-full bg-white/15 ring-1 ring-white/30"><BellRing className="bell text-white" /></span></div>;
const Devices = () => <svg viewBox="0 0 150 80" className="w-full max-w-[9.5rem]" aria-hidden="true" fill={S} stroke="#fff" strokeWidth="2.5" strokeLinejoin="round"><path className="sync-line" d="M34 52H46M84 44H96" stroke="#a9d0ff" strokeDasharray="3 4" /><g className="dev-pop" style={{ ['--k' as string]: 0 }}><rect x="8" y="26" width="26" height="46" rx="5" /><path d="m16 48 5 5 8-9" stroke="#a9d0ff" strokeLinecap="round" /></g><g className="dev-pop" style={{ ['--k' as string]: 1 }}><rect x="46" y="16" width="38" height="56" rx="5" /><path d="m58 46 6 6 10-11" stroke="#a9d0ff" strokeLinecap="round" /></g><g className="dev-pop" style={{ ['--k' as string]: 2 }}><rect x="96" y="22" width="46" height="34" rx="4" /><path d="M90 66h58" /><path d="m111 40 5 5 9-10" stroke="#a9d0ff" strokeLinecap="round" /></g></svg>;
const benefits = [
  { title: 'Private', detail: 'Only you can see your ticket and your place in line.', Art: Private },
  { title: 'Always up to date', detail: 'Your position refreshes on its own. No reloading.', Art: Live },
  { title: 'Sound and vibration', detail: 'You get an alert the moment you are called.', Art: Alert },
  { title: 'Works on any phone', detail: 'No app to download and no account to create.', Art: Devices },
];

export default function Home() {
  return <div className="min-h-screen overflow-x-clip">
    <ScrollProgress />
    <div className="hero hero-fit">
      <span className="aurora" aria-hidden="true" />
      <div className="tricolor" aria-hidden="true" />
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 pt-4 sm:px-10">
        <header className="rise flex items-center justify-between gap-4">
          <DostLogo height={40} />
          <nav aria-label="Main" className="flex items-center gap-1 text-sm font-semibold text-white/85">
            <a href="#samples" className="hidden rounded-full px-4 py-2 hover:bg-white/10 sm:inline-block">Samples we test</a>
            <a href="#why" className="hidden rounded-full px-4 py-2 hover:bg-white/10 sm:inline-block">Why use it</a>
            <Link href="/staff" className="glass ml-1 rounded-full px-4 py-2 text-white hover:bg-white/20">Staff login</Link>
          </nav>
        </header>
        <HeroShowcase />
      </div>
      <HeroWaves />
    </div>

    <div className="mx-auto max-w-6xl px-5 pb-10 sm:px-10">
      <Reveal className="relative z-10 mt-14">
        <div id="check-in" className="scroll-mt-6 rounded-3xl border border-teal-100 bg-white p-6 shadow-2xl shadow-teal-900/10 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-[1fr_16rem] lg:items-center">
            <IntakePortal />
            <div className="hidden lg:block"><LabFlask /></div>
          </div>
        </div>
      </Reveal>

      <section id="samples" aria-labelledby="samples-heading" className="mt-24 scroll-mt-6">
        <Reveal><p className="text-xs font-bold uppercase tracking-[.2em] text-teal-700">What we test</p>
          <h2 id="samples-heading" className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">Samples we accept</h2>
          <p className="mt-2 text-sm text-slate-500">Pick a type to see what it covers.</p></Reveal>
        <Reveal className="mt-8"><SampleShowcase /></Reveal>
        <p className="mt-5 text-xs font-medium text-slate-500">{sampleCategories.length} sample categories · One receiving counter</p>
      </section>
    </div>

    <section id="why" aria-labelledby="why-heading" className="hero relative mt-24 ml-[calc(50%-50vw)] w-screen scroll-mt-0 pt-32 text-white">
      <div className="absolute inset-x-0 top-0 h-24 rotate-180"><HeroWaves /></div>
      <div className="mx-auto max-w-6xl px-5 sm:px-10">
        <Reveal><p className="text-xs font-bold uppercase tracking-[.2em] text-sky-200">Why use it</p>
          <h2 id="why-heading" className="mt-2 max-w-xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Simple, private, and always up to date</h2></Reveal>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map(({ title, detail, Art }, i) => <Reveal key={title} delay={i * 90} className="h-full">
            <div className="why-card glass h-full rounded-3xl border border-white/15 p-6">
              <div className="grid h-28 place-items-center rounded-2xl bg-white/5"><Art /></div>
              <h3 className="mt-5 text-lg font-bold text-white">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-white/70">{detail}</p>
            </div>
          </Reveal>)}
        </div>

        <Reveal className="mt-12"><div className="glass flex items-start gap-4 rounded-2xl border border-white/15 p-5 text-sm leading-relaxed text-white/80"><ShieldCheck className="shrink-0 text-sky-200" aria-hidden="true" /><p>Private tickets and login-free client check-in are planned. Live intake will open only after security checks and operational approvals.</p></div></Reveal>

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 py-8 text-xs text-white/70">
          <span className="flex items-center gap-3"><DostLogo height={30} />{laboratory.organization} · RSTL</span>
          <Link href="/staff/login" className="inline-flex items-center gap-2 font-semibold text-white hover:gap-3">Reception workspace <ArrowRight size={14} aria-hidden="true" /></Link>
        </footer>
      </div>
    </section>
  </div>;
}
