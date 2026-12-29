import { extractMetadataUsername } from './accountUsername';
import { isSupabaseAuthStorageKey } from './volatileStorage';

export interface PersistedAuthUser {
  id: string;
  email: string;
  username?: string;
  business_name?: string;
  plan?: string;
}

export interface SupabaseSessionLike {
  access_token?: string;
  refresh_token?: string;
  expires_at?: number;
  user?: {
    id?: string;
    email?: string | null;
    user_metadata?: Record<string, unknown> | null;
  } | null;
}

function readExpectedSupabaseProjectRef(): string | null {
  const viteEnv =
    typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string | undefined> }).env
      ? ((import.meta as { env?: Record<string, string | undefined> }).env as Record<string, string | undefined>)
      : {};
  const nodeEnv =
    typeof process !== 'undefined' && process.env
      ? (process.env as Record<string, string | undefined>)
      : {};
  const rawUrl = (viteEnv.VITE_SUPABASE_URL || nodeEnv.VITE_SUPABASE_URL || '').trim();
  if (!rawUrl) return null;
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    const match = host.match(/^([a-z0-9-]+)\.supabase\.(?:co|in|net)$/i);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

/**
 * Synchronously reads a persisted Supabase auth session from browser storage
 * so page reloads, public<->dashboard transitions, and slow mobile networks
 * never flash a logged-out state or boot a signed-in user to /login.
 */
export function readPersistedSupabaseSessionUser(
  storage: Pick<Storage, 'length' | 'key' | 'getItem'> | null | undefined,
): PersistedAuthUser | null {
  if (!storage) return null;

  const expectedRef = readExpectedSupabaseProjectRef();
  const expectedKey = expectedRef ? `sb-${expectedRef}-auth-token` : null;

  try {
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!key || !isSupabaseAuthStorageKey(key)) continue;
      // Skip PKCE code-verifier keys
      if (key.includes('code-verifier')) continue;
      // Ignore stale tokens from other Supabase projects when project URL is configured.
      if (expectedKey && key !== expectedKey) continue;

      const raw = storage.getItem(key);
      if (!raw) continue;

      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        continue;
      }

      const candidate = extractSessionCandidate(parsed);
      if (!candidate?.user?.id) continue;
      if (
        typeof candidate.expires_at === 'number' &&
        Number.isFinite(candidate.expires_at) &&
        candidate.expires_at * 1000 <= Date.now()
      ) {
        return null;
      }

      const meta = candidate.user.user_metadata ?? undefined;
      const username = extractMetadataUsername(meta) || undefined;
      const businessName =
        typeof meta?.business_name === 'string' && meta.business_name.trim()
          ? meta.business_name.trim()
          : typeof meta?.full_name === 'string' && meta.full_name.trim()
            ? meta.full_name.trim()
            : undefined;

      return {
        id: String(candidate.user.id),
        email: String(candidate.user.email || ''),
        username,
        business_name: businessName,
      };
    }
  } catch {
    return null;
  }

  return null;
}

function extractSessionCandidate(parsed: unknown): SupabaseSessionLike | null {
  if (!parsed || typeof parsed !== 'object') return null;
  const obj = parsed as Record<string, unknown>;

  if (obj.user && typeof obj.user === 'object') {
    return obj as SupabaseSessionLike;
  }
  if (obj.currentSession && typeof obj.currentSession === 'object') {
    return obj.currentSession as SupabaseSessionLike;
  }
  if (obj.session && typeof obj.session === 'object') {
    return obj.session as SupabaseSessionLike;
  }
  return null;
}

/**
 * Decides whether a Supabase auth state change event should clear the app's
 * active user. Only explicit SIGNED_OUT should clear an authenticated session;
 * transient INITIAL_SESSION(null) or token-refresh races must never log users out.
 */
export function shouldClearActiveUserOnAuthEvent(
  event: string,
  session: SupabaseSessionLike | null | undefined,
): boolean {
  if (event === 'SIGNED_OUT') return true;
  if (session?.user?.id) return false;
  return false;
}

/**
 * Merges a newly observed auth user with previously cached identity fields
 * so background token refreshes or sub-page listeners never wipe username/plan.
 */
export function mergeActiveUserIdentity<T extends PersistedAuthUser>(
  previous: T | null | undefined,
  incoming: PersistedAuthUser,
): PersistedAuthUser {
  const sameUser = Boolean(previous && previous.id === incoming.id);
  return {
    id: incoming.id,
    email: incoming.email || (sameUser ? previous?.email || '' : ''),
    username: incoming.username || (sameUser ? previous?.username : undefined),
    business_name: incoming.business_name || (sameUser ? previous?.business_name : undefined),
    plan: incoming.plan || (sameUser ? previous?.plan : undefined),
  };
}

/**
 * Determines whether DashboardLayout should redirect to /login.
 * Only redirect when there is genuinely NO active user, NO persisted Supabase
 * session, and Supabase did not simply time out / hit a network hiccup.
 */
export function shouldRedirectDashboardToLogin(params: {
  activeUser: PersistedAuthUser | null;
  sessionUser: PersistedAuthUser | null;
  persistedStorageUser: PersistedAuthUser | null;
  hadNetworkError: boolean;
}): boolean {
  if (params.activeUser?.id) return false;
  if (params.sessionUser?.id) return false;
  if (params.persistedStorageUser?.id) return false;
  if (params.hadNetworkError) return false;
  return true;
}

const AUTH_ROUTE_PREFIXES = ['/auth', '/login', '/signup', '/reset-password'];

export function safePostAuthPath(value: string | null, fallback: string): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return fallback;
  }
  const pathname = (value.split(/[?#]/)[0].replace(/\/+$/, '') || '/').toLowerCase();
  if (AUTH_ROUTE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return fallback;
  }
  return value;
}

export function resolveAuthRedirect(redirectParam: string | null, isAdmin: boolean): string {
  if (isAdmin) {
    const isDashboardRedirect =
      redirectParam === '/dashboard' || Boolean(redirectParam?.startsWith('/dashboard/'));
    if (!redirectParam || isDashboardRedirect) return '/admin';
    return safePostAuthPath(redirectParam, '/admin');
  }
  return safePostAuthPath(redirectParam, '/dashboard');
}

export function buildLoginRedirectUrl(pathname: string, search = ''): string {
  const target = safePostAuthPath(`${pathname}${search}`, '/dashboard');
  return `/login?redirect=${encodeURIComponent(target)}`;
}


