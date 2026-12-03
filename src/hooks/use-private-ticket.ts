'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { type ClientTicket } from '@/lib/intake/types';
import { readPrivateTicket } from '@/lib/alerts/private-ticket';
import { acceptTicketSnapshot } from '@/lib/alerts/call-state';
export type LiveStatus = 'demo'|'connecting'|'live'|'fallback'|'offline';
// Payloads are signals ONLY. Never render an event body or trust a channel filter as authorization.
export function usePrivateTicket(ticketId: string|null, demo: boolean, update: React.Dispatch<React.SetStateAction<ClientTicket|null>>, lostIdentity: () => void) {
  const [status,setStatus]=useState<LiveStatus>(demo?'demo':'connecting');
  useEffect(()=>{
    if(demo||!ticketId) return;
    const client=createClient();let disposed=false,connected=false,loading=false,queued=false;
    let channel: ReturnType<typeof client.channel>|null=null;
    let owner: string|null=null;
    async function sync() {
      if(disposed||document.visibilityState!=='visible')return;
      if(loading){queued=true;return;}loading=true;
      try {
        const result=await readPrivateTicket(client,ticketId!,owner);
        if(disposed)return;
        if(!result){lostIdentity();return;}
        owner=result.owner;
        const next=result.ticket;
        update(current=>current&&acceptTicketSnapshot(current,next)?next:current);
        setStatus(connected?'live':'fallback');
      }catch{if(!disposed)setStatus('offline');}finally{loading=false;if(queued&&!disposed){queued=false;void sync();}}
    }
    const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{
      // Do not await Auth methods inside this callback (avoids auth-lock deadlock).
      if(!disposed&&(!session||session.user.is_anonymous!==true||(owner&&session.user.id!==owner)))lostIdentity();
    });
    channel=client.channel(`private-ticket-${ticketId}`).on('postgres_changes',{
      event:'UPDATE',schema:'public',table:'intake_tickets',filter:`id=eq.${ticketId}`,
    },()=>{void sync();}).subscribe((state)=>{
      if(disposed)return;
      connected=state==='SUBSCRIBED';setStatus(connected?'live':'fallback');
      if(connected)void sync();
    });
    void sync();
    const interval=setInterval(()=>{void sync();},30000);
    const visible=()=>{if(document.visibilityState==='visible')void sync();};
    window.addEventListener('online',visible);window.addEventListener('focus',visible);document.addEventListener('visibilitychange',visible);
    return ()=>{disposed=true;clearInterval(interval);subscription.unsubscribe();window.removeEventListener('online',visible);window.removeEventListener('focus',visible);document.removeEventListener('visibilitychange',visible);if(channel)void client.removeChannel(channel);};
  },[ticketId,demo,update,lostIdentity]);
  return demo?'demo':status;
}
