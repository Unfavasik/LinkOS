// @ts-nocheck
import { createClient } from 'jsr:@supabase/supabase-js@2';

declare const Deno: {
  serve: (handler: (req: Request) => Response | Promise<Response>) => void;
  env: { get: (key: string) => string | undefined };
};

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'content-type': 'application/json',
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
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ status: 'error', message: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')?.trim();
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim();
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')?.trim();
  if (!supabaseUrl || !serviceRoleKey || !anonKey) {
    return jsonResponse({ status: 'error', message: 'Auth service not configured' }, 500);
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ status: 'error', message: 'Invalid JSON body' }, 400);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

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
      return jsonResponse({ exists: false });
    }
    if (isMaintenanceMode) {
      const isAdmin = await isActiveAdminEmail(email);
      if (!isAdmin) {
        return jsonResponse({ exists: false, status: 'maintenance_mode' }, 503);
      }
      return jsonResponse({ exists: true });
    }
    const { data: profileRow } = await adminClient
      .from('user_profiles')
      .select('user_id')
      .ilike('email', escapeIlike(email))
      .limit(1)
      .maybeSingle();
    if (profileRow?.user_id) {
      return jsonResponse({ exists: true });
    }
    return jsonResponse({ exists: false });
  }

  if (payload.action === 'check_username') {
    const username = normalizeUsername(payload.username);
    if (!username || !/^[a-z0-9][a-z0-9-]{2,28}[a-z0-9]$/.test(username)) {
      return jsonResponse({ exists: false });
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
        return jsonResponse({ exists: false, status: 'maintenance_mode' }, 503);
      }
      return jsonResponse({ exists: true });
    }
    return jsonResponse({ exists: Boolean(profileRow?.user_id) });
  }

  const username = normalizeUsername(payload.username);
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (!username || !/^[a-z0-9][a-z0-9-]{2,28}[a-z0-9]$/.test(username)) {
    return jsonResponse({ status: 'not_found' });
  }
  if (!password) {
    return jsonResponse({ status: 'error', message: 'Password is required' }, 400);
  }

  const { data: profileRow, error: lookupError } = await adminClient
    .from('user_profiles')
    .select('user_id, email')
    .ilike('username', escapeIlike(username))
    .limit(1)
    .maybeSingle();

  if (lookupError) {
    return jsonResponse({ status: 'error', message: 'Could not look up account' }, 500);
  }
  if (!profileRow) {
    if (isMaintenanceMode) {
      return jsonResponse(
        {
          status: 'maintenance_mode',
          message: 'Server is temporarily down for maintenance. Only administrators can sign in right now.',
        },
        503,
      );
    }
    return jsonResponse({ status: 'not_found' });
  }

  let loginEmail = typeof profileRow.email === 'string' ? profileRow.email.trim().toLowerCase() : '';
  if (!loginEmail && profileRow.user_id) {
    const { data: authUserData } = await adminClient.auth.admin.getUserById(String(profileRow.user_id));
    loginEmail = authUserData?.user?.email?.trim().toLowerCase() || '';
  }

  if (!loginEmail) {
    return jsonResponse({ status: 'not_found' });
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
      return jsonResponse({ status: 'wrong_password' });
    }
    if (/email not confirmed/i.test(msg)) {
      return jsonResponse({ status: 'email_not_confirmed' });
    }
    if (/rate limit|too many/i.test(msg)) {
      return jsonResponse({ status: 'rate_limited' });
    }
    return jsonResponse({ status: 'error', message: msg });
  }

  if (!signInData.session) {
    return jsonResponse({ status: 'error', message: 'Sign-in did not return a session' });
  }

  return jsonResponse({
    status: 'ok',
    session: {
      access_token: signInData.session.access_token,
      refresh_token: signInData.session.refresh_token,
    },
  });
});
