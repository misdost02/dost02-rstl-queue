'use server';
import { parseAssistedInput, type AssistedState } from '@/lib/staff/assisted';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/environment';
import { authorizedStaff } from '@/lib/auth/authorization';
import { requireStaff } from '@/lib/auth/staff';
import { parseStaffAction, type ActionState } from '@/lib/auth/validation';

export async function signIn(_previous: ActionState, form: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return { error: 'Staff sign-in is not configured in this environment.' };
  const email = form.get('email'), password = form.get('password');
  if (typeof email !== 'string' || typeof password !== 'string' || email.length > 254 || !email.includes('@') || !password || password.length > 1024) return { error: 'Enter your staff email and password.' };
  const supabase = await createClient(true);
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) return { error: 'Unable to sign in. Check your credentials or try again later.' };
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  const { data: membership, error: membershipError } = user ? await supabase.from('staff_members').select('user_id,role,active').eq('user_id',user.id).maybeSingle() : { data: null, error: null };
  if (userError || membershipError || !authorizedStaff(user, membership)) {
    await supabase.auth.signOut({ scope: 'local' });
    return { error: 'This account does not have active staff access. Contact your laboratory administrator.' };
  }
  revalidatePath('/staff');
  redirect('/staff');
}
export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient(true);
    await supabase.auth.signOut({ scope: 'local' });
  }
  redirect('/staff/login');
}
export async function performTicketAction(_previous: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireStaff(true);
  const input = parseStaffAction(form);
  if (!input) return { error: 'Invalid action. Check the ticket and enter a reason for holds or priority approval.' };
  const { error } = await supabase.rpc('staff_ticket_action', {
    p_ticket_id: input.id, p_expected_version: input.version, p_action: input.action, p_note: input.note,
  });
  if (error) {
    if (error.code === '40001') return { error: 'This ticket changed. Refresh the queue before trying again.' };
    return { error: 'Action not completed. Check that the operating session is open, the Counter is available, and the ticket is eligible. Refresh before retrying.' };
  }
  revalidatePath('/staff');
  return { success: 'Ticket updated.' };
}

export async function createAssistedTicket(_previous: AssistedState, form: FormData): Promise<AssistedState> {
  const { supabase } = await requireStaff(true);
  const input=parseAssistedInput(form);
  if(!input)return {error:'Check the client details, sample count, contact number, and analysis selections.'};
  const {data,error}=await supabase.rpc('create_intake_ticket',{
    p_request_id:input.requestId,p_client_name:input.name,p_company_name:input.company,
    p_contact_phone:input.phone,p_sample_category:input.category,p_sample_count:input.count,
    p_service_ids:input.services,p_urgency_declared:input.urgency,p_staff_assisted:true,
  });
  if(error||!data)return {error:'Ticket was not confirmed. Intake may be closed or a service unavailable. Retry with the same form; do not start a second submission after an uncertain response.'};
  revalidatePath('/staff');
  return {success:'Staff-assisted ticket created. Call the number verbally when ready.',ticketNumber:data.ticket_number,requestId:input.requestId};
}

export async function setHoliday(_previous: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireStaff(true);
  const date=form.get('date'), reason=form.get('reason'), operation=form.get('operation');
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||typeof reason!=='string'||reason.trim().length>200||!['close','reopen'].includes(String(operation))||(operation==='close'&&!reason.trim())) return {error:'Enter a date and a holiday reason (up to 200 characters).'};
  const {error}=await supabase.rpc('set_acceptance_holiday',{p_date:date,p_reason:reason.trim(),p_closed:operation==='close'});
  if(error)return {error:'Holiday update failed. Choose today or a future date and refresh before retrying.'};
  revalidatePath('/staff');return {success:'Shared holiday calendar updated. Both laboratories use this calendar.'};
}

export async function reconcileOfflineReceipt(input:{operationId:string;ticketId:string;version:number;receivedAt:string}):Promise<ActionState> {
  const {supabase}=await requireStaff(true);
  if(process.env.STAFF_OFFLINE_RECONCILIATION!=='true')return {error:'Offline reconciliation is not enabled.'};
  const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if(!uuid.test(input.operationId)||!uuid.test(input.ticketId)||!Number.isSafeInteger(input.version)||input.version<1||!Number.isFinite(Date.parse(input.receivedAt)))return {error:'Invalid offline record.'};
  const {error}=await supabase.rpc('reconcile_offline_receipt',{p_operation_id:input.operationId,p_ticket_id:input.ticketId,p_expected_version:input.version,p_recorded_at:input.receivedAt});
  if(error)return {error:error.code==='40001'?'Conflict: ticket changed. Review online; no overwrite applied.':'Not confirmed. Keep the pending record and retry after checking access and connectivity.'};
  revalidatePath('/staff');return {success:'Receipt reconciled.'};
}
