'use client';
import { useActionState } from 'react';
import { signIn } from '@/app/staff/actions';
export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, {});
  return <form action={action} className="mt-7 space-y-5">
    <div><label htmlFor="email" className="text-sm font-semibold">Staff email</label><input id="email" name="email" type="email" autoComplete="username" maxLength={254} required className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3"/></div>
    <div><label htmlFor="password" className="text-sm font-semibold">Password</label><input id="password" name="password" type="password" autoComplete="current-password" maxLength={1024} required className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3"/></div>
    {state.error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-900">{state.error}</p>}
    <button disabled={pending} className="min-h-12 w-full rounded-xl bg-teal-700 px-5 py-3 font-bold text-white hover:bg-teal-800 disabled:opacity-60">{pending ? 'Signing in…' : 'Sign in to reception'}</button>
    <p className="text-xs leading-relaxed text-slate-500">Authorized laboratory staff only. Use a dedicated staff browser profile; signing in replaces any client session in this browser. Do not enter credentials on an untrusted or shared device.</p>
  </form>;
}
