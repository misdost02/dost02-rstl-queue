import { describe,it,expect } from 'vitest';
import { demoEstimate,estimateMatchesTicket,ordinal,workMinutes } from '../src/lib/intake/estimate';
import { makeDemoTicket } from '../src/lib/intake/demo';
const ticket=makeDemoTicket({clientName:'Synthetic',companyName:'',phone:'09000000000',category:'FEEDS',sampleCount:1,serviceIds:[],urgency:false});
describe('estimate presentation',()=>{
  it('formats ordinal suffixes including teens',()=>{expect([1,2,3,4,11,12,13,21,22,23,111].map(ordinal)).toEqual(['1st','2nd','3rd','4th','11th','12th','13th','21st','22nd','23rd','111th']);});
  it('uses sample-weighted client work without multiplying the base',()=>{expect(workMinutes(1)).toBe(4);expect(workMinutes(4)).toBe(7);});
  it('rejects estimates for another ticket, state or version',()=>{const e=demoEstimate(ticket);expect(estimateMatchesTicket(e,ticket)).toBe(true);expect(estimateMatchesTicket({...e,ticket_id:'other'},ticket)).toBe(false);expect(estimateMatchesTicket({...e,ticket_version:2},ticket)).toBe(false);expect(estimateMatchesTicket({...e,ticket_status:'CALLED'},ticket)).toBe(false);});
  it('labels demo data separately and clears held positions',()=>{expect(demoEstimate(ticket)).toMatchObject({queue_position:4,tickets_ahead:3,estimated_wait_minutes:15});expect(demoEstimate({...ticket,status:'HOLD'})).toMatchObject({queue_position:null,estimated_wait_minutes:null});});
});
