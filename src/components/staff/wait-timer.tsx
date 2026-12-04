'use client';
import { useEffect, useState } from 'react';
import { elapsedDuration } from '@/lib/staff/queue';
export function WaitTimer({ createdAt, calledAt }: { createdAt:string; calledAt:string|null }) {
  const [now,setNow]=useState<number|null>(null);
  useEffect(()=>{const tick=()=>setNow(Date.now());const first=setTimeout(tick,0);const timer=setInterval(tick,1000);return()=>{clearTimeout(first);clearInterval(timer);};},[]);
  return <p className="mt-2 text-xs tabular-nums text-slate-600">{calledAt?'Wait to latest call':'Elapsed since check-in'}: {calledAt?elapsedDuration(createdAt,new Date(calledAt).getTime()):now===null?'Calculating…':elapsedDuration(createdAt,now)}</p>;
}
