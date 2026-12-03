import 'server-only';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/environment';
import { authorizedStaff } from './authorization';
export async function requireStaff(writableCookies = false) {
  if (!isSupabaseConfigured()) redirect('/staff/login');
  const supabase = await createClient(writableCookies);
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user || user.is_anonymous !== false) redirect('/staff/login');
  const { data: membership, error } = await supabase.from('staff_members')
    .select('user_id,role,active').eq('user_id', user.id).maybeSingle();
  if (error || !authorizedStaff(user, membership)) redirect('/staff/login?access=denied');
  return { supabase, user, membership };
}
