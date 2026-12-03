import Link from 'next/link';
import { LockKeyhole } from 'lucide-react';
import { LoginForm } from '@/components/staff/login-form';
import { isSupabaseConfigured } from '@/lib/supabase/environment';
export const dynamic = 'force-dynamic';
export default async function StaffLogin({ searchParams }: { searchParams: Promise<{ access?: string }> }) {
  const denied = (await searchParams).access === 'denied';
  return <main id="main" className="mx-auto max-w-lg px-6 py-16"><LockKeyhole className="text-teal-700" size={36} aria-hidden="true"/><p className="mt-6 text-xs font-bold tracking-widest text-teal-800">DOST REGION II · RECEPTION</p><h1 className="mt-3 text-3xl font-bold">Welcome back</h1><p className="mt-3 leading-relaxed text-slate-600">Sign in with your approved laboratory staff account.</p>
    {denied && <p role="alert" className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Your account does not have active staff access. Ask the laboratory administrator to review your membership.</p>}
    {isSupabaseConfigured() ? <LoginForm/> : <section className="mt-7 rounded-xl border border-amber-200 bg-amber-50 p-5"><h2 className="font-bold">Staff sign-in is not configured</h2><p className="mt-2 text-sm leading-relaxed">Connect this application environment to the approved local/test Supabase instance first. No credentials are collected here while configuration is missing.</p></section>}
    <Link href="/" className="mt-8 inline-block py-3 text-sm font-semibold text-teal-800">← Back to sample intake</Link></main>;
}
