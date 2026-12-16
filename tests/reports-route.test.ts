import { beforeEach,describe,it,expect,vi } from 'vitest';
import { NextRequest } from 'next/server';
const m=vi.hoisted(()=>({configured:vi.fn(),createClient:vi.fn(),getUser:vi.fn(),member:vi.fn(),result:vi.fn(),query:vi.fn()}));
vi.mock('../src/lib/supabase/environment',()=>({isSupabaseConfigured:m.configured}));
vi.mock('../src/lib/supabase/server',()=>({createClient:m.createClient}));
import { GET } from '../src/app/staff/reports/export/route';
const request=(query='mode=monthly&period=2026-12&format=json')=>new NextRequest(`https://example.test/staff/reports/export?${query}`);
beforeEach(()=>{
 vi.resetAllMocks();m.configured.mockReturnValue(true);
 const q={gte:vi.fn().mockReturnThis(),lte:vi.fn().mockReturnThis(),order:vi.fn().mockReturnThis(),limit:m.result};
 m.query.mockReturnValue(q);m.createClient.mockResolvedValue({auth:{getUser:m.getUser},from:(table:string)=>table==='staff_members'?{select:()=>({eq:()=>({maybeSingle:m.member})})}:{select:m.query}});
 m.getUser.mockResolvedValue({data:{user:{id:'staff',is_anonymous:false}},error:null});m.member.mockResolvedValue({data:{user_id:'staff',active:true,role:'RECEPTIONIST'},error:null});m.result.mockResolvedValue({data:[],count:0,error:null});
});
describe('staff report export boundary',()=>{
 it('rejects unconfigured, signed-out, anonymous and inactive staff',async()=>{m.configured.mockReturnValue(false);expect((await GET(request())).status).toBe(503);m.configured.mockReturnValue(true);m.getUser.mockResolvedValue({data:{user:null},error:null});expect((await GET(request())).status).toBe(401);m.getUser.mockResolvedValue({data:{user:{id:'staff',is_anonymous:true}},error:null});expect((await GET(request())).status).toBe(403);m.getUser.mockResolvedValue({data:{user:{id:'staff',is_anonymous:false}},error:null});m.member.mockResolvedValue({data:{user_id:'staff',active:false,role:'ADMIN'},error:null});expect((await GET(request())).status).toBe(403);expect(m.query).not.toHaveBeenCalled();});
 it('rejects invalid ranges and formats',async()=>{expect((await GET(request('mode=daily&period=2026-02-30'))).status).toBe(400);expect((await GET(request('mode=monthly&period=2026-12&format=html'))).status).toBe(400);});
 it('returns explicit empty report with no-store',async()=>{const r=await GET(request());expect(r.status).toBe(200);expect(r.headers.get('cache-control')).toContain('no-store');expect((await r.json()).metrics).toContainEqual(['Total tickets',0]);expect(m.query).toHaveBeenCalledWith('status,sample_category,sample_count',{count:'exact'});});
 it('fails closed instead of silently truncating or reporting database failure as empty',async()=>{m.result.mockResolvedValue({data:[],count:1001,error:null});expect((await GET(request())).status).toBe(422);m.result.mockResolvedValue({data:null,count:null,error:{}});expect((await GET(request())).status).toBe(503);});
 it('returns all three correctly named export types',async()=>{for(const [format,type] of [['csv','text/csv'],['xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],['pdf','application/pdf']]){const r=await GET(request(`mode=daily&period=2026-12-13&format=${format}`));expect(r.status).toBe(200);expect(r.headers.get('content-type')).toContain(type);expect(r.headers.get('content-disposition')).toContain(`2026-12-13.${format}`);expect((await r.arrayBuffer()).byteLength).toBeGreaterThan(20);}});
});
