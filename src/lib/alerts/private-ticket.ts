import type { SupabaseClient } from '@supabase/supabase-js';
import { ticketColumns, type ClientTicket } from '@/lib/intake/types';
export async function readPrivateTicket(client: SupabaseClient, ticketId: string, expectedOwner: string|null) {
  const {data:{user},error:authError}=await client.auth.getUser();
  if(authError)throw new Error('Identity verification unavailable');
  if(!user||user.is_anonymous!==true||(expectedOwner&&expectedOwner!==user.id))return null;
  const {data,error}=await client.from('intake_tickets').select<string, ClientTicket>(ticketColumns)
    .eq('id',ticketId).eq('client_user_id',user.id).single();
  if(error||!data)throw new Error('Private ticket unavailable');
  if(data.id!==ticketId)throw new Error('Unexpected ticket identity');
  return {owner:user.id,ticket:data as ClientTicket};
}
