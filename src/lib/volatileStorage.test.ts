import test from 'node:test';
import assert from 'node:assert/strict';
import { isSupabaseAuthStorageKey, removeLegacyStorageKeys } from './volatileStorage';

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

test('removeLegacyStorageKeys clears legacy LinkOS data without logging out Supabase Auth', () => {
  const store = createMemoryStorage({
    'sb-gbhtrermfcoeunjqykbg-auth-token': '{"access_token":"jwt"}',
    'sb-gbhtrermfcoeunjqykbg-auth-token-code-verifier': 'pkce',
    linkos_active_user_v1: '{"id":"spoof"}',
    linkos_profiles_v1: '[]',
    old_cache_key: '123',
  });

  removeLegacyStorageKeys(store);

  assert.equal(store.getItem('sb-gbhtrermfcoeunjqykbg-auth-token'), '{"access_token":"jwt"}');
  assert.equal(store.getItem('sb-gbhtrermfcoeunjqykbg-auth-token-code-verifier'), 'pkce');
  assert.equal(store.getItem('linkos_active_user_v1'), null);
  assert.equal(store.getItem('linkos_profiles_v1'), null);
  assert.equal(store.getItem('old_cache_key'), null);
});
