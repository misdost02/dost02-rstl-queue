'use client';
import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { authorizedStaff } from '@/lib/auth/authorization';
export function LiveRefresh() {
  const router=useRouter();const [status,setStatus]=useState('Connecting');const [pending,startTransition]=useTransition();
  useEffect(()=>{
    const client=createClient();let disposed=false,running=false;let debounce:ReturnType<typeof setTimeout>|undefined;
    async function refresh() {
      if(disposed||running||document.visibilityState!=='visible'||!navigator.onLine)return;
      running=true;
      try {
        const {data:{user},error}=await client.auth.getUser();
        if(disposed)return;
        // A failed network request is not proof of sign-out. Preserve the loaded
        // reconciliation panel during an outage instead of navigating away.
        if(error){setStatus('Connection interrupted — retrying');return;}
        if(!user){router.replace('/staff/login');router.refresh();return;}
        const {data:membership,error:membershipError}=await client.from('staff_members').select('user_id,role,active').eq('user_id',user.id).maybeSingle();
        if(disposed)return;
        if(membershipError) {setStatus('Connection interrupted — retrying');return;}
        if(!authorizedStaff(user,membership)){router.replace('/staff/login?access=denied');router.refresh();return;}
        startTransition(()=>router.refresh());
      } catch {if(!disposed)setStatus('Connection interrupted — retrying');}finally{running=false;}
    }
    function schedule(){if(debounce)clearTimeout(debounce);debounce=setTimeout(()=>void refresh(),300);}
    const channel=client.channel('staff-queue-refresh').on('postgres_changes',{event:'*',schema:'public',table:'intake_tickets'},schedule)
      .subscribe(state=>{if(disposed)return;setStatus(state==='SUBSCRIBED'?'Live channel connected · 15s safety refresh':'Polling fallback · every 15s');if(state==='SUBSCRIBED')schedule();});
    const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{if(!disposed&&(!session||session.user.is_anonymous!==false)){router.replace('/staff/login');router.refresh();}});
    const timer=setInterval(()=>void refresh(),15000);
    const visible=()=>{if(document.visibilityState==='visible')schedule();};
    window.addEventListener('online',visible);window.addEventListener('focus',visible);document.addEventListener('visibilitychange',visible);
    return()=>{disposed=true;clearInterval(timer);if(debounce)clearTimeout(debounce);subscription.unsubscribe();void client.removeChannel(channel);window.removeEventListener('online',visible);window.removeEventListener('focus',visible);document.removeEventListener('visibilitychange',visible);};
  },[router]);
  const live=status.startsWith('Live'),short=live?'Live':status.startsWith('Polling')?'Updates every 15s':status.startsWith('Connection')?'Reconnecting…':'Connecting…';
  return <div className="flex flex-wrap items-center gap-3"><span role="status" title={status} className="flex items-center gap-2 text-xs font-bold text-slate-600"><span className={`size-2.5 rounded-full ${live?'live-dot bg-emerald-500':'bg-amber-500'}`} aria-hidden="true"/>{short}</span><button onClick={()=>startTransition(()=>router.refresh())} disabled={pending} className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-white disabled:opacity-60"><RefreshCw size={16} className={pending?'motion-safe:animate-spin':''} aria-hidden="true"/>Refresh queue</button></div>;
}
