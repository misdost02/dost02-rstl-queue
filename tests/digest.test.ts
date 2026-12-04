import { afterEach,beforeEach,describe,it,expect,vi } from 'vitest';
vi.mock('server-only',()=>({}));
import { sanitizeMetrics,fallbackSummary,type DigestMetrics } from '../src/lib/digest/metrics';
import { generateSummary } from '../src/lib/digest/summary';
const fixture:DigestMetrics={report_date:'2026-12-03',timezone:'Asia/Manila',generated_at:'2026-12-03T08:00:00.000Z',checked_in_clients:3,received_clients:2,received_samples:5,average_wait_minutes:10,median_wait_minutes:8,wait_observations:2,no_show_clients:1,held_clients:0,unresolved_clients:0,open_backlog_clients:1,peak_check_in_hours:[9],peak_hour_clients:3,category_check_ins:{POTABLE_WATER:1,WASTEWATER:1,RAW_FOOD:0,PROCESSED_FOOD:0,FEEDS:0,PLANT_EXTRACT:1}};
describe('digest aggregate allowlist',()=>{
  it('removes unexpected PII instead of forwarding arbitrary SQL JSON',()=>{const m=sanitizeMetrics({...fixture,client_name:'DO NOT SEND',session_token:'DO NOT SEND',category_check_ins:{...fixture.category_check_ins,secret:'DO NOT SEND'}});expect(m).toEqual(fixture);expect(JSON.stringify(m)).not.toContain('DO NOT SEND');});
  it('rejects invalid numeric and category values',()=>{expect(()=>sanitizeMetrics({...fixture,received_samples:-1})).toThrow();expect(()=>sanitizeMetrics({...fixture,average_wait_minutes:NaN})).toThrow();expect(()=>sanitizeMetrics({...fixture,peak_check_in_hours:[24]})).toThrow();expect(()=>sanitizeMetrics({...fixture,category_check_ins:{}})).toThrow();});
  it('returns three useful fallback bullets and does not treat missing waits as zero',()=>{expect(fallbackSummary(fixture)).toHaveLength(3);const text=fallbackSummary({...fixture,wait_observations:0,average_wait_minutes:null,median_wait_minutes:null,peak_check_in_hours:[]}).join(' ');expect(text).toContain('not interpret missing wait data as zero');expect(text).toContain('No arrival peak');});
});
describe('optional AI boundary (mocked provider)',()=>{
  const request=vi.fn();
  beforeEach(()=>{vi.stubGlobal('fetch',request);request.mockReset();vi.stubEnv('DIGEST_AI_ENABLED','true');vi.stubEnv('OPENAI_API_KEY','synthetic-test-key');vi.stubEnv('OPENAI_DIGEST_MODEL','configured-test-model');});
  afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
  it('does not contact a provider when disabled',async()=>{vi.stubEnv('DIGEST_AI_ENABLED','false');expect((await generateSummary(fixture)).source).toBe('fallback');expect(request).not.toHaveBeenCalled();});
  it('accepts exactly three bounded plain-text bullets and sends only aggregate user content',async()=>{request.mockResolvedValue({ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({bullets:['Workload','Observation','Recommendation']})}}]})});expect((await generateSummary(fixture)).source).toBe('ai');const body=JSON.parse(request.mock.calls[0][1].body);expect(JSON.parse(body.messages[1].content)).toEqual(fixture);expect(body.messages[1].content).not.toContain('synthetic-test-key');});
  it('falls back on provider errors, malformed output, or wrong bullet count',async()=>{for(const response of [{ok:false},{ok:true,json:async()=>({choices:[{message:{content:'invalid JSON'}}]})},{ok:true,json:async()=>({choices:[{message:{content:'{"bullets":["Only one"]}'}}]})}]){request.mockResolvedValue(response);expect((await generateSummary(fixture)).source).toBe('fallback');}});
  it('falls back on network timeout without leaking secrets/errors',async()=>{request.mockRejectedValue(new Error('provider detail synthetic-test-key'));const result=await generateSummary(fixture);expect(result.source).toBe('fallback');expect(JSON.stringify(result)).not.toContain('synthetic-test-key');});
});
