import type { SupabaseClient } from '@supabase/supabase-js';
const storageKey = 'rstl.intake.request.v1';
export function getRequestToken(storage: Pick<Storage,'getItem'|'setItem'>, uuid: () => string) {
  const existing = storage.getItem(storageKey);
  if (existing && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(existing)) return existing;
  const token = uuid();
  storage.setItem(storageKey, token); // Persist BEFORE RPC so a retry uses the same ID.
  return token;
}
export function clearRequestToken(storage: Pick<Storage,'removeItem'>) { storage.removeItem(storageKey); }
export async function ensureAnonymousClient(client: SupabaseClient) {
  const { data: { session }, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw new Error('Your session could not be checked. Please retry.');
  if (session) {
    // getSession is only a hint; verify the identity before reusing it.
    const { data: { user }, error } = await client.auth.getUser();
    if (error || !user) throw new Error('Your session could not be verified. Ask staff for assistance.');
    if (user.is_anonymous !== true) throw new Error('This browser has a signed-in account. Use a separate browser profile for client check-in; your account has not been replaced.');
    return user;
  }
  const { data: { user }, error } = await client.auth.signInAnonymously();
  if (error || !user || user.is_anonymous !== true) throw new Error('Login-free check-in is unavailable. Please speak with staff at the Counter.');
  return user;
}
