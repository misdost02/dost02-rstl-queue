import { describe,it,expect } from 'vitest';
import { parseAssistedInput } from '../src/lib/staff/assisted';
import { elapsedDuration,pageNumber,queueSections } from '../src/lib/staff/queue';
function form(){const f=new FormData();Object.entries({request_id:'11111111-1111-4111-8111-111111111111',client_name:'Synthetic Client',company_name:'',phone:'',category:'FEEDS',sample_count:'1'}).forEach(([k,v])=>f.set(k,v));f.append('service_ids','22222222-2222-4222-8222-222222222222');return f;}
describe('assisted intake boundary',()=>{
  it('allows absent phone without fabricating data',()=>{expect(parseAssistedInput(form())).toMatchObject({name:'Synthetic Client',phone:null,company:null,category:'FEEDS',count:1,urgency:false});});
  it('normalizes provided phone and leaves urgency as a declaration',()=>{const f=form();f.set('phone','0917 123 4567');f.set('urgency','on');expect(parseAssistedInput(f)).toMatchObject({phone:'+639171234567',urgency:true});expect(parseAssistedInput(f)).not.toHaveProperty('is_rush');});
  it('rejects invalid source input, service identifiers, or duplicate selections',()=>{for(const [key,value] of [['request_id','bad'],['client_name',' '],['category','SWAB'],['sample_count','0'],['sample_count','1.2'],['phone','not a phone']]){const f=form();f.set(key,value);expect(parseAssistedInput(f)).toBe(null);}const f=form();f.append('service_ids','22222222-2222-4222-8222-222222222222');expect(parseAssistedInput(f)).toBe(null);});
  it('requires an analysis and blocks oversized fields',()=>{const f=form();f.delete('service_ids');expect(parseAssistedInput(f)).toBe(null);const g=form();g.set('company_name','x'.repeat(201));expect(parseAssistedInput(g)).toBe(null);});
});
describe('queue presentation',()=>{
  it('separates counter, waiting, held, and no-show states',()=>{expect(queueSections.map(s=>s.status)).toEqual(['CALLED','WAITING','HOLD','NO_SHOW']);});
  it('bounds pagination and rejects non-integer page values',()=>{expect(pageNumber('2')).toBe(2);for(const p of ['0','-1','1.5','foo','10001'])expect(pageNumber(p)).toBe(1);});
  it('formats elapsed durations across days without negative waits',()=>{expect(elapsedDuration('2026-12-03T00:00:00Z',Date.parse('2026-12-04T01:02:03Z'))).toBe('25h 2m 3s');expect(elapsedDuration('2026-12-04T00:00:00Z',0)).toBe('0h 0m 0s');expect(elapsedDuration('invalid',0)).toBe('Unavailable');});
});
