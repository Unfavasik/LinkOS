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
  supabaseStorageKey?: string;
  appUrl: string;
  isSupabaseConfigured: boolean;
  missingPublicVars: string[];
}

function readPublicEnv(key: string): string {
  const env = (import.meta.env ?? {}) as Record<string, unknown>;
  const raw = env[key];
  return typeof raw === 'string' ? raw.trim() : '';
}

function resolveAppUrl(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }
  const configured = readPublicEnv('VITE_APP_URL') || readPublicEnv('VITE_SITE_URL');
  if (configured) return configured.replace(/\/+$/, '');
  return '';
}

function extractSupabaseProjectRef(url: string): string | null {
  const match = url.match(/^https?:\/\/([a-z0-9-]+)\.supabase\.(?:co|in)/i);
  return match ? match[1].toLowerCase() : null;
}

export function loadClientEnv(): ClientEnvConfig {
  // Support both standard Vite public variables and Vercel Supabase integration names.
  // Never fall back to hardcoded production credentials.
  const rawSupabaseUrl = readPublicEnv('VITE_SUPABASE_URL') || readPublicEnv('SUPABASE_URL');
  const supabaseAnonKey =
    readPublicEnv('VITE_SUPABASE_ANON_KEY') || readPublicEnv('SUPABASE_PUBLISHABLE_KEY');
  const appUrl = resolveAppUrl();

  const useLocalProxy =
    readPublicEnv('VITE_LOCAL_SUPABASE_PROXY') === 'true' &&
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  const projectRef = rawSupabaseUrl ? extractSupabaseProjectRef(rawSupabaseUrl) : null;
  const supabaseUrl = useLocalProxy
    ? `${window.location.origin.replace(/\/+$/, '')}/__supabase`
    : rawSupabaseUrl;
  const supabaseStorageKey = useLocalProxy && projectRef ? `sb-${projectRef}-auth-token` : undefined;

  const missingPublicVars: string[] = [];
  if (!rawSupabaseUrl) missingPublicVars.push('VITE_SUPABASE_URL');
  if (!supabaseAnonKey) missingPublicVars.push('VITE_SUPABASE_ANON_KEY');

  const isSupabaseConfigured = Boolean(
    rawSupabaseUrl &&
      supabaseAnonKey &&
      /^https?:\/\//i.test(rawSupabaseUrl) &&
      supabaseAnonKey.length > 10
  );

  // Safe startup diagnostic: report missing variable names only, never values.
  // Local/demo mode remains functional via StorageService fallback.
  if (missingPublicVars.length > 0 && typeof console !== 'undefined') {
    const modeLabel = import.meta.env?.PROD ? 'production' : 'development';
    console.warn(
      `[LinkOS] Missing browser configuration (${modeLabel}): ${missingPublicVars.join(', ')}. ` +
        'Authentication and server-backed features remain unavailable until configured.'
    );
  }

  return {
    supabaseUrl,
    supabaseAnonKey,
    supabaseStorageKey,
    appUrl,
    isSupabaseConfigured,
    missingPublicVars,
  };
}

export const clientEnv: ClientEnvConfig = loadClientEnv();
