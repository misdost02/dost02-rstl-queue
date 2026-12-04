export const categories=['POTABLE_WATER','WASTEWATER','RAW_FOOD','PROCESSED_FOOD','FEEDS','PLANT_EXTRACT'] as const;
export type DigestMetrics={report_date:string;timezone:'Asia/Manila';generated_at:string;checked_in_clients:number;received_clients:number;received_samples:number;average_wait_minutes:number|null;median_wait_minutes:number|null;wait_observations:number;no_show_clients:number;held_clients:number;unresolved_clients:number;open_backlog_clients:number;peak_check_in_hours:number[];peak_hour_clients:number;category_check_ins:Record<typeof categories[number],number>};
// Explicit allowlist reconstructs every field. Never forward arbitrary DB objects.
export function sanitizeMetrics(raw:unknown):DigestMetrics {
  if(!raw||typeof raw!=='object')throw new Error('Invalid metrics');
  const r=raw as Record<string,unknown>;
  function count(k:string){const n=r[k];if(typeof n!=='number'||!Number.isSafeInteger(n)||n<0)throw new Error('Invalid count');return n;}
  function minutes(k:string){const n=r[k];if(n===null)return null;if(typeof n!=='number'||!Number.isFinite(n)||n<0)throw new Error('Invalid duration');return n;}
  if(typeof r.report_date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(r.report_date)||r.timezone!=='Asia/Manila'||typeof r.generated_at!=='string'||!Number.isFinite(Date.parse(r.generated_at)))throw new Error('Invalid report date');
  if(!Array.isArray(r.peak_check_in_hours)||r.peak_check_in_hours.length>24||r.peak_check_in_hours.some(h=>!Number.isInteger(h)||h<0||h>23))throw new Error('Invalid hours');
  if(!r.category_check_ins||typeof r.category_check_ins!=='object')throw new Error('Invalid categories');
  const categoryCounts=r.category_check_ins as Record<string,unknown>;
  const category_check_ins=Object.fromEntries(categories.map(c=>{const n=categoryCounts[c];if(typeof n!=='number'||!Number.isSafeInteger(n)||n<0)throw new Error('Invalid category count');return[c,n];})) as DigestMetrics['category_check_ins'];
  return {report_date:r.report_date,timezone:'Asia/Manila',generated_at:new Date(r.generated_at).toISOString(),checked_in_clients:count('checked_in_clients'),received_clients:count('received_clients'),received_samples:count('received_samples'),average_wait_minutes:minutes('average_wait_minutes'),median_wait_minutes:minutes('median_wait_minutes'),wait_observations:count('wait_observations'),no_show_clients:count('no_show_clients'),held_clients:count('held_clients'),unresolved_clients:count('unresolved_clients'),open_backlog_clients:count('open_backlog_clients'),peak_check_in_hours:[...r.peak_check_in_hours] as number[],peak_hour_clients:count('peak_hour_clients'),category_check_ins};
}
export function fallbackSummary(m:DigestMetrics):string[]{
  return [
    `${m.checked_in_clients} clients checked in; ${m.received_samples} samples from ${m.received_clients} clients were received today, including carryovers.`,
    m.wait_observations?`Average check-in-to-first-call wait was ${m.average_wait_minutes} minutes (median ${m.median_wait_minutes}; ${m.wait_observations} observations). ${m.unresolved_clients} of today's arrivals remain unresolved; ${m.no_show_clients} are currently no-show.`:'No first-call wait observations are available for today’s arrivals. Do not interpret missing wait data as zero wait.',
    m.peak_check_in_hours.length?`Peak check-in hour(s): ${m.peak_check_in_hours.map(h=>`${String(h).padStart(2,'0')}:00`).join(', ')} Asia/Manila (${m.peak_hour_clients} clients per peak hour). Review Counter coverage around these hours; one day alone does not establish a staffing trend.`:'No arrival peak is available. Retain normal Counter coverage and collect more data before changing staffing.',
  ];
}
