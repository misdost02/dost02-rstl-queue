'use client';
import { useState } from 'react';
import { ArrowRight, Droplets, Leaf, Utensils } from 'lucide-react';

const WAVE = `M0 12${'q15 -12 30 0 t30 0 '.repeat(8)}V140H0z`;

const items = [
  { id: 'water', title: 'Water', detail: 'Potable water and wastewater', tags: ['Potable water', 'Wastewater'], Icon: Droplets },
  { id: 'food', title: 'Food & Feeds', detail: 'Raw food, processed food and Feeds', tags: ['Raw food', 'Processed food', 'Feeds'], Icon: Utensils },
  { id: 'plant', title: 'Plant extract', detail: 'Chemical and microbiological testing', tags: ['Plant extract', 'Chemical tests', 'Microbiological tests'], Icon: Leaf },
] as const;

function WaterScene() {
  return (
    <svg viewBox="0 0 300 260" className="scene-in h-full max-h-72 w-full" aria-hidden="true">
      <defs><clipPath id="beaker"><path d="M92 50V200a20 20 0 0 0 20 20H188a20 20 0 0 0 20-20V50z" /></clipPath></defs>
      <g clipPath="url(#beaker)"><g className="liquid-rise"><g transform="translate(60 110)"><g className="liq-wave"><path d={WAVE} fill="rgba(140,200,255,.55)" /></g></g>
        {[[125, 190, 0], [160, 200, 1.1], [182, 180, 2.2], [140, 170, 1.7]].map(([x, y, d], i) => <circle key={i} className="bub-up" cx={x} cy={y} r={4 + (i % 2) * 2} fill="rgba(255,255,255,.7)" style={{ animationDelay: `${d}s` }} />)}</g></g>
      <path d="M92 50V200a20 20 0 0 0 20 20H188a20 20 0 0 0 20-20V50" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <path d="M84 50H216" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      {[120, 145, 170].map((y) => <path key={y} d={`M92 ${y}h14`} stroke="rgba(255,255,255,.6)" strokeWidth="2" />)}
      <path className="drop-fall" d="M150 20c-9 14-13 20-13 27a13 13 0 0 0 26 0c0-7-4-13-13-27z" fill="#a9d0ff" />
    </svg>
  );
}

function FoodScene() {
  const dots = [[118, 105], [160, 92], [186, 128], [140, 148], [112, 150], [170, 165], [150, 120]];
  return (
    <svg viewBox="0 0 300 260" className="scene-in h-full max-h-72 w-full" aria-hidden="true">
      <circle cx="150" cy="130" r="92" fill="rgba(255,255,255,.07)" stroke="#fff" strokeWidth="4" />
      <circle cx="150" cy="130" r="76" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="2" strokeDasharray="3 7" />
      {dots.map(([x, y], i) => <circle key={i} className="colony" style={{ ['--k' as string]: i }} cx={x} cy={y} r={5 + (i % 3) * 2} fill={i % 2 ? '#a9d0ff' : '#fff'} />)}
      <g className="radar"><path d="M150 130 150 54A76 76 0 0 1 216 92z" fill="rgba(169,208,255,.25)" /><path d="M150 130V54" stroke="#a9d0ff" strokeWidth="2" /></g>
    </svg>
  );
}

function PlantScene() {
  return (
    <svg viewBox="0 0 300 260" className="scene-in h-full max-h-72 w-full" aria-hidden="true">
      <path className="fade-in-late" d="M150 226C78 206 66 124 150 38c84 86 72 168 0 188z" fill="rgba(169,208,255,.18)" />
      <path className="draw-path" pathLength={300} d="M150 226C78 206 66 124 150 38c84 86 72 168 0 188z" fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
      <path className="draw-path late" pathLength={300} d="M150 236V70M150 190l-34-30M150 158l-30-26M150 126l-22-20M150 190l34-30M150 158l30-26M150 126l22-20" fill="none" stroke="#a9d0ff" strokeWidth="3" strokeLinecap="round" />
      {[[70, 70], [235, 90], [225, 200]].map(([x, y], i) => <circle key={i} className="colony" style={{ ['--k' as string]: i + 4 }} cx={x} cy={y} r="6" fill="#a9d0ff" />)}
    </svg>
  );
}

/** Pick a sample type on the left; the stage on the right plays a short scene for it. */
export function SampleShowcase() {
  const [active, setActive] = useState(0);
  const cur = items[active];
  return (
    <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]" role="group" aria-label="Sample types we accept">
      <ul className="grid content-start gap-3">
        {items.map((it, i) => {
          const on = i === active;
          return (
            <li key={it.id}>
              <button type="button" aria-pressed={on} onClick={() => setActive(i)} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)}
                className={`group flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-500 ${on ? 'translate-x-1 border-teal-700 bg-white shadow-xl shadow-teal-900/15 md:translate-x-2' : 'border-slate-200 bg-white/60 hover:bg-white'}`}>
                <span className={`grid size-12 shrink-0 place-items-center rounded-xl transition-colors duration-500 ${on ? 'bg-teal-700 text-white' : 'bg-teal-50 text-teal-700'}`}><it.Icon aria-hidden="true" /></span>
                <span className="min-w-0 flex-1"><span className="block text-[11px] font-bold uppercase tracking-widest text-slate-400">0{i + 1}</span><span className="block text-lg font-extrabold leading-tight text-slate-900">{it.title}</span><span className="block text-sm text-slate-500">{it.detail}</span></span>
                <ArrowRight size={18} aria-hidden="true" className={`shrink-0 text-teal-700 transition-all duration-500 ${on ? 'translate-x-0 opacity-100' : '-translate-x-2 opacity-0'}`} />
              </button>
            </li>
          );
        })}
      </ul>

      <div className="hero relative overflow-hidden rounded-3xl p-6 text-white shadow-2xl shadow-teal-900/25 sm:p-8" aria-live="polite">
        <div key={cur.id} className="relative grid h-full min-h-[20rem] items-center gap-4 sm:grid-cols-2">
          <div>
            <p className="scene-in text-[11px] font-bold uppercase tracking-[.2em] text-sky-200">Sample type {active + 1} of {items.length}</p>
            <h3 className="scene-in mt-2 text-3xl font-extrabold tracking-tight text-white">{cur.title}</h3>
            <p className="scene-in mt-2 max-w-xs text-sm leading-relaxed text-white/75">{cur.detail}</p>
            <div className="mt-5 flex flex-wrap gap-2">{cur.tags.map((t, k) => <span key={t} className="dev-pop rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold" style={{ ['--k' as string]: k }}>{t}</span>)}</div>
          </div>
          <div className="h-56 sm:h-72">{cur.id === 'water' ? <WaterScene /> : cur.id === 'food' ? <FoodScene /> : <PlantScene />}</div>
        </div>
      </div>
    </div>
  );
}
