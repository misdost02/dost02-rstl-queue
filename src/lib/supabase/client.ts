'use client';
import { createBrowserClient } from '@supabase/ssr';
import { getSupabaseEnvironment } from './environment';
export function createClient() {
  const { url, key } = getSupabaseEnvironment();
  return createBrowserClient(url, key);
}
