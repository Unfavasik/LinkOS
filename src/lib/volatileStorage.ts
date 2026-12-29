type VolatileValue = string;

class VolatileStorage implements Storage {
  private readonly values = new Map<string, VolatileValue>();

  get length(): number {
    return this.values.size;
  }

  clear(): void {
    this.values.clear();
  }

  getItem(key: string): string | null {
    return this.values.has(key) ? this.values.get(key)! : null;
  }

  key(index: number): string | null {
    return [...this.values.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }

  setItem(key: string, value: string): void {
    this.values.set(key, String(value));
  }
}

export const SPLASH_SEEN_STORAGE_KEY = 'linkos-splash-seen';
export const SPLASH_SKIP_ONCE_STORAGE_KEY = 'linkos-splash-skip-once';

export function isSupabaseAuthStorageKey(key: string): boolean {
  return (
    /^sb-[a-z0-9-]+-auth-token(?:-.+)?$/i.test(key) ||
    key === 'supabase.auth.token'
  );
}

export function isPreservedUiSessionKey(key: string): boolean {
  return key === SPLASH_SEEN_STORAGE_KEY || key === SPLASH_SKIP_ONCE_STORAGE_KEY;
}

export function isPreservedThemeKey(key: string): boolean {
  return key === 'linkos:app_theme_v2' || key === 'linkos:app_prefs_v1';
}

export function removeLegacyStorageKeys(storage: Pick<Storage, 'length' | 'key' | 'removeItem'>): void {
  const keysToRemove: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k && !isSupabaseAuthStorageKey(k) && !isPreservedUiSessionKey(k) && !isPreservedThemeKey(k)) {
      keysToRemove.push(k);
    }
  }
  for (const k of keysToRemove) {
    storage.removeItem(k);
  }
}

function resolveBrowserAuthStorage(): Storage {
  if (typeof window === 'undefined') return new VolatileStorage();
  try {
    return window.localStorage;
  } catch {
    try {
      return window.sessionStorage;
    } catch {
      return new VolatileStorage();
    }
  }
}

function resolveBrowserSessionStorage(): Storage {
  if (typeof window === 'undefined') return new VolatileStorage();
  try {
    return window.sessionStorage;
  } catch {
    return new VolatileStorage();
  }
}

export const volatileStorage: Storage = new VolatileStorage();
export const volatileSessionStorage: Storage = new VolatileStorage();
export const browserSessionStorage: Storage = resolveBrowserSessionStorage();
export const supabaseAuthStorage: Storage = resolveBrowserAuthStorage();

/** Remove legacy app data left by older LinkOS builds while keeping Supabase's auth session intact across tabs and reloads. */
export function clearPersistedBrowserStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    removeLegacyStorageKeys(window.localStorage);
  } catch {
    // Storage can be blocked by privacy mode; volatile storage still works.
  }
  try {
    removeLegacyStorageKeys(window.sessionStorage);
  } catch {
    // Storage can be blocked by privacy mode; volatile storage still works.
  }
}
