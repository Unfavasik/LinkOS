import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { clientEnv } from './env';
import { supabaseAuthStorage } from './volatileStorage';

// Only browser-safe public variables are read via clientEnv.
// Server-only secrets (SUPABASE_SERVICE_ROLE_KEY, SUPABASE_SECRET_KEY) belong
// exclusively in server environments and never enter the browser bundle.
export const supabaseUrl = clientEnv.supabaseUrl;
export const supabaseAnonKey = clientEnv.supabaseAnonKey;
export const appUrl = clientEnv.appUrl;
export const isSupabaseConfigured = clientEnv.isSupabaseConfigured;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        storage: supabaseAuthStorage,
        ...(clientEnv.supabaseStorageKey ? { storageKey: clientEnv.supabaseStorageKey } : {}),
      },
    })
  : null;
