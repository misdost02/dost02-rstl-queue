import Link from 'next/link';
import { LockKeyhole } from 'lucide-react';
export default function StaffLogin() {
  return <main id="main" className="mx-auto max-w-lg px-6 py-20"><LockKeyhole className="text-teal-700" size={36} aria-hidden="true"/><p className="mt-6 text-xs font-bold tracking-widest text-teal-800">RECEPTION WORKSPACE</p><h1 className="mt-3 text-3xl font-bold">Staff access</h1><p className="mt-5 leading-relaxed text-slate-600">Staff sign-in is not enabled in this development scaffold. Authentication and explicit staff membership checks will be implemented and tested before any queue data is accessible.</p><p className="mt-5 rounded-xl border border-slate-200 bg-white p-4 text-sm">No credentials are collected on this page.</p><Link href="/" className="mt-8 inline-block rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800">Back to sample intake</Link></main>;
}
