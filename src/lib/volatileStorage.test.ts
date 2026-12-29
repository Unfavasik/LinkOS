import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isPreservedUiSessionKey,
  isSupabaseAuthStorageKey,
  removeLegacyStorageKeys,
  SPLASH_SEEN_STORAGE_KEY,
  SPLASH_SKIP_ONCE_STORAGE_KEY,
} from './volatileStorage';
import { shouldShowEntrySplash } from '../components/common/SplashScreen';

function createMemoryStorage(initial: Record<string, string>): Storage {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(k: string) {
      return map.has(k) ? map.get(k)! : null;
    },
    key(index: number) {
      return [...map.keys()][index] ?? null;
    },
    removeItem(k: string) {
      map.delete(k);
    },
    setItem(k: string, v: string) {
      map.set(k, v);
    },
  };
}

test('isSupabaseAuthStorageKey matches Supabase auth session & PKCE keys only', () => {
  assert.equal(isSupabaseAuthStorageKey('sb-gbhtrermfcoeunjqykbg-auth-token'), true);
  assert.equal(isSupabaseAuthStorageKey('sb-gbhtrermfcoeunjqykbg-auth-token-code-verifier'), true);
  assert.equal(isSupabaseAuthStorageKey('sb-local-auth-token-user'), true);
  assert.equal(isSupabaseAuthStorageKey('supabase.auth.token'), true);

  assert.equal(isSupabaseAuthStorageKey('linkos_active_user_v1'), false);
  assert.equal(isSupabaseAuthStorageKey('linkos_profiles_v1'), false);
  assert.equal(isSupabaseAuthStorageKey('sb-custom-spoof-plan'), false);
});

test('isPreservedUiSessionKey matches splash UI session flags only', () => {
  assert.equal(isPreservedUiSessionKey(SPLASH_SEEN_STORAGE_KEY), true);
  assert.equal(isPreservedUiSessionKey(SPLASH_SKIP_ONCE_STORAGE_KEY), true);
  assert.equal(isPreservedUiSessionKey('linkos_active_user_v1'), false);
});

test('removeLegacyStorageKeys preserves Supabase Auth, splash UI flags, and General preferences while clearing legacy keys', () => {
  const store = createMemoryStorage({
    'sb-gbhtrermfcoeunjqykbg-auth-token': '{"access_token":"jwt"}',
    'sb-gbhtrermfcoeunjqykbg-auth-token-code-verifier': 'pkce',
    [SPLASH_SEEN_STORAGE_KEY]: '1',
    [SPLASH_SKIP_ONCE_STORAGE_KEY]: '1',
    'linkos:app_theme_v2': 'system',
    'linkos:app_prefs_v1': '{"timeFormat":"24h"}',
    linkos_active_user_v1: '{"id":"spoof"}',
    linkos_profiles_v1: '[]',
    old_cache_key: '123',
  });

  removeLegacyStorageKeys(store);

  assert.equal(store.getItem('sb-gbhtrermfcoeunjqykbg-auth-token'), '{"access_token":"jwt"}');
  assert.equal(store.getItem('sb-gbhtrermfcoeunjqykbg-auth-token-code-verifier'), 'pkce');
  assert.equal(store.getItem(SPLASH_SEEN_STORAGE_KEY), '1');
  assert.equal(store.getItem(SPLASH_SKIP_ONCE_STORAGE_KEY), '1');
  assert.equal(store.getItem('linkos:app_theme_v2'), 'system');
  assert.equal(store.getItem('linkos:app_prefs_v1'), '{"timeFormat":"24h"}');
  assert.equal(store.getItem('linkos_active_user_v1'), null);
  assert.equal(store.getItem('linkos_profiles_v1'), null);
  assert.equal(store.getItem('old_cache_key'), null);
});

test('shouldShowEntrySplash suppresses splash after seen, skip-once, non-home routes, or reduced motion', () => {
  const freshStore = createMemoryStorage({});
  assert.equal(shouldShowEntrySplash('/', freshStore, false), true);
  assert.equal(shouldShowEntrySplash('/templates', freshStore, false), false);
  assert.equal(shouldShowEntrySplash('/', freshStore, true), false);

  const seenStore = createMemoryStorage({ [SPLASH_SEEN_STORAGE_KEY]: '1' });
  assert.equal(shouldShowEntrySplash('/', seenStore, false), false);

  const skipStore = createMemoryStorage({ [SPLASH_SKIP_ONCE_STORAGE_KEY]: '1' });
  assert.equal(shouldShowEntrySplash('/', skipStore, false), false);
});
