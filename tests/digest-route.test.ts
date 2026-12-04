import { beforeEach,describe,it,expect,vi } from 'vitest';
import { NextRequest } from 'next/server';
const mocks=vi.hoisted(()=>({configured:vi.fn(),createClient:vi.fn(),getUser:vi.fn(),member:vi.fn(),rpc:vi.fn(),sanitize:vi.fn(),summary:vi.fn()}));
vi.mock('../src/lib/supabase/environment',()=>({isSupabaseConfigured:mocks.configured}));
vi.mock('../src/lib/supabase/server',()=>({createClient:mocks.createClient}));
vi.mock('../src/lib/digest/metrics',()=>({sanitizeMetrics:mocks.sanitize}));
vi.mock('../src/lib/digest/summary',()=>({generateSummary:mocks.summary}));
import { POST } from '../src/app/api/daily-digest/route';
function request(origin='https://laboratory.example.test'){return new NextRequest('https://laboratory.example.test/api/daily-digest',{method:'POST',headers:{origin}});}
beforeEach(()=>{vi.resetAllMocks();mocks.configured.mockReturnValue(true);mocks.createClient.mockResolvedValue({auth:{getUser:mocks.getUser},from:()=>({select:()=>({eq:()=>({maybeSingle:mocks.member})})}),rpc:mocks.rpc});mocks.getUser.mockResolvedValue({data:{user:{id:'staff-test',is_anonymous:false}},error:null});mocks.member.mockResolvedValue({data:{user_id:'staff-test',active:true,role:'RECEPTIONIST'},error:null});mocks.rpc.mockResolvedValue({data:{aggregate:'synthetic'},error:null});mocks.sanitize.mockReturnValue({safe:'aggregate'});mocks.summary.mockResolvedValue({source:'fallback',bullets:['a','b','c']});});
describe('daily digest route authorization',()=>{
  it('rejects cross-origin POST before accessing Auth or metrics',async()=>{expect((await POST(request('https://foreign.example.test'))).status).toBe(403);expect(mocks.createClient).not.toHaveBeenCalled();});
  it('fails closed when unconfigured',async()=>{mocks.configured.mockReturnValue(false);expect((await POST(request())).status).toBe(503);});
  it('rejects anonymous Auth and nonmembers before metrics/AI',async()=>{mocks.getUser.mockResolvedValue({data:{user:{id:'client',is_anonymous:true}},error:null});expect((await POST(request())).status).toBe(403);expect(mocks.rpc).not.toHaveBeenCalled();expect(mocks.summary).not.toHaveBeenCalled();});
  it('rejects inactive staff',async()=>{mocks.member.mockResolvedValue({data:{user_id:'staff-test',active:false,role:'ADMIN'},error:null});expect((await POST(request())).status).toBe(403);expect(mocks.rpc).not.toHaveBeenCalled();});
  it('maps the database cooldown to 429 without a provider call',async()=>{mocks.rpc.mockResolvedValue({error:{code:'P0001',message:'Report cooldown: retry after 60 seconds'}});expect((await POST(request())).status).toBe(429);expect(mocks.summary).not.toHaveBeenCalled();});
  it('returns no-store aggregate report for approved staff',async()=>{const r=await POST(request());expect(r.status).toBe(200);expect(r.headers.get('cache-control')).toContain('no-store');expect(mocks.summary).toHaveBeenCalledWith({safe:'aggregate'});expect((await r.json()).bullets).toHaveLength(3);});
});
