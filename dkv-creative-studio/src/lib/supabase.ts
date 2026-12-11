import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

const hasValidUrl = (() => {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return ['https:', 'http:'].includes(parsed.protocol) && Boolean(parsed.hostname) && !parsed.search && !parsed.hash;
  } catch {
    return false;
  }
})();

export const isSupabaseConfigured = Boolean(
  hasValidUrl && anonKey && !url?.includes('your-project-ref') && !anonKey.includes('your-supabase'),
);

export const supabase = isSupabaseConfigured
  ? createClient<Database>(url!, anonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: typeof window === 'undefined' ? undefined : window.localStorage,
      },
      global: { headers: { 'X-Client-Info': 'dkv-creative-studio-foundation/1.0.0' } },
    })
  : null;
