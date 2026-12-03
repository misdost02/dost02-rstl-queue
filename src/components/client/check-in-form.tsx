'use client';
import { useState } from 'react';
import { sampleCategories } from '@/lib/config';
import { normalizePhone, validateIntake } from '@/lib/intake/validation';
import { preparationReminders } from '@/lib/intake/preparation';
import type { AnalysisService, Category, IntakeInput } from '@/lib/intake/types';
const money = (fee: number) => new Intl.NumberFormat('en-PH',{ style:'currency',currency:'PHP' }).format(fee);
export function CheckInForm({ services, demo, submit }: { services: AnalysisService[]; demo: boolean; submit: (input: IntakeInput) => Promise<void> }) {
  const [category,setCategory]=useState<Category>('POTABLE_WATER');
  const [selected,setSelected]=useState<string[]>([]);
  const [error,setError]=useState(''); const [pending,setPending]=useState(false);
  const available=services.filter(s=>s.categories.includes(category));
  const reminders=preparationReminders(category,services.filter(s=>selected.includes(s.id)).map(s=>s.family));
  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (pending) return;
    const form=new FormData(event.currentTarget);
    const input: IntakeInput={ clientName:String(form.get('client_name')??''), companyName:String(form.get('company_name')??''),phone:normalizePhone(String(form.get('phone')??'')),category,sampleCount:Number(form.get('sample_count')),serviceIds:selected,urgency:form.get('urgency')==='on' };
    const message=validateIntake(input,services); if(message) {setError(message); return;}
    setError('');setPending(true);
    try {await submit(input);} catch(e) {setError(e instanceof Error?e.message:'Check-in could not be completed. Retry or ask staff for help.');} finally {setPending(false);}
  }
  const field='mt-2 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 py-3';
  return <form onSubmit={onSubmit} className="mt-7 space-y-6">
    {demo && <p className="rounded-xl bg-teal-50 p-4 text-sm text-teal-950">Demo uses fixed synthetic contact details. Nothing is sent to Supabase or saved in browser storage. The analyses below are a demonstration subset, not the full catalog.</p>}
    <fieldset disabled={pending} className="space-y-5 disabled:opacity-60"><legend className="mb-4 text-lg font-bold">Client details</legend>
      <label className="block text-sm font-semibold">Client name <span className="text-red-700">*</span><input name="client_name" autoComplete={demo?'off':'name'} required maxLength={150} readOnly={demo} defaultValue={demo?'Demo Client — synthetic':''} className={field}/></label>
      <label className="block text-sm font-semibold">Company / organization <span className="font-normal text-slate-500">(optional)</span><input name="company_name" autoComplete={demo?'off':'organization'} maxLength={200} readOnly={demo} defaultValue={demo?'Demonstration only':''} className={field}/></label>
      <label className="block text-sm font-semibold">Contact number <span className="text-red-700">*</span><input name="phone" type="tel" autoComplete={demo?'off':'tel'} required maxLength={32} readOnly={demo} defaultValue={demo?'09000000000':''} className={field}/></label>
      <label className="block text-sm font-semibold">Sample category<select value={category} onChange={e=>{setCategory(e.target.value as Category);setSelected([]);setError('');}} className={field}>{sampleCategories.map(c=><option key={c.code} value={c.code}>{c.label}</option>)}</select></label>
      <label className="block text-sm font-semibold">Number of samples<input name="sample_count" type="number" inputMode="numeric" min={1} max={2147483647} step={1} defaultValue={1} required className={field}/></label>
    </fieldset>
    <fieldset disabled={pending}><legend className="text-lg font-bold">Requested analyses</legend><p className="mt-2 text-sm text-slate-600">Select all that apply. Fees are for reference only—not a quotation or payable total.</p>
      <div className="mt-4 space-y-3">{available.map(s=><label key={s.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-4"><input type="checkbox" checked={selected.includes(s.id)} onChange={e=>setSelected(old=>e.target.checked?[...old,s.id]:old.filter(id=>id!==s.id))} className="mt-1 size-5 shrink-0 accent-teal-700"/><span className="flex-1"><span className="block text-sm font-bold">{s.name}</span><span className="mt-1 block text-xs text-slate-500">{s.method}</span>{s.reference_fee_php!==null&&<span className="mt-2 block text-sm font-semibold text-teal-800">{money(s.reference_fee_php)}</span>}</span></label>)}{!available.length&&<p className="rounded-xl bg-amber-50 p-4 text-sm">No approved online services are available for this category. Please ask staff at the Counter.</p>}</div>
      <label className="mt-5 flex items-start gap-3 rounded-xl bg-amber-50 p-4"><input name="urgency" type="checkbox" className="mt-1 size-5 shrink-0 accent-teal-700"/><span className="text-sm"><strong>Urgent / perishable sample</strong><span className="mt-1 block text-slate-600">Flags your ticket for staff review. Priority is not automatic.</span></span></label>
    </fieldset>
    <section className="rounded-xl border border-teal-100 bg-teal-50 p-5"><h3 className="font-bold">Before intake</h3><ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed">{reminders.map(r=><li key={r}>{r}</li>)}</ul></section>
    {!demo&&<p className="text-xs text-slate-600">Use the approved laboratory privacy notice provided at check-in. A ticket is not confirmation that samples have been accepted.</p>}
    {error&&<p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-900">{error}</p>}
    <button type="submit" disabled={pending||!available.length} className="min-h-12 w-full rounded-xl bg-teal-700 px-5 py-4 font-bold text-white hover:bg-teal-800 disabled:opacity-50">{pending?'Preparing your ticket…':demo?'Create demo ticket':'Join intake queue'}</button>
  </form>;
}
