import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Only public browser variables are read here. Service-role credentials
// (SUPABASE_SECRET_KEY) belong exclusively in server-side environments.
// The active project is the base Supabase pair; fall back to the legacy
// VITE_ names. The public fallback keeps Git-based Cloudflare builds working
// when Pages has stale or missing build variables; deployment variables still
// take precedence and may be used for another environment.
export const supabaseUrl =
  import.meta.env.SUPABASE_URL ||
  import.meta.env.VITE_SUPABASE_URL ||
  'https://gbhtrermfcoeunjqykbg.supabase.co';
export const supabaseAnonKey =
  import.meta.env.SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_Qgnp9koeCwOp7uiOqP5HTA_TEwI-fg5';

// Set VITE_APP_URL to the deployed HTTPS origin in production. The browser
// origin remains a safe fallback for local development and preview builds.
export const appUrl = (import.meta.env.VITE_APP_URL || window.location.origin).replace(/\/$/, '');

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseAnonKey && 
  supabaseUrl.startsWith('http') && 
  supabaseAnonKey.length > 10
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;
