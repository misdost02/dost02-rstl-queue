import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({
  configured: vi.fn(), createClient: vi.fn(), guard: vi.fn(), redirect: vi.fn(), revalidate: vi.fn(),
  signIn: vi.fn(), signOut: vi.fn(), getUser: vi.fn(), maybeSingle: vi.fn(), rpc: vi.fn(),
}));
vi.mock('../src/lib/supabase/environment',()=>({ isSupabaseConfigured:mocks.configured }));
vi.mock('../src/lib/supabase/server',()=>({ createClient:mocks.createClient }));
vi.mock('../src/lib/auth/staff',()=>({ requireStaff:mocks.guard }));
vi.mock('next/navigation',()=>({ redirect:mocks.redirect }));
vi.mock('next/cache',()=>({ revalidatePath:mocks.revalidate }));
import { signIn, performTicketAction, signOut, createAssistedTicket } from '../src/app/staff/actions';
const id='11111111-1111-4111-8111-111111111111';
function credentials() { const f=new FormData(); f.set('email','synthetic@example.test'); f.set('password','synthetic-test-password'); return f; }
function ticketForm() { const f=new FormData(); f.set('ticket_id',id); f.set('row_version','2'); f.set('action','CALL'); return f; }
beforeEach(()=>{
  vi.resetAllMocks();
  mocks.configured.mockReturnValue(true);
  const client={auth:{signInWithPassword:mocks.signIn,signOut:mocks.signOut,getUser:mocks.getUser},from:()=>({select:()=>({eq:()=>({maybeSingle:mocks.maybeSingle})})}),rpc:mocks.rpc};
  mocks.createClient.mockResolvedValue(client);
  mocks.guard.mockResolvedValue({supabase:client});
  mocks.signIn.mockResolvedValue({error:null}); mocks.signOut.mockResolvedValue({error:null});
  mocks.getUser.mockResolvedValue({data:{user:{id,is_anonymous:false}},error:null});
  mocks.maybeSingle.mockResolvedValue({data:{user_id:id,role:'RECEPTIONIST',active:true},error:null});
  mocks.rpc.mockResolvedValue({error:null});
  mocks.redirect.mockImplementation((url:string)=>{throw new Error(`REDIRECT:${url}`);});
});
describe('staff server action boundaries (mocked Auth transport)',()=>{
  it('does not attempt login when configuration is missing',async()=>{mocks.configured.mockReturnValue(false);expect((await signIn({},credentials())).error).toMatch(/not configured/);expect(mocks.createClient).not.toHaveBeenCalled();});
  it('uses generic errors for invalid credentials',async()=>{mocks.signIn.mockResolvedValue({error:{message:'provider-specific detail'}});const state=await signIn({},credentials());expect(state.error).not.toContain('provider-specific');expect(mocks.getUser).not.toHaveBeenCalled();});
  it('signs out an account lacking membership',async()=>{mocks.maybeSingle.mockResolvedValue({data:null,error:null});expect((await signIn({},credentials())).error).toMatch(/active staff access/);expect(mocks.signOut).toHaveBeenCalledWith({scope:'local'});});
  it('rejects anonymous sessions even if a membership record exists',async()=>{mocks.getUser.mockResolvedValue({data:{user:{id,is_anonymous:true}},error:null});expect((await signIn({},credentials())).error).toMatch(/active staff access/);});
  it('redirects only after verified staff membership',async()=>{await expect(signIn({},credentials())).rejects.toThrow('REDIRECT:/staff');expect(mocks.revalidate).toHaveBeenCalledWith('/staff');});
  it('does not invoke mutations when the guard rejects the caller',async()=>{mocks.guard.mockRejectedValue(new Error('Unauthorized'));await expect(performTicketAction({},ticketForm())).rejects.toThrow('Unauthorized');expect(mocks.rpc).not.toHaveBeenCalled();});
  it('maps stale-version conflicts to a refresh prompt',async()=>{mocks.rpc.mockResolvedValue({error:{code:'40001'}});expect((await performTicketAction({},ticketForm())).error).toMatch(/changed/);expect(mocks.rpc).toHaveBeenCalledWith('staff_ticket_action',{p_ticket_id:id,p_expected_version:2,p_action:'CALL',p_note:null});});
  it('invalidates the staff queue after a successful mutation',async()=>{expect((await performTicketAction({},ticketForm())).success).toBe('Ticket updated.');expect(mocks.revalidate).toHaveBeenCalledWith('/staff');});
  it('signs out locally and redirects to login',async()=>{await expect(signOut()).rejects.toThrow('REDIRECT:/staff/login');expect(mocks.signOut).toHaveBeenCalledWith({scope:'local'});});
});

describe('staff-assisted creation server action',()=>{
  function assistedForm(){const f=new FormData();Object.entries({request_id:id,client_name:'Synthetic Client',company_name:'',phone:'',category:'FEEDS',sample_count:'1'}).forEach(([k,v])=>f.set(k,v));f.append('service_ids','22222222-2222-4222-8222-222222222222');return f;}
  it('requires staff authorization before parsing or RPC',async()=>{mocks.guard.mockRejectedValue(new Error('Unauthorized'));await expect(createAssistedTicket({},assistedForm())).rejects.toThrow('Unauthorized');expect(mocks.rpc).not.toHaveBeenCalled();});
  it('passes a retry-stable ID, optional phone, and staff-assisted flag',async()=>{mocks.rpc.mockResolvedValue({data:{ticket_number:'F-01'},error:null});expect(await createAssistedTicket({},assistedForm())).toMatchObject({ticketNumber:'F-01',requestId:id});expect(mocks.rpc).toHaveBeenCalledWith('create_intake_ticket',expect.objectContaining({p_request_id:id,p_staff_assisted:true,p_contact_phone:null,p_sample_category:'FEEDS',p_urgency_declared:false}));});
  it('does not claim success when database intake is closed',async()=>{mocks.rpc.mockResolvedValue({data:null,error:{message:'Intake closed'}});expect((await createAssistedTicket({},assistedForm())).error).toMatch(/not confirmed/);});
  it('rejects malformed submissions without calling RPC',async()=>{expect((await createAssistedTicket({},new FormData())).error).toMatch(/Check/);expect(mocks.rpc).not.toHaveBeenCalled();});
});
