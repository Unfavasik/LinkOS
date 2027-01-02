// @ts-nocheck
import { createClient } from 'jsr:@supabase/supabase-js@2';

declare const Deno: {
  serve: (handler: (req: Request) => Response | Promise<Response>) => void;
  env: { get: (key: string) => string | undefined };
};

const DEFAULT_ALLOWED_ORIGINS = [
  'https://linkos-app.pages.dev',
  'https://linkos.app',
  'https://www.linkos.app',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
];
const MAX_AUTH_BODY_BYTES = 16 * 1024;

const PREVIEW_ORIGIN_PATTERN = /^https:\/\/[a-z0-9-]+\.linkos-app\.pages\.dev$/;
const MAX_AUTH_REQUESTS_PER_MINUTE = 60;

function getAllowedOrigins(): Set<string> {
  const extra = (Deno.env.get('ALLOWED_ORIGINS') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return new Set([...DEFAULT_ALLOWED_ORIGINS, ...extra]);
}

function isOriginAllowed(origin: string | null): boolean {
  if (!origin) return false;
  return getAllowedOrigins().has(origin) || PREVIEW_ORIGIN_PATTERN.test(origin);
}

function buildCorsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
  if (isOriginAllowed(origin) && origin) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

function getClientKey(req: Request): string {
  const cfIp = (req.headers.get('cf-connecting-ip') || '').trim();
  if (cfIp) return cfIp.slice(0, 128);
  const rawXff = (req.headers.get('x-forwarded-for') || '').trim();
  if (rawXff) {
    const parts = rawXff.split(',').map((s) => s.trim()).filter(Boolean);
    const last = parts[parts.length - 1];
    if (last) return last.slice(0, 128);
  }
  return 'unknown';
}

function jsonResponse(body: Record<string, unknown>, status = 200, origin: string | null = null): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...buildCorsHeaders(origin),
      'content-type': 'application/json',
      'cache-control': 'no-store',
    },
  });
}

function normalizeUsername(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^@+/, '').toLowerCase();
}

function normalizeEmail(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase();
}

function escapeIlike(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = buildCorsHeaders(origin);
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ status: 'error', message: 'Method not allowed' }, 405, origin);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')?.trim();
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim();
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')?.trim();
  if (!supabaseUrl || !serviceRoleKey || !anonKey) {
    return jsonResponse({ status: 'error', message: 'Auth service not configured' }, 500, origin);
  }

  let payload: Record<string, unknown> = {};
  try {
    const rawBody = await req.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_AUTH_BODY_BYTES) {
      return jsonResponse({ status: 'error', message: 'Request body too large' }, 413, origin);
    }
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return jsonResponse({ status: 'error', message: 'Invalid JSON body' }, 400, origin);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Server-side per-IP rate limiting (shares auth_identifier_check_log)
  const clientKey = getClientKey(req);
  const oneMinuteAgo = new Date(Date.now() - 60_000).toISOString();
  const { count: recentCount } = await adminClient
    .from('auth_identifier_check_log')
    .select('id', { count: 'exact', head: true })
    .eq('client_key', clientKey)
    .gte('created_at', oneMinuteAgo);
  if (typeof recentCount === 'number' && recentCount >= MAX_AUTH_REQUESTS_PER_MINUTE) {
    return jsonResponse({ status: 'rate_limited', message: 'Too many attempts. Please try again later.' }, 429, origin);
  }
  await adminClient.from('auth_identifier_check_log').insert({ client_key: clientKey });

  const { data: sysSettings } = await adminClient
    .from('system_settings')
    .select('maintenance_mode')
    .eq('id', 'global')
    .maybeSingle();
  const isMaintenanceMode = Boolean(sysSettings?.maintenance_mode);

  const isActiveAdminEmail = async (email: string): Promise<boolean> => {
    const cleaned = email.trim().toLowerCase();
    if (!cleaned) return false;
    const { data: adminRow } = await adminClient
      .from('admins')
      .select('email')
      .ilike('email', escapeIlike(cleaned))
      .eq('is_active', true)
      .limit(1)
      .maybeSingle();
    return Boolean(adminRow?.email);
  };

  if (payload.action === 'check_email') {
    const email = normalizeEmail(payload.email);
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({ exists: false }, 200, origin);
    }
    if (isMaintenanceMode) {
      const isAdmin = await isActiveAdminEmail(email);
      if (!isAdmin) {
        return jsonResponse({ exists: false, status: 'maintenance_mode' }, 503, origin);
      }
      return jsonResponse({ exists: true }, 200, origin);
    }
    const { data: profileRow } = await adminClient
      .from('user_profiles')
      .select('user_id')
      .ilike('email', escapeIlike(email))
      .limit(1)
      .maybeSingle();
    if (profileRow?.user_id) {
      return jsonResponse({ exists: true }, 200, origin);
    }
    return jsonResponse({ exists: false }, 200, origin);
  }

  if (payload.action === 'check_username') {
    const username = normalizeUsername(payload.username);
    if (!username || !/^[a-z0-9][a-z0-9-]{2,28}[a-z0-9]$/.test(username)) {
      return jsonResponse({ exists: false }, 200, origin);
    }
    const { data: profileRow } = await adminClient
      .from('user_profiles')
      .select('user_id, email')
      .ilike('username', escapeIlike(username))
      .limit(1)
      .maybeSingle();
    if (isMaintenanceMode) {
      const email = typeof profileRow?.email === 'string' ? profileRow.email : '';
      const isAdmin = email ? await isActiveAdminEmail(email) : false;
      if (!isAdmin) {
        return jsonResponse({ exists: false, status: 'maintenance_mode' }, 503, origin);
      }
      return jsonResponse({ exists: true }, 200, origin);
    }
    return jsonResponse({ exists: Boolean(profileRow?.user_id) }, 200, origin);
  }

  const username = normalizeUsername(payload.username);
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (!username || !/^[a-z0-9][a-z0-9-]{2,28}[a-z0-9]$/.test(username)) {
    return jsonResponse({ status: 'not_found' }, 200, origin);
  }
  if (!password) {
    return jsonResponse({ status: 'error', message: 'Password is required' }, 400, origin);
  }

  const { data: profileRow, error: lookupError } = await adminClient
    .from('user_profiles')
    .select('user_id, email')
    .ilike('username', escapeIlike(username))
    .limit(1)
    .maybeSingle();

  if (lookupError) {
    return jsonResponse({ status: 'error', message: 'Could not look up account' }, 500, origin);
  }
  if (!profileRow) {
    if (isMaintenanceMode) {
      return jsonResponse(
        {
          status: 'maintenance_mode',
          message: 'Server is temporarily down for maintenance. Only administrators can sign in right now.',
        },
        503,
        origin,
      );
    }
    return jsonResponse({ status: 'not_found' }, 200, origin);
  }

  let loginEmail = typeof profileRow.email === 'string' ? profileRow.email.trim().toLowerCase() : '';
  if (!loginEmail && profileRow.user_id) {
    const { data: authUserData } = await adminClient.auth.admin.getUserById(String(profileRow.user_id));
    loginEmail = authUserData?.user?.email?.trim().toLowerCase() || '';
  }

  if (!loginEmail) {
    return jsonResponse({ status: 'not_found' }, 200, origin);
  }

  if (isMaintenanceMode) {
    const isAdmin = await isActiveAdminEmail(loginEmail);
    if (!isAdmin) {
      return jsonResponse(
        {
          status: 'maintenance_mode',
          message: 'Server is temporarily down for maintenance. Only administrators can sign in right now.',
        },
        503,
        origin,
      );
    }
  }

  const anonClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: signInData, error: authError } = await anonClient.auth.signInWithPassword({
    email: loginEmail,
    password,
  });

  if (authError) {
    const msg = authError.message || '';
    if (/invalid login credentials/i.test(msg)) {
      return jsonResponse({ status: 'wrong_password' }, 200, origin);
    }
    if (/email not confirmed/i.test(msg)) {
      return jsonResponse({ status: 'email_not_confirmed' }, 200, origin);
    }
    if (/rate limit|too many/i.test(msg)) {
      return jsonResponse({ status: 'rate_limited' }, 200, origin);
    }
    return jsonResponse({ status: 'error', message: 'Authentication failed' }, 400, origin);
  }

  if (!signInData.session) {
    return jsonResponse({ status: 'error', message: 'Sign-in did not return a session' }, 500, origin);
  }

  return jsonResponse({
    status: 'ok',
    session: {
      access_token: signInData.session.access_token,
      refresh_token: signInData.session.refresh_token,
    },
  }, 200, origin);
});
