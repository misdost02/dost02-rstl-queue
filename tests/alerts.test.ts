import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { DeviceAlert, vibrationPattern } from '../src/lib/alerts/device-alert';
import { callKey, acceptTicketSnapshot } from '../src/lib/alerts/call-state';
import { readPrivateTicket } from '../src/lib/alerts/private-ticket';
import { makeDemoTicket } from '../src/lib/intake/demo';
const ticket=makeDemoTicket({clientName:'Synthetic',companyName:'',phone:'09000000000',category:'FEEDS',sampleCount:1,serviceIds:[],urgency:false});
describe('call acknowledgment and snapshot rules',()=>{
  it('does not alert for waiting, held, received, or no-show states',()=>{for(const status of ['WAITING','HOLD','RECEIVED','NO_SHOW'] as const)expect(callKey({...ticket,status})).toBe(null);});
  it('deduplicates repeated snapshots but gives recalls a fresh acknowledgment key',()=>{const called={...ticket,status:'CALLED' as const,called_at:'2026-12-03T00:00:00Z',row_version:2};expect(callKey(called)).toBe(callKey({...called}));expect(callKey({...called,row_version:3})).not.toBe(callKey(called));});
  it('rejects foreign and older snapshots',()=>{expect(acceptTicketSnapshot({...ticket,row_version:4},{...ticket,row_version:3})).toBe(false);expect(acceptTicketSnapshot(ticket,{...ticket,id:'other'})).toBe(false);expect(acceptTicketSnapshot(ticket,{...ticket,row_version:2})).toBe(true);});
});
describe('private revalidation (mocked HTTP transport)',()=>{
  function client(anonymous=true,owner='owner-a',authError=false) {
    const single=vi.fn(async()=>({data:ticket,error:null}));const eq=vi.fn();eq.mockReturnValue({eq,single});
    const select=vi.fn(()=>({eq}));const from=vi.fn(()=>({select}));
    const c={auth:{getUser:vi.fn(async()=>({data:{user:{id:owner,is_anonymous:anonymous}},error:authError?{}:null}))},from} as unknown as SupabaseClient;
    return {c,eq,from,single};
  }
  it('fetches a verified owner and exact ticket, not an event body or full queue',async()=>{const {c,eq,from}=client();const result=await readPrivateTicket(c,ticket.id,null);expect(result?.owner).toBe('owner-a');expect(from).toHaveBeenCalledWith('intake_tickets');expect(eq.mock.calls).toEqual([['id',ticket.id],['client_user_id','owner-a']]);});
  it('drops a changed identity before issuing the data query',async()=>{const {c,from}=client(true,'owner-b');expect(await readPrivateTicket(c,ticket.id,'owner-a')).toBe(null);expect(from).not.toHaveBeenCalled();});
  it('never reads client tickets using a staff session',async()=>{const {c,from}=client(false);expect(await readPrivateTicket(c,ticket.id,null)).toBe(null);expect(from).not.toHaveBeenCalled();});
  it('fails closed on identity verification errors',async()=>{const {c,from}=client(true,'owner-a',true);await expect(readPrivateTicket(c,ticket.id,null)).rejects.toThrow(/verification/);expect(from).not.toHaveBeenCalled();});
});
describe('device alert lifecycle (mocked browser APIs)',()=>{
  const vibrate=vi.fn();const frequencies:number[]=[];
  const oscillatorStop=vi.fn(),close=vi.fn(),resume=vi.fn();
  class FakeAudioContext {
    state='suspended';currentTime=0;destination={};
    async resume(){resume();this.state='running';}
    async close(){close();this.state='closed';}
    createGain(){return {gain:{setValueAtTime:vi.fn(),linearRampToValueAtTime:vi.fn(),exponentialRampToValueAtTime:vi.fn()},connect:vi.fn(),disconnect:vi.fn()};}
    createOscillator(){const node={type:'sine',frequency:{value:0},onended:null,connect:vi.fn(),disconnect:vi.fn(),start:()=>{frequencies.push(node.frequency.value);},stop:oscillatorStop};return node;}
  }
  beforeEach(()=>{vi.useFakeTimers();vi.clearAllMocks();frequencies.length=0;vi.stubGlobal('window',{AudioContext:FakeAudioContext});vi.stubGlobal('navigator',{vibrate});vi.stubGlobal('document',{visibilityState:'visible'});});
  afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();});
  it('requires an explicit enable before sound and previews the four-note chime',async()=>{const alert=new DeviceAlert();alert.start();expect(frequencies).toHaveLength(0);await alert.enable();expect(resume).toHaveBeenCalled();expect(frequencies.slice(-4)).toEqual([740,988,740,1175]);await alert.dispose();});
  it('repeats at a bounded interval and stops timers/vibration on acknowledgment cleanup',async()=>{const alert=new DeviceAlert();await alert.enable();alert.start();const before=frequencies.length;vi.advanceTimersByTime(4000);expect(frequencies.length).toBe(before+4);expect(vibrate).toHaveBeenCalledWith(vibrationPattern);alert.stop();const stopped=frequencies.length;vi.advanceTimersByTime(12000);expect(frequencies.length).toBe(stopped);expect(vibrate).toHaveBeenLastCalledWith(0);await alert.dispose();expect(close).toHaveBeenCalledTimes(1);});
  it('does not stack repeating loops on repeated starts',async()=>{const alert=new DeviceAlert();await alert.enable();alert.start();alert.start();expect(vi.getTimerCount()).toBe(1);await alert.dispose();expect(vi.getTimerCount()).toBe(0);});
  it('does not emit a new signal while hidden',async()=>{const alert=new DeviceAlert();await alert.enable();alert.start();vi.stubGlobal('document',{visibilityState:'hidden'});const before=frequencies.length;vi.advanceTimersByTime(8000);expect(frequencies.length).toBe(before);await alert.dispose();});
  it('reports unavailable audio without throwing away visual fallback',async()=>{vi.stubGlobal('window',{});const alert=new DeviceAlert();await expect(alert.enable()).rejects.toThrow(/not supported/);await alert.dispose();});
});
