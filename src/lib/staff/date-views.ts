export const dateViews = [
  {value:'today',label:'Today & carry-over'},
  {value:'upcoming',label:'Upcoming'},
  {value:'all',label:'All outstanding'},
  {value:'date',label:'Specific date'},
  {value:'history',label:'History'},
] as const;
export type DateView = typeof dateViews[number]['value'];
export function manilaDate(now=new Date()) {
  const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Manila',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  const part=(type:string)=>parts.find(p=>p.type===type)!.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export function validDate(value:string|undefined):value is string {
  if(!value||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const parsed=new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===value;
}
export function parseDateView(params:Record<string,string|undefined>,today:string) {
  const view:DateView=dateViews.some(v=>v.value===params.view)?params.view as DateView:'today';
  return {view,date:validDate(params.date)?params.date:today};
}
// Shared by the server query and tests. History is bounded to one acceptance date.
export function dateConstraint(view:DateView,date:string,today:string):{operator:'lte'|'gt'|'eq';date:string}|null {
  if(view==='all')return null;
  return view==='today'?{operator:'lte',date:today}:view==='upcoming'?{operator:'gt',date:today}:{operator:'eq',date};
}
export function dateBadge(acceptance:string,today:string,status:string) {
  if(status==='RECEIVED')return null;
  return acceptance>today?'Upcoming':acceptance<today?'Carry-over':null;
}
