import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { isSupabaseConfigured, getSupabaseEnvironment } from '@/lib/supabase/environment';
// Cookie refresh only: authorization is always repeated on pages and actions.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (isSupabaseConfigured()) {
    const { url, key } = getSupabaseEnvironment();
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (values) => {
          values.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });
    // getUser verifies against Auth; never authorize using getSession alone.
    try { await supabase.auth.getUser(); } catch {
      // Fail closed at the page/action guard; public login remains reachable.
    }
  }
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
export const config = { matcher: ['/staff/:path*'] };
