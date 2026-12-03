'use server';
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
