import {createClient, type SupabaseClient} from '@supabase/supabase-js';

export const EXPECTED_SUPABASE_URL = 'https://bbsehuthtmtwxopcwfje.supabase.co';

const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const envAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

/**
 * Supabase URL-i env-dən oxunur; boşdursa "Zztrend" layihəsinin ictimai URL-i istifadə olunur.
 * Anon açar (VITE_SUPABASE_ANON_KEY) heç vaxt koda yazılmır.
 */
export const SUPABASE_URL = envUrl || EXPECTED_SUPABASE_URL;
export const isSupabaseConfigured = Boolean(SUPABASE_URL && envAnonKey);

export function getMissingSupabaseConfigError(): string | null {
  if (!envAnonKey) {
    return 'Supabase anon açarı (VITE_SUPABASE_ANON_KEY) mühit dəyişənlərində təyin edilməyib.';
  }
  return null;
}

const noStoreFetch: typeof fetch = (input, init) => {
  const headers = new Headers(init?.headers);
  headers.set('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
  headers.set('Pragma', 'no-cache');
  headers.set('Expires', '0');

  return fetch(input, {
    ...init,
    cache: 'no-store',
    headers,
  });
};

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_URL, envAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        fetch: noStoreFetch,
      },
    });
  }
  return cachedClient;
}
