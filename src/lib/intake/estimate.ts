import type { ClientTicket } from './types';
export type QueueEstimate = {
  ticket_id:string; ticket_version:number; ticket_status:ClientTicket['status'];
  queue_position:number|null; tickets_ahead:number|null; estimated_wait_minutes:number|null;
  session_open:boolean; calculated_at:string;
};
export function estimateMatchesTicket(estimate:QueueEstimate,ticket:ClientTicket) {
  return estimate.ticket_id===ticket.id&&estimate.ticket_version===ticket.row_version&&estimate.ticket_status===ticket.status;
}
export function ordinal(n:number) {
  const mod100=n%100;
  return `${n}${mod100>=11&&mod100<=13?'th':n%10===1?'st':n%10===2?'nd':n%10===3?'rd':'th'}`;
}
export function workMinutes(samples:number){return 4+Math.max(0,samples-1);}
export function demoEstimate(ticket:ClientTicket):QueueEstimate {
  const waiting=ticket.status==='WAITING',called=ticket.status==='CALLED';
  return {ticket_id:ticket.id,ticket_version:ticket.row_version,ticket_status:ticket.status,
    queue_position:waiting?4:null,tickets_ahead:waiting?3:null,
    estimated_wait_minutes:waiting?workMinutes(1)+workMinutes(3)+workMinutes(2):called?0:null,
    session_open:true,calculated_at:ticket.created_at};
}
