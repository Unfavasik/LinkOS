import { useEffect, useState } from 'react';

export type AppThemePreference = 'light' | 'dark' | 'system';
export type ResolvedAppTheme = 'light' | 'dark';

const STORAGE_KEY = 'linkos:app_theme';

function readStoredPreference(): AppThemePreference {
  if (typeof window === 'undefined') return 'light';
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch {
    // ignore storage access errors
  }
  return 'light';
}

function resolveTheme(pref: AppThemePreference): ResolvedAppTheme {
  if (pref === 'dark') return 'dark';
  if (pref === 'light') return 'light';
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

let currentPreference: AppThemePreference = readStoredPreference();
let currentResolved: ResolvedAppTheme = resolveTheme(currentPreference);
const listeners = new Set<() => void>();

function applyDomTheme(resolved: ResolvedAppTheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', resolved === 'dark');
  root.style.colorScheme = resolved;
}

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function initAppTheme(): ResolvedAppTheme {
  currentPreference = readStoredPreference();
  currentResolved = resolveTheme(currentPreference);
  applyDomTheme(currentResolved);
  return currentResolved;
}

export function setAppTheme(pref: AppThemePreference): void {
  currentPreference = pref;
  currentResolved = resolveTheme(pref);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, pref);
    } catch {
      // ignore storage access errors
    }
  }
  applyDomTheme(currentResolved);
  emit();
}

export function toggleAppTheme(): ResolvedAppTheme {
  const next: AppThemePreference = currentResolved === 'dark' ? 'light' : 'dark';
  setAppTheme(next);
  return currentResolved;
}

export function useAppTheme(): {
  preference: AppThemePreference;
  resolved: ResolvedAppTheme;
  isDark: boolean;
  setTheme: (pref: AppThemePreference) => void;
  toggleTheme: () => void;
} {
  const [, setTick] = useState(0);

  useEffect(() => {
    const onChange = () => setTick((n) => n + 1);
    listeners.add(onChange);

    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const onMediaChange = () => {
      if (currentPreference === 'system') {
        currentResolved = resolveTheme('system');
        applyDomTheme(currentResolved);
        emit();
      }
    };
    media?.addEventListener?.('change', onMediaChange);

    return () => {
      listeners.delete(onChange);
      media?.removeEventListener?.('change', onMediaChange);
    };
  }, []);

  return {
    preference: currentPreference,
    resolved: currentResolved,
    isDark: currentResolved === 'dark',
    setTheme: setAppTheme,
    toggleTheme: toggleAppTheme,
  };
}
