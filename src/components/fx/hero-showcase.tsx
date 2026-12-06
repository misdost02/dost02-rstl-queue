'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BellRing, CheckCircle2, Droplets, Leaf, Lock, Utensils } from 'lucide-react';

const STEPS = [
  { title: 'Check in on your phone', text: 'Pick your sample type and fill in a short form.' },
  { title: 'Get a private ticket', text: 'See your place in line, live on your screen.' },
  { title: 'Get called', text: 'We alert you with sound and vibration.' },
];
const DURATION = 4200;
const headline1 = ['Drop', 'off', 'your', 'samples'];
const headline2 = ['the', 'easy', 'way.'];

/** Left: clear words with a synced step list. Right: a 3D phone that walks through the same steps. Illustration only. */
export function HeroShowcase() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setTimeout(() => setActive((a) => (a + 1) % STEPS.length), DURATION);
    return () => clearTimeout(t);
  }, [active, paused]);

  function move(e: React.PointerEvent<HTMLDivElement>) {
    const el = stage.current;
    if (!el || e.pointerType === 'touch') return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--rx', `${(-y * 14).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${(x * 18).toFixed(2)}deg`);
    el.style.setProperty('--px', (x * 2).toFixed(3));
    el.style.setProperty('--py', (y * 2).toFixed(3));
  }
  function leave() {
    const el = stage.current;
    if (!el) return;
    ['--rx', '--ry'].forEach((k) => el.style.setProperty(k, '0deg'));
    ['--px', '--py'].forEach((k) => el.style.setProperty(k, '0'));
    setPaused(false);
  }

  return (
    <main id="main" className="grid flex-1 items-center gap-6 pb-24 pt-2 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
      <div>
        <p className="rise glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold text-white/90"><span className="size-2 rounded-full bg-sky-300" />DOST Region II · Sample drop-off</p>
        <h1 className="mt-3 text-[clamp(1.9rem,4.6vh+1.5vw,4rem)] font-extrabold leading-[1.04] tracking-tight" aria-label="Drop off your samples the easy way.">
          <span className="block" aria-hidden="true">{headline1.map((w, i) => <span key={i} className="word mr-[.25em]" style={{ ['--i' as string]: i }}>{w}</span>)}</span>
          <span className="block" aria-hidden="true">{headline2.map((w, i) => <span key={i} className="word gradient-text mr-[.25em]" style={{ ['--i' as string]: i + 4 }}>{w}</span>)}</span>
        </h1>
        <p className="rise rise-3 mt-4 max-w-lg text-base leading-relaxed text-white/75 [@media(max-height:700px)]:hidden">Check in on your phone, get a ticket, and we will tell you when it is your turn at the Counter. No more standing in line.</p>

        <ol className="rise rise-3 mt-5 grid max-w-md gap-2">
          {STEPS.map((s, i) => {
            const on = i === active;
            return (
              <li key={s.title}>
                <button type="button" onClick={() => setActive(i)} aria-current={on ? 'step' : undefined}
                  className={`relative flex w-full items-center gap-3 overflow-hidden rounded-2xl border px-3.5 py-2.5 text-left transition-all duration-500 ${on ? 'border-white bg-white text-slate-900 shadow-xl shadow-black/25' : 'border-white/15 bg-white/5 text-white/80 hover:bg-white/10'}`}>
                  <span className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-black transition-colors duration-500 ${on ? 'bg-teal-700 text-white' : 'bg-white/15 text-white'}`}>{i + 1}</span>
                  <span className="min-w-0"><span className="block text-sm font-extrabold leading-tight">{s.title}</span><span className={`block text-xs leading-snug ${on ? 'text-slate-500' : 'text-white/55'} [@media(max-height:760px)]:hidden`}>{s.text}</span></span>
                  {on && <span key={`${active}-${paused}`} className="step-timer absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-teal-700 to-sky-400" style={{ animationDuration: `${DURATION}ms`, animationPlayState: paused ? 'paused' : 'running' }} aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ol>

        <div className="rise rise-3 mt-5 flex flex-wrap gap-3">
          <a href="#check-in" className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-7 py-3 font-bold text-teal-800 shadow-xl shadow-black/30 hover:bg-teal-50">Check in <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" aria-hidden="true" /></a>
          <Link href="/demo" className="glass inline-flex min-h-12 items-center rounded-full px-6 py-3 font-semibold text-white hover:bg-white/20">Try the demo</Link>
        </div>
      </div>

      <div ref={stage} onPointerMove={move} onPointerEnter={() => setPaused(true)} onPointerLeave={leave} className="hero-stage relative mx-auto hidden place-items-center md:grid" aria-hidden="true">
        <svg viewBox="0 0 400 400" className="absolute size-[30rem] max-w-none text-white/25"><circle cx="200" cy="200" r="190" fill="none" stroke="currentColor" strokeDasharray="2 9" /><circle cx="200" cy="200" r="140" fill="none" stroke="currentColor" /></svg>
        <span className="absolute size-72 rounded-full bg-sky-400/40 blur-3xl" />

        <div className="phone-3d relative w-[16.5rem] rounded-[2.6rem] bg-slate-950 p-2.5 shadow-2xl shadow-black/60 ring-1 ring-white/25">
          <div className="relative h-[28rem] overflow-hidden rounded-[2.1rem] bg-slate-50 text-slate-900">
            <div className="absolute left-1/2 top-2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-slate-950" />
            <div key={active} className="phone-screen absolute inset-0 px-4 pb-6 pt-10">
              {active === 0 && <FormScreen />}
              {active === 1 && <TicketScreen />}
              {active === 2 && <CalledScreen />}
            </div>
            <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5">{STEPS.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all duration-500 ${i === active ? 'w-5 bg-teal-700' : 'w-1.5 bg-slate-300'}`} />)}</div>
          </div>
        </div>

        <span className="chip-par absolute -left-4 top-16" style={{ ['--depth' as string]: 28 }}><span className="glass-chip"><Droplets size={16} className="text-sky-600" />Water</span></span>
        <span className="chip-par absolute -right-2 top-28" style={{ ['--depth' as string]: 38 }}><span className="glass-chip"><Lock size={16} className="text-teal-700" />Private ticket</span></span>
        <span className="chip-par absolute -left-8 bottom-24" style={{ ['--depth' as string]: 20 }}><span className="glass-chip"><Utensils size={16} className="text-teal-700" />Food &amp; Feeds</span></span>
        <span className="chip-par absolute -right-6 bottom-12" style={{ ['--depth' as string]: 32 }}><span className="glass-chip"><Leaf size={16} className="text-emerald-600" />Plant extract</span></span>
      </div>
    </main>
  );
}

function FormScreen() {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-widest text-teal-700">Check-in</p>
      <p className="mt-1 text-xl font-extrabold">Your samples</p>
      {[['Name', 'w-3/4'], ['Company', 'w-2/3'], ['Contact', 'w-1/2']].map(([l, w], i) => (
        <div key={l} className="mt-3"><p className="text-[10px] font-semibold text-slate-500">{l}</p><div className="mt-1 h-8 rounded-lg border border-slate-200 bg-white px-2 py-2"><div className={`fill-bar h-full rounded bg-teal-100 ${w}`} style={{ animationDelay: `${0.3 + i * 0.5}s` }} /></div></div>
      ))}
      <p className="mt-4 text-[10px] font-semibold text-slate-500">Sample type</p>
      <div className="mt-1 flex flex-wrap gap-1.5">{['Water', 'Food', 'Plant'].map((c, i) => <span key={c} className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${i === 0 ? 'chip-pick border-teal-700 bg-teal-700 text-white' : 'border-slate-200 bg-white text-slate-600'}`}>{c}</span>)}</div>
      <div className="btn-pulse mt-5 rounded-xl bg-teal-700 py-2.5 text-center text-xs font-bold text-white">Get my ticket</div>
    </div>
  );
}

function TicketScreen() {
  return (
    <div className="text-center">
      <p className="text-[10px] font-bold uppercase tracking-widest text-teal-700">Your ticket</p>
      <div className="relative mx-auto mt-3 size-40">
        <svg viewBox="0 0 120 120" className="size-full -rotate-90"><circle cx="60" cy="60" r="52" fill="none" stroke="#dce8ff" strokeWidth="8" /><circle cx="60" cy="60" r="52" fill="none" stroke="#0f3a94" strokeWidth="8" strokeLinecap="round" className="ring-draw" /></svg>
        <div className="absolute inset-0 grid place-content-center"><p className="text-3xl font-black text-teal-800">W-014</p><p className="text-[10px] font-semibold text-slate-500">waiting</p></div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2"><div className="rounded-xl bg-white p-3 shadow-sm"><p className="text-xl font-extrabold text-teal-800">3</p><p className="text-[10px] font-semibold text-slate-500">ahead of you</p></div><div className="rounded-xl bg-white p-3 shadow-sm"><p className="text-xl font-extrabold text-teal-800">~12</p><p className="text-[10px] font-semibold text-slate-500">minutes</p></div></div>
      <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-700"><span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />Updating live</p>
    </div>
  );
}

function CalledScreen() {
  return (
    <div className="text-center">
      <div className="notif rounded-2xl bg-teal-800 p-3 text-left text-white shadow-xl shadow-teal-900/40">
        <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-teal-200"><BellRing size={12} className="bell" />Called</p>
        <p className="mt-1 text-sm font-bold">W-014, please go to the Counter</p>
      </div>
      <div className="relative mx-auto mt-10 grid size-32 place-items-center">
        <span className="pulse-ring absolute inset-0 rounded-full !border-teal-600" /><span className="pulse-ring pulse-ring-2 absolute inset-0 rounded-full !border-teal-600" />
        <span className="grid size-24 place-items-center rounded-full bg-gradient-to-br from-teal-600 to-teal-900 shadow-lg shadow-teal-900/40"><CheckCircle2 size={42} className="text-white" /></span>
      </div>
      <p className="mt-8 text-lg font-extrabold">It&apos;s your turn</p>
      <p className="mt-1 text-xs text-slate-500">Bring your samples to the Counter.</p>
    </div>
  );
}
