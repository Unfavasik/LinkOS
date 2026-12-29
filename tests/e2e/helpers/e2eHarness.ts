import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { chromium, type Browser, type BrowserContext, type Page, type Route } from 'playwright-core';

export type E2ERole = 'guest' | 'member' | 'owner' | 'admin' | 'support';

export interface RecordedSupabaseRequest {
  method: string;
  pathname: string;
  search: string;
}

export interface RoleSessionOptions {
  role: E2ERole;
  viewport?: 'desktop' | 'mobile';
  plan?: 'free' | 'starter' | 'pro';
  pausedWebsiteCount?: number;
  username?: string;
  accountUsername?: string;
  email?: string;
  displayName?: string;
  businessName?: string;
  darkMode?: boolean;
  /** Optional custom login credentials accepted by /auth/v1/token?grant_type=password */
  loginAsRole?: E2ERole;
}

export interface E2EServerHandle {
  baseUrl: string;
  browser: Browser;
  close: () => Promise<void>;
}

const ROOT = process.cwd();
const CHROME_PATH = '/usr/bin/google-chrome';

function getSupabaseProjectRef(): string | null {
  try {
    const envPath = path.join(ROOT, '.env.local');
    if (!fs.existsSync(envPath)) return null;
    const raw = fs.readFileSync(envPath, 'utf8');
    const line = raw
      .split(/\r?\n/)
      .find((l) => l.trim().startsWith('VITE_SUPABASE_URL='));
    if (!line) return null;
    const urlVal = line.slice('VITE_SUPABASE_URL='.length).trim().replace(/^["']|["']$/g, '');
    const match = urlVal.match(/^https?:\/\/([a-z0-9-]+)\.supabase\.(?:co|in|net)/i);
    return match ? match[1].toLowerCase() : null;
  } catch {
    return null;
  }
}

async function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      if (addr && typeof addr === 'object') {
        const port = addr.port;
        srv.close(() => resolve(port));
      } else {
        srv.close(() => reject(new Error('Failed to allocate free port')));
      }
    });
  });
}

async function waitForServer(url: string, timeoutMs = 30_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Server not ready yet
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for Vite server at ${url}`);
}

export async function startE2EHarness(): Promise<E2EServerHandle> {
  const port = await getFreePort();
  const baseUrl = `http://localhost:${port}`;
  const viteBin = path.join(ROOT, 'node_modules/vite/bin/vite.js');

  const proc: ChildProcess = spawn(
    process.execPath,
    [viteBin, '--port', String(port), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'],
    {
      cwd: ROOT,
      env: { ...process.env, DISABLE_HMR: 'true', VITE_LOCAL_SUPABASE_PROXY: 'true' },
      stdio: 'pipe',
    },
  );

  let stderr = '';
  proc.stderr?.on('data', (chunk) => {
    stderr += String(chunk);
  });

  try {
    await waitForServer(baseUrl, 30_000);
  } catch (err) {
    proc.kill('SIGTERM');
    throw new Error(`${err instanceof Error ? err.message : String(err)}\n${stderr}`);
  }

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  return {
    baseUrl,
    browser,
    close: async () => {
      await browser.close().catch(() => undefined);
      if (proc.exitCode === null && proc.signalCode === null) {
        proc.kill('SIGTERM');
        await new Promise((r) => setTimeout(r, 250));
        if (proc.exitCode === null && proc.signalCode === null) {
          proc.kill('SIGKILL');
        }
      }
    },
  };
}

function buildUserIdentity(opts: RoleSessionOptions) {
  const role = opts.role;
  const isAdmin = role === 'owner' || role === 'admin' || role === 'support';
  const id = isAdmin ? `admin_${role}_uid_1` : 'member_uid_1';
  const email =
    opts.email ??
    (isAdmin ? `${role}@linkos-test.local` : 'merchant@linkos-test.local');
  const accountUsername =
    opts.accountUsername ?? (isAdmin ? `${role}_user` : 'urbanbrew');
  const pageUsername = opts.username ?? 'urbanbrewcafe';
  const businessName = opts.businessName ?? 'Urban Brew Cafe';
  const displayName = opts.displayName ?? (isAdmin ? `${role.toUpperCase()} Admin` : 'Anant');
  const plan = opts.plan ?? 'free';

  return {
    id,
    email,
    accountUsername,
    pageUsername,
    businessName,
    displayName,
    plan,
    isAdmin,
    adminRole: isAdmin ? role : null,
  };
}

function makeFakeJwt(sub: string, email: string): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      sub,
      email,
      role: 'authenticated',
      exp: Math.floor(Date.now() / 1000) + 3600,
    }),
  ).toString('base64url');
  return `${header}.${payload}.e2etestsignature`;
}

export async function createRoleSession(
  handle: E2EServerHandle,
  opts: RoleSessionOptions,
): Promise<{
  context: BrowserContext;
  page: Page;
  requests: RecordedSupabaseRequest[];
  clearRequests: () => void;
  close: () => Promise<void>;
}> {
  const viewport =
    opts.viewport === 'mobile' ? { width: 390, height: 844 } : { width: 1280, height: 800 };

  const context = await handle.browser.newContext({ viewport });
  const requests: RecordedSupabaseRequest[] = [];
  const projectRef = getSupabaseProjectRef();
  const storageKey = projectRef ? `sb-${projectRef}-auth-token` : 'supabase.auth.token';

  let activeIdentity = opts.role === 'guest' ? null : buildUserIdentity(opts);

  await context.addInitScript(
    ({ key, identity, darkMode }) => {
      try {
        window.localStorage.setItem('linkos-splash-seen', '1');
        if (darkMode) {
          window.localStorage.setItem('linkos:app_theme', 'dark');
          document.documentElement.classList.add('dark');
        } else {
          window.localStorage.setItem('linkos:app_theme', 'light');
          document.documentElement.classList.remove('dark');
        }
        if (identity) {
          const sessionPayload = {
            access_token: identity.accessToken,
            refresh_token: 'e2e-refresh-token',
            token_type: 'bearer',
            expires_in: 3600,
            expires_at: Math.floor(Date.now() / 1000) + 3600,
            user: {
              id: identity.id,
              aud: 'authenticated',
              role: 'authenticated',
              email: identity.email,
              user_metadata: {
                username: identity.accountUsername,
                full_name: identity.displayName,
                business_name: identity.businessName,
              },
            },
          };
          window.localStorage.setItem(key, JSON.stringify(sessionPayload));
        } else {
          window.localStorage.removeItem(key);
          window.localStorage.removeItem('supabase.auth.token');
        }
      } catch {
        // Ignore storage errors
      }
    },
    {
      key: storageKey,
      darkMode: Boolean(opts.darkMode),
      identity: activeIdentity
        ? {
            ...activeIdentity,
            accessToken: makeFakeJwt(activeIdentity.id, activeIdentity.email),
          }
        : null,
    },
  );

  const fulfillJson = async (route: Route, body: unknown, status = 200) => {
    await route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify(body),
    });
  };

  await context.route('**/__supabase/**', async (route) => {
    const req = route.request();
    const urlObj = new URL(req.url());
    const pathname = urlObj.pathname.replace(/^\/__supabase/, '');
    const accept = (req.headers()['accept'] || '').toLowerCase();
    const wantsObject = accept.includes('application/vnd.pgrst.object+json');

    requests.push({
      method: req.method(),
      pathname,
      search: urlObj.search,
    });

    // Auth endpoints
    if (pathname === '/auth/v1/user') {
      if (!activeIdentity) {
        return fulfillJson(route, { message: 'not authenticated' }, 401);
      }
      if (req.method() === 'PUT') {
        return fulfillJson(route, { user: activeIdentity });
      }
      return fulfillJson(route, {
        id: activeIdentity.id,
        aud: 'authenticated',
        role: 'authenticated',
        email: activeIdentity.email,
        user_metadata: {
          username: activeIdentity.accountUsername,
          full_name: activeIdentity.displayName,
          business_name: activeIdentity.businessName,
        },
      });
    }

    if (pathname === '/auth/v1/token') {
      const targetRole = opts.loginAsRole ?? (opts.role === 'guest' ? 'member' : opts.role);
      const nextId = buildUserIdentity({ ...opts, role: targetRole });
      activeIdentity = nextId;
      const accessToken = makeFakeJwt(nextId.id, nextId.email);
      return fulfillJson(route, {
        access_token: accessToken,
        token_type: 'bearer',
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        refresh_token: 'e2e-refresh-token',
        user: {
          id: nextId.id,
          aud: 'authenticated',
          role: 'authenticated',
          email: nextId.email,
          user_metadata: {
            username: nextId.accountUsername,
            full_name: nextId.displayName,
            business_name: nextId.businessName,
          },
        },
      });
    }

    if (pathname === '/auth/v1/logout') {
      activeIdentity = null;
      return fulfillJson(route, {});
    }

    if (pathname.startsWith('/auth/v1/factors') || pathname.startsWith('/auth/v1/mfa')) {
      return fulfillJson(route, {
        currentLevel: 'aal1',
        nextLevel: 'aal1',
        totp: [],
        all: [],
      });
    }

    // RPC endpoints
    if (pathname === '/rest/v1/rpc/sync_my_plan_lifecycle') {
      return fulfillJson(route, { ok: true, newly_paused: 0, restored_count: 0, plan_status: 'active' });
    }

    if (pathname === '/rest/v1/rpc/check_username_available' || pathname === '/rest/v1/rpc/is_linkos_username_available') {
      let bodyText = '';
      try {
        bodyText = req.postData() || '';
      } catch {
        bodyText = '';
      }
      const takenNames = ['taken', 'admin', 'dashboard', 'settings', 'login'];
      const isTaken = takenNames.some((t) => bodyText.includes(`"${t}"`));
      return fulfillJson(route, !isTaken);
    }

    if (pathname === '/rest/v1/rpc/redeem_linkos_admin_invite') {
      return fulfillJson(route, wantsObject ? null : []);
    }

    // PostgREST tables
    if (pathname === '/rest/v1/admins') {
      if (activeIdentity?.isAdmin && activeIdentity.adminRole) {
        const record = {
          id: activeIdentity.id,
          email: activeIdentity.email,
          role: activeIdentity.adminRole,
          is_active: true,
          display_name: activeIdentity.displayName,
          avatar_url: null,
        };
        return fulfillJson(route, wantsObject ? record : [record]);
      }
      return fulfillJson(route, wantsObject ? null : []);
    }

    if (pathname === '/rest/v1/profiles' || pathname === '/rest/v1/public_profiles') {
      if (!activeIdentity && pathname === '/rest/v1/profiles') {
        return fulfillJson(route, wantsObject ? null : []);
      }
      const idSource = activeIdentity ?? buildUserIdentity({ ...opts, role: 'member' });
      const profileRow = {
        id: `profile_${idSource.id}`,
        user_id: idSource.id,
        business_name: idSource.businessName,
        username: idSource.pageUsername,
        account_username: idSource.accountUsername,
        category: 'Cafe & Bakery',
        description: 'Specialty coffee and fresh pastries.',
        logo_url: '/images/cafe/logo.webp',
        avatar_url: '/images/avatars/jonna-01.svg',
        phone: '+91 9876543210',
        whatsapp: '+91 9876543210',
        email: idSource.email,
        website: 'https://linkos.app',
        address: '12 Park Street',
        city: 'Kolkata',
        state: 'WB',
        country: 'India',
        theme: 'neutral',
        accent_color: '#007AFF',
        button_style: 'rounded',
        font_family: 'inter',
        plan: idSource.plan,
        verified: true,
        is_suspended: false,
        show_branding: true,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      };
      return fulfillJson(route, wantsObject ? profileRow : [profileRow]);
    }

    if (pathname === '/rest/v1/user_profiles') {
      if (!activeIdentity) return fulfillJson(route, wantsObject ? null : []);
      const row = {
        user_id: activeIdentity.id,
        username: activeIdentity.accountUsername,
        display_name: activeIdentity.displayName,
        email: activeIdentity.email,
        role: activeIdentity.isAdmin ? activeIdentity.adminRole : 'user',
        avatar_url: '/images/avatars/jonna-01.svg',
      };
      return fulfillJson(route, wantsObject ? row : [row]);
    }

    if (pathname === '/rest/v1/websites') {
      if (!activeIdentity) return fulfillJson(route, []);
      const pausedCount = opts.pausedWebsiteCount ?? 0;
      const websites = [
        {
          id: 'site_1',
          user_id: activeIdentity.id,
          name: activeIdentity.businessName,
          slug: activeIdentity.pageUsername,
          template_id: 'modern-cafe',
          is_published: true,
          plan_paused: pausedCount >= 1,
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        },
      ];
      for (let i = 2; i <= pausedCount; i++) {
        websites.push({
          id: `site_${i}`,
          user_id: activeIdentity.id,
          name: `Extra Site ${i}`,
          slug: `${activeIdentity.pageUsername}-${i}`,
          template_id: 'modern-cafe',
          is_published: false,
          plan_paused: true,
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        });
      }
      return fulfillJson(route, websites);
    }

    if (pathname === '/rest/v1/system_settings') {
      const row = { id: 1, maintenance_mode: false, maintenance_message: '' };
      return fulfillJson(route, wantsObject ? row : [row]);
    }

    if (pathname.startsWith('/rest/v1/')) {
      return fulfillJson(route, wantsObject ? null : []);
    }

    return fulfillJson(route, {});
  });

  const page = await context.newPage();

  if (opts.role !== 'guest' && activeIdentity) {
    await page.goto(`${handle.baseUrl}/login`, { waitUntil: 'networkidle' });
    await page.locator('input[type="email"]').fill(activeIdentity.email);
    await page.locator('input[type="password"]').fill('Password123!');
    await page.getByRole('button', { name: /sign in|log in/i }).first().click();
    await page.waitForURL(/\/(dashboard|admin)/, { timeout: 10_000 });
    requests.length = 0;
  }

  return {
    context,
    page,
    requests,
    clearRequests: () => {
      requests.length = 0;
    },
    close: async () => {
      await context.close().catch(() => undefined);
    },
  };
}
