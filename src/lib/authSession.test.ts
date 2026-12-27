import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLoginRedirectUrl,
  mergeActiveUserIdentity,
  readPersistedSupabaseSessionUser,
  resolveAuthRedirect,
  shouldClearActiveUserOnAuthEvent,
  shouldRedirectDashboardToLogin,
} from './authSession';

function createMockStorage(entries: Record<string, string>) {
  const map = new Map(Object.entries(entries));
  return {
    get length() {
      return map.size;
    },
    key(i: number) {
      return [...map.keys()][i] ?? null;
    },
    getItem(k: string) {
      return map.get(k) ?? null;
    },
  };
}

test('readPersistedSupabaseSessionUser restores signed-in user synchronously from sb-*-auth-token', () => {
  const storage = createMockStorage({
    'sb-gbhtrermfcoeunjqykbg-auth-token-code-verifier': '"verifier"',
    'sb-gbhtrermfcoeunjqykbg-auth-token': JSON.stringify({
      access_token: 'tok',
      refresh_token: 'ref',
      user: {
        id: 'user-123',
        email: 'owner@cafe.in',
        user_metadata: { username: 'urbanbrew', full_name: 'Urban Brew' },
      },
    }),
  });

  const user = readPersistedSupabaseSessionUser(storage);
  assert.deepEqual(user, {
    id: 'user-123',
    email: 'owner@cafe.in',
    username: 'urbanbrew',
    business_name: 'Urban Brew',
  });
});

test('shouldClearActiveUserOnAuthEvent only clears on explicit SIGNED_OUT, never on INITIAL_SESSION null races', () => {
  assert.equal(shouldClearActiveUserOnAuthEvent('SIGNED_OUT', null), true);
  assert.equal(shouldClearActiveUserOnAuthEvent('INITIAL_SESSION', null), false);
  assert.equal(shouldClearActiveUserOnAuthEvent('TOKEN_REFRESHED', null), false);
  assert.equal(
    shouldClearActiveUserOnAuthEvent('SIGNED_IN', { user: { id: 'u1', email: 'a@b.com' } }),
    false,
  );
});

test('mergeActiveUserIdentity preserves cached username and plan for the same user across refreshes', () => {
  const merged = mergeActiveUserIdentity(
    { id: 'u1', email: 'a@b.com', username: 'urbanbrew', business_name: 'Urban Brew', plan: 'pro' },
    { id: 'u1', email: 'a@b.com' },
  );
  assert.equal(merged.username, 'urbanbrew');
  assert.equal(merged.plan, 'pro');
  assert.equal(merged.business_name, 'Urban Brew');

  const switched = mergeActiveUserIdentity(
    { id: 'u1', email: 'a@b.com', username: 'urbanbrew', plan: 'pro' },
    { id: 'u2', email: 'new@b.com', username: 'newshop' },
  );
  assert.equal(switched.id, 'u2');
  assert.equal(switched.username, 'newshop');
  assert.equal(switched.plan, undefined);
});

test('shouldRedirectDashboardToLogin refuses to boot authenticated users on slow/offline networks', () => {
  const u = { id: 'u1', email: 'a@b.com' };
  assert.equal(
    shouldRedirectDashboardToLogin({
      activeUser: null,
      sessionUser: null,
      persistedStorageUser: u,
      hadNetworkError: false,
    }),
    false,
  );
  assert.equal(
    shouldRedirectDashboardToLogin({
      activeUser: null,
      sessionUser: null,
      persistedStorageUser: null,
      hadNetworkError: true,
    }),
    false,
  );
  assert.equal(
    shouldRedirectDashboardToLogin({
      activeUser: null,
      sessionUser: null,
      persistedStorageUser: null,
      hadNetworkError: false,
    }),
    true,
  );
});

test('buildLoginRedirectUrl preserves destination path + search and round-trips through resolveAuthRedirect', () => {
  const loginUrl = buildLoginRedirectUrl('/dashboard/settings', '?tab=domains');
  assert.equal(loginUrl, '/login?redirect=%2Fdashboard%2Fsettings%3Ftab%3Ddomains');

  const parsed = new URL(`https://linkos.app${loginUrl}`);
  const redirectParam = parsed.searchParams.get('redirect');
  assert.equal(resolveAuthRedirect(redirectParam, false), '/dashboard/settings?tab=domains');
  assert.equal(resolveAuthRedirect(redirectParam, true), '/admin');

  // Blocks open redirects and auth loops (case-insensitive)
  assert.equal(buildLoginRedirectUrl('//evil.com', ''), '/login?redirect=%2Fdashboard');
  assert.equal(buildLoginRedirectUrl('/login', '?foo=1'), '/login?redirect=%2Fdashboard');
  assert.equal(resolveAuthRedirect('/Login?foo=1', false), '/dashboard');
  assert.equal(resolveAuthRedirect('/SIGNUP/step', false), '/dashboard');
});

