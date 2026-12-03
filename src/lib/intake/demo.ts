import type { AnalysisService, ClientTicket, IntakeInput } from './types';
import { sampleCategories } from '@/lib/config';
// Browser-only sample data, not UUIDs or database seed records. Not used for live submission.
export const demoServices: AnalysisService[] = [
  { id:'demo-water-hpc',name:'Heterotrophic Plate Count',family:'MICROBIOLOGICAL',method:'Pour Plate Method',reference_fee_php:550,categories:['POTABLE_WATER','WASTEWATER'] },
  { id:'demo-water-ph',name:'pH',family:'PHYSICOCHEMICAL',method:'Potentiometry',reference_fee_php:350,categories:['POTABLE_WATER','WASTEWATER'] },
  { id:'demo-food-apc',name:'Aerobic Plate Counts',family:'MICROBIOLOGICAL',method:'Pour Plate Method',reference_fee_php:550,categories:['RAW_FOOD','PROCESSED_FOOD','FEEDS'] },
  { id:'demo-food-moisture',name:'Moisture',family:'PHYSICOCHEMICAL',method:'Air Oven',reference_fee_php:400,categories:['RAW_FOOD','PROCESSED_FOOD','FEEDS'] },
  { id:'demo-plant-panel',name:'Phytochemical Screening — flavonoids, saponins & tannins',family:'PHYTOCHEMICAL',method:'Guevarra 2005',reference_fee_php:487.50,categories:['PLANT_EXTRACT'] },
  { id:'demo-plant-ast',name:'Antimicrobial Susceptibility Test — S. aureus',family:'MICROBIOLOGICAL',method:'Paper Disc Diffusion',reference_fee_php:600,categories:['PLANT_EXTRACT'] },
];
export function makeDemoTicket(input: IntakeInput): ClientTicket {
  return { row_version:1,id:'demo-ticket',ticket_number:`${sampleCategories.find(c=>c.code===input.category)!.prefix}-01`,queue_date:new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Manila',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),sample_category:input.category,sample_count:input.sampleCount,status:'WAITING',created_at:new Date().toISOString(),called_at:null,is_rush:false,urgency_declared:input.urgency };
}
