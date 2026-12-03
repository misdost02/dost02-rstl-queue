'use client';
import { useEffect, useState } from 'react';
export type WakeStatus = 'requesting'|'awake'|'unavailable'|'released'|'inactive';
export function useScreenAwake(active: boolean) {
  const [status,setStatus]=useState<WakeStatus>('inactive');
  useEffect(()=>{
    let disposed=false, lock: WakeLockSentinel|null=null, requesting=false;
    async function request() {
      if(!active||disposed||document.visibilityState!=='visible'||requesting||lock&&!lock.released) return;
      if(!('wakeLock' in navigator)){setStatus('unavailable');return;}
      requesting=true;setStatus('requesting');
      try {
        const acquired=await navigator.wakeLock.request('screen');
        if(disposed||document.visibilityState!=='visible'){await acquired.release();return;}
        lock=acquired;setStatus('awake');
        acquired.addEventListener('release',()=>{if(!disposed&&lock===acquired){lock=null;setStatus('released');}});
      }catch{if(!disposed)setStatus('unavailable');}finally{requesting=false;}
    }
    function visibility(){if(document.visibilityState==='visible')void request();}
    if(active) void request();
    document.addEventListener('visibilitychange',visibility);
    return ()=>{disposed=true;document.removeEventListener('visibilitychange',visibility);if(lock&&!lock.released)void lock.release().catch(()=>{});};
  },[active]);
  return active?status:'inactive';
}
