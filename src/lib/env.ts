/**
 * Safe browser-side environment configuration & startup validation.
 *
 * Only browser-safe public variables are read here. Server-only secrets
 * (such as SUPABASE_SERVICE_ROLE_KEY, SUPABASE_SECRET_KEY, SUPABASE_DB_PASSWORD,
 * and AI_GATEWAY_API_KEY) must never be prefixed with VITE_ or imported into
 * client bundles.
 */

export interface ClientEnvConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  appUrl: string;
  needleApiUrl: string;
  isSupabaseConfigured: boolean;
  missingPublicVars: string[];
}

function readPublicEnv(key: string): string {
  const env = import.meta.env as Record<string, unknown>;
  const raw = env[key];
  return typeof raw === 'string' ? raw.trim() : '';
}

function resolveAppUrl(): string {
  const configured = readPublicEnv('VITE_APP_URL');
  if (configured) return configured.replace(/\/$/, '');
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/$/, '');
  }
  return '';
}

export function loadClientEnv(): ClientEnvConfig {
  // Support both standard Vite public variables and Vercel Supabase integration names.
  // Never fall back to hardcoded production credentials.
  const supabaseUrl = readPublicEnv('VITE_SUPABASE_URL') || readPublicEnv('SUPABASE_URL');
  const supabaseAnonKey =
    readPublicEnv('VITE_SUPABASE_ANON_KEY') || readPublicEnv('SUPABASE_PUBLISHABLE_KEY');
  const appUrl = resolveAppUrl();
  const needleApiUrl = readPublicEnv('VITE_NEEDLE_API_URL').replace(/\/$/, '');

  const missingPublicVars: string[] = [];
  if (!supabaseUrl) missingPublicVars.push('VITE_SUPABASE_URL');
  if (!supabaseAnonKey) missingPublicVars.push('VITE_SUPABASE_ANON_KEY');

  const isSupabaseConfigured = Boolean(
    supabaseUrl &&
      supabaseAnonKey &&
      /^https?:\/\//i.test(supabaseUrl) &&
      supabaseAnonKey.length > 10
  );

  // Safe startup diagnostic: report missing variable names only, never values.
  // Local/demo mode remains functional via StorageService fallback.
  if (missingPublicVars.length > 0 && typeof console !== 'undefined') {
    const modeLabel = import.meta.env.PROD ? 'production' : 'development';
    console.warn(
      `[LinkOS] Missing browser configuration (${modeLabel}): ${missingPublicVars.join(', ')}. ` +
        'Authentication and server-backed features remain unavailable until configured.'
    );
  }

  return {
    supabaseUrl,
    supabaseAnonKey,
    appUrl,
    needleApiUrl,
    isSupabaseConfigured,
    missingPublicVars,
  };
}

export const clientEnv: ClientEnvConfig = loadClientEnv();
