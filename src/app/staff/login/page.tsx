import Link from 'next/link';
import { LockKeyhole } from 'lucide-react';
import { LoginForm } from '@/components/staff/login-form';
import { DostLogo } from '@/components/brand/dost-logo';
import { isSupabaseConfigured } from '@/lib/supabase/environment';
export const dynamic = 'force-dynamic';
export default async function StaffLogin({ searchParams }: { searchParams: Promise<{ access?: string }> }) {
  const denied = (await searchParams).access === 'denied';
  return <div className="hero grid min-h-screen place-items-center px-5 py-12"><main id="main" className="w-full max-w-md rounded-3xl bg-white p-8 text-slate-900 shadow-2xl shadow-black/30 sm:p-10">
    <div className="flex items-center justify-between"><DostLogo height={44} bare/><span className="grid size-11 place-items-center rounded-2xl bg-teal-50 text-teal-700"><LockKeyhole size={22} aria-hidden="true"/></span></div>
    <p className="mt-8 text-xs font-bold uppercase tracking-[.2em] text-teal-700">DOST Region II · Reception</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight">Welcome back</h1><p className="mt-3 leading-relaxed text-slate-600">Sign in with your approved laboratory staff account.</p>
    {denied && <p role="alert" className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Your account does not have active staff access. Ask the laboratory administrator to review your membership.</p>}
    {isSupabaseConfigured() ? <LoginForm/> : <section className="mt-7 rounded-2xl border border-amber-200 bg-amber-50 p-5"><h2 className="font-bold">Staff sign-in is not configured</h2><p className="mt-2 text-sm leading-relaxed">Connect this application environment to the approved local/test Supabase instance first. No credentials are collected here while configuration is missing.</p></section>}
    <Link href="/" className="mt-8 inline-block py-3 text-sm font-semibold text-teal-800">← Back to sample intake</Link></main></div>;
}
