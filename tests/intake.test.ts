import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { demoServices, makeDemoTicket } from '../src/lib/intake/demo';
import { normalizePhone, validateIntake } from '../src/lib/intake/validation';
import { preparationReminders } from '../src/lib/intake/preparation';
import { clearRequestToken, ensureAnonymousClient, getRequestToken } from '../src/lib/intake/session';
import type { IntakeInput } from '../src/lib/intake/types';
const input: IntakeInput={clientName:'Synthetic client',companyName:'',phone:'09171234567',category:'POTABLE_WATER',sampleCount:1,serviceIds:['demo-water-hpc'],urgency:false};
describe('client intake validation and preparation',()=>{
  it('normalizes PH local mobile numbers without assuming all numbers are mobile',()=>{expect(normalizePhone('0917 123 4567')).toBe('+639171234567');expect(normalizePhone('+63 (917) 123-4567')).toBe('+639171234567');expect(normalizePhone('078-123-4567')).toBe('0781234567');});
  it('accepts compatible services and rejects category changes/duplicates',()=>{expect(validateIntake(input,demoServices)).toBe(null);expect(validateIntake({...input,category:'FEEDS'},demoServices)).toMatch(/not available/);expect(validateIntake({...input,serviceIds:['demo-water-hpc','demo-water-hpc']},demoServices)).toMatch(/distinct/);});
  it('requires name, contact, positive whole sample count, and selected analyses',()=>{expect(validateIntake({...input,clientName:' '},demoServices)).toMatch(/name/);expect(validateIntake({...input,phone:''},demoServices)).toMatch(/contact/);for(const n of [0,-1,1.5,NaN,Infinity])expect(validateIntake({...input,sampleCount:n},demoServices)).toMatch(/whole number/);expect(validateIntake({...input,serviceIds:[]},demoServices)).toMatch(/Select/);});
  it('uses one three-target phytochemical service at the listed panel fee',()=>{const p=demoServices.filter(s=>s.family==='PHYTOCHEMICAL');expect(p).toHaveLength(1);expect(p[0].reference_fee_php).toBe(487.5);expect(p[0].name).toMatch(/flavonoids, saponins & tannins/);});
  it('limits six-hour/sterile reminders to microbiological water testing',()=>{expect(preparationReminders('POTABLE_WATER',['MICROBIOLOGICAL']).join(' ')).toMatch(/6 hours/);expect(preparationReminders('WASTEWATER',['PHYSICOCHEMICAL']).join(' ')).not.toMatch(/6 hours|sterile/);expect(preparationReminders('RAW_FOOD',['MICROBIOLOGICAL']).join(' ')).not.toMatch(/6 hours|sterile/);});
  it('shows mixed-family quantities separately without inventing temperatures',()=>{const text=preparationReminders('PLANT_EXTRACT',['PHYTOCHEMICAL','MICROBIOLOGICAL']).join(' ');expect(text).toContain('100 mL');expect(text).toContain('50 mL');expect(text).toContain('do not assume');expect(text).not.toMatch(/150 mL|2–8|chilled/);});
  it('demo uses the right numbering group without approving declared urgency',()=>{const t=makeDemoTicket({...input,category:'FEEDS',urgency:true});expect(t.ticket_number).toBe('F-01');expect(t.status).toBe('WAITING');expect(t.is_rush).toBe(false);expect(t.urgency_declared).toBe(true);});
});
describe('request token storage',()=>{
  it('persists a generated token and reuses it on retry',()=>{const data=new Map<string,string>();const storage={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);},removeItem:(k:string)=>{data.delete(k);}};const uuid=vi.fn(()=> '11111111-1111-4111-8111-111111111111');expect(getRequestToken(storage,uuid)).toBe(getRequestToken(storage,uuid));expect(uuid).toHaveBeenCalledTimes(1);clearRequestToken(storage);getRequestToken(storage,uuid);expect(uuid).toHaveBeenCalledTimes(2);});
  it('does not silently continue when persistence fails',()=>{expect(()=>getRequestToken({getItem:()=>null,setItem:()=>{throw new Error('Blocked storage');}},()=> '11111111-1111-4111-8111-111111111111')).toThrow(/Blocked/);});
});
function authClient(session: boolean, anonymous = true, verifyError = false) {
  const auth={getSession:vi.fn(async()=>({data:{session:session?{access_token:'synthetic'}:null},error:null})),getUser:vi.fn(async()=>({data:{user:verifyError?null:{id:'synthetic',is_anonymous:anonymous}},error:verifyError?{message:'test failure'}:null})),signInAnonymously:vi.fn(async()=>({data:{user:{id:'synthetic-new',is_anonymous:true}},error:null}))};
  return {client:{auth} as unknown as SupabaseClient,auth};
}
describe('anonymous client session boundary',()=>{
  it('creates an anonymous session only when no session exists',async()=>{const {client,auth}=authClient(false);expect((await ensureAnonymousClient(client)).id).toBe('synthetic-new');expect(auth.signInAnonymously).toHaveBeenCalledTimes(1);});
  it('verifies existing anonymous identity and reuses it',async()=>{const {client,auth}=authClient(true);expect((await ensureAnonymousClient(client)).id).toBe('synthetic');expect(auth.getUser).toHaveBeenCalled();expect(auth.signInAnonymously).not.toHaveBeenCalled();});
  it('never replaces an existing staff/email session',async()=>{const {client,auth}=authClient(true,false);await expect(ensureAnonymousClient(client)).rejects.toThrow(/separate browser/);expect(auth.signInAnonymously).not.toHaveBeenCalled();});
  it('does not replace an existing identity when verification fails',async()=>{const {client,auth}=authClient(true,true,true);await expect(ensureAnonymousClient(client)).rejects.toThrow(/could not be verified/);expect(auth.signInAnonymously).not.toHaveBeenCalled();});
});
