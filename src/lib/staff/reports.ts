import { validDate } from './date-views';
export type ReportPeriod={mode:'daily'|'monthly';label:string;start:string;end:string};
export function reportPeriod(mode:string|null,value:string|null):ReportPeriod|null {
 if(!value||!/^20\d{2}-/.test(value))return null;
 if(mode==='daily'&&validDate(value))return {mode,label:value,start:value,end:value};
 if(mode==='monthly'&&/^20\d{2}-(0[1-9]|1[0-2])$/.test(value)){
  const [year,month]=value.split('-').map(Number);
  const last=new Date(Date.UTC(year,month,0)).getUTCDate();
  return {mode,label:value,start:`${value}-01`,end:`${value}-${last}`};
 }
 return null;
}
export type ReportTicket={status:string;sample_category:string;sample_count:number};
export type QueueReport={period:ReportPeriod;generatedAt:string;metrics:[string,number][]};
export function summarizeReport(period:ReportPeriod,tickets:ReportTicket[],generatedAt=new Date().toISOString()):QueueReport {
 const statuses=['WAITING','CALLED','HOLD','NO_SHOW','RECEIVED'];
 const categories=['POTABLE_WATER','WASTEWATER','RAW_FOOD','PROCESSED_FOOD','FEEDS','PLANT_EXTRACT'];
 return {period,generatedAt,metrics:[['Total tickets',tickets.length],['Total declared samples',tickets.reduce((n,t)=>n+t.sample_count,0)],...statuses.map(s=>[`Status: ${s}`,tickets.filter(t=>t.status===s).length] as [string,number]),...categories.map(c=>[`Category tickets: ${c}`,tickets.filter(t=>t.sample_category===c).length] as [string,number])]};
}
export function reportRows(report:QueueReport):(string|number)[][] {
 return [['DOST Region II RSTL - Queue report'],['Period',report.period.mode,report.period.label],['Date basis','Original queue date (Asia/Manila)'],['Generated at (UTC)',report.generatedAt],['Note','Current status snapshot; not historical status at period end.'],['Scope','Queue only; not laboratory results, billing or revenue.'],[],['Metric','Count'],...report.metrics];
}
export function reportCsv(rows:(string|number)[][]) {
 return '\uFEFF'+rows.map(row=>row.map(value=>{let text=String(value);if(/^[\s]*[=+\-@]/.test(text))text="'"+text;return '"'+text.replaceAll('"','""')+'"';}).join(',')).join('\r\n')+'\r\n';
}
