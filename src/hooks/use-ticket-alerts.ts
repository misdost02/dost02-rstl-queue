'use client';
import { useEffect, useRef, useState } from 'react';
import { callKey } from '@/lib/alerts/call-state';
import { DeviceAlert } from '@/lib/alerts/device-alert';
import type { ClientTicket } from '@/lib/intake/types';
export function useTicketAlerts(ticket: ClientTicket) {
  const controller=useRef<DeviceAlert|null>(null);
  const mounted=useRef(false);
  const [enabled,setEnabled]=useState(false);
  const [error,setError]=useState('');
  const [acknowledged,setAcknowledged]=useState<string|null>(null);
  const key=callKey(ticket);
  const currentKey=useRef(key);
  useEffect(()=>{currentKey.current=key;},[key]);
  useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;void controller.current?.dispose().catch(()=>{});};},[]);
  useEffect(()=>{
    if(!enabled||!key||acknowledged===key) return;
    controller.current?.start();
    return ()=>controller.current?.stop();
  },[enabled,key,acknowledged]);
  async function enable() {
    setError('');
    try {controller.current??=new DeviceAlert();await controller.current.enable();
      if(!mounted.current){await controller.current.dispose();return;}
      setEnabled(true);
      // If already called, repeat effect behavior even when re-enabling an existing controller.
      if(currentKey.current&&acknowledged!==currentKey.current) controller.current.start();
    } catch(e) {if(mounted.current)setError(e instanceof Error?e.message:'Unable to enable sound. Keep this ticket visible and listen for your number.');}
  }
  function acknowledge(){setAcknowledged(currentKey.current);controller.current?.stop();}
  function silence(){controller.current?.stop();setEnabled(false);}
  return {enabled,error,enable,acknowledge,silence,acknowledged:!!key&&acknowledged===key};
}
