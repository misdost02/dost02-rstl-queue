import { laboratory, sampleCategories } from '@/lib/config';
export type Category = typeof sampleCategories[number]['code'];
export type AnalysisFamily = 'MICROBIOLOGICAL' | 'PHYSICOCHEMICAL' | 'HEAVY_METALS' | 'PHYTOCHEMICAL';
export type AnalysisService = { id: string; name: string; family: AnalysisFamily; method: string | null; reference_fee_php: number | null; categories: Category[] };
export type IntakeInput = { clientName: string; companyName: string; phone: string; category: Category; sampleCount: number; serviceIds: string[]; urgency: boolean };
export type ClientTicket = { acceptance_date?: string; row_version: number; id: string; ticket_number: string; queue_date: string; sample_category: Category; sample_count: number; status: 'WAITING'|'CALLED'|'RECEIVED'|'NO_SHOW'|'HOLD'; created_at: string; called_at: string | null; is_rush: boolean; urgency_declared: boolean };
export const ticketColumns: string = laboratory.schedulingEnabled ? 'acceptance_date,row_version,id,ticket_number,queue_date,sample_category,sample_count,status,created_at,called_at,is_rush,urgency_declared' : 'row_version,id,ticket_number,queue_date,sample_category,sample_count,status,created_at,called_at,is_rush,urgency_declared';
