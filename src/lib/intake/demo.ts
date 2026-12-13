import type { AnalysisService, ClientTicket, IntakeInput } from './types';
import { sampleCategories } from '@/lib/config';
import { referenceServices } from './catalog';
export const demoServices: AnalysisService[] = referenceServices;
export function makeDemoTicket(input: IntakeInput): ClientTicket {
  return { row_version:1,id:'demo-ticket',ticket_number:`${sampleCategories.find(c=>c.code===input.category)!.prefix}-01`,queue_date:new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Manila',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),sample_category:input.category,sample_count:input.sampleCount,status:'WAITING',created_at:new Date().toISOString(),called_at:null,is_rush:false,urgency_declared:input.urgency };
}
