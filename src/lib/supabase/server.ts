import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getSupabaseEnvironment } from './environment';
// Server Components use the read-only default. Server Actions explicitly opt in
// to writing refreshed/auth cookies. The request proxy handles read-page refresh.
export async function createClient(writableCookies = false) {
  const { url, key } = getSupabaseEnvironment();
  const store = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (values) => {
        if (writableCookies) values.forEach(({ name, value, options }) => store.set(name, value, options));
      },
    },
  });
}
