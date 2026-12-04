import { sampleCategories } from '@/lib/config';
import { normalizePhone } from '@/lib/intake/validation';
import type { ActionState } from '@/lib/auth/validation';
export type AssistedState=ActionState & {ticketNumber?:string;requestId?:string};
const uuid=(value:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export function parseAssistedInput(form:FormData){
  const text=(key:string)=>typeof form.get(key)==='string'?String(form.get(key)).trim():'';
  const requestId=text('request_id'),name=text('client_name'),company=text('company_name'),phone=normalizePhone(text('phone')),category=text('category');
  const rawCount=text('sample_count'),count=Number(rawCount),services=form.getAll('service_ids');
  if(!uuid(requestId)||!name||name.length>150||company.length>200||!sampleCategories.some(c=>c.code===category))return null;
  if(phone&&!/^\+?[0-9]{6,31}$/.test(phone))return null;
  if(!/^[1-9]\d*$/.test(rawCount)||!Number.isSafeInteger(count)||count>2147483647)return null;
  if(!services.length||services.length>50||new Set(services).size!==services.length||services.some(s=>typeof s!=='string'||!uuid(s)))return null;
  return {requestId,name,company:company||null,phone:phone||null,category,count,services:services as string[],urgency:form.get('urgency')==='on'};
}
