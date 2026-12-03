import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getSupabaseEnvironment } from './environment';
// Read-only server-component client. Auth mutations/session refresh will be
// implemented in the Auth stage with explicit cookie-writing request handlers.
export async function createClient() {
  const { url, key } = getSupabaseEnvironment();
  const store = await cookies();
  return createServerClient(url, key, {
    cookies: { getAll: () => store.getAll(), setAll: () => {
      throw new Error('Session writes require an Auth request handler; not available in the scaffold.');
    } },
  });
}
