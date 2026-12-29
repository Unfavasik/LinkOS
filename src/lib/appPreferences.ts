import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

export type AppCurrency = 'INR' | 'USD' | 'EUR' | 'GBP';
export type AppTimeFormat = '12h' | '24h';

export interface TimeZoneOption {
  value: string;
  label: string;
  region: string;
}

export const TIMEZONE_OPTIONS: readonly TimeZoneOption[] = [
  { value: 'auto', label: 'Automatic (Device)', region: 'Device' },
  { value: 'Asia/Kolkata', label: 'India Standard Time (IST · UTC+5:30)', region: 'Kolkata, Mumbai, Delhi' },
  { value: 'Asia/Dhaka', label: 'Bangladesh Standard Time (BST · UTC+6:00)', region: 'Dhaka, Chattogram' },
  { value: 'Asia/Karachi', label: 'Pakistan Standard Time (PKT · UTC+5:00)', region: 'Karachi, Lahore' },
  { value: 'Asia/Dubai', label: 'Gulf Standard Time (GST · UTC+4:00)', region: 'Dubai, Abu Dhabi' },
  { value: 'Asia/Singapore', label: 'Singapore Time (SGT · UTC+8:00)', region: 'Singapore' },
  { value: 'Asia/Tokyo', label: 'Japan Standard Time (JST · UTC+9:00)', region: 'Tokyo, Osaka' },
  { value: 'Europe/London', label: 'United Kingdom (GMT / BST)', region: 'London' },
  { value: 'Europe/Berlin', label: 'Central European Time (CET / CEST)', region: 'Berlin, Paris' },
  { value: 'America/New_York', label: 'US Eastern Time (EST / EDT)', region: 'New York, Toronto' },
  { value: 'America/Chicago', label: 'US Central Time (CST / CDT)', region: 'Chicago, Austin' },
  { value: 'America/Los_Angeles', label: 'US Pacific Time (PST / PDT)', region: 'Los Angeles, Seattle' },
  { value: 'Australia/Sydney', label: 'Australian Eastern Time (AEST)', region: 'Sydney, Melbourne' },
  { value: 'UTC', label: 'Coordinated Universal Time (UTC)', region: 'Universal' },
] as const;

export interface AppPreferences {
  themeAnimation: boolean;
  reduceMotion: boolean;
  soundEffects: boolean;
  pullToRefresh: boolean;
  haptics: boolean;
  toastAlerts: boolean;
  defaultCurrency: AppCurrency;
  timeFormat: AppTimeFormat;
  timeZone: string;
}

export const APP_PREFS_STORAGE_KEY = 'linkos:app_prefs_v1';

export const DEFAULT_APP_PREFERENCES: AppPreferences = {
  themeAnimation: true,
  reduceMotion: false,
  soundEffects: true,
  pullToRefresh: true,
  haptics: true,
  toastAlerts: true,
  defaultCurrency: 'INR',
  timeFormat: '12h',
  timeZone: 'auto',
};

const VALID_CURRENCIES: ReadonlySet<AppCurrency> = new Set(['INR', 'USD', 'EUR', 'GBP']);

export const CURRENCY_META: Record<AppCurrency, { symbol: string; label: string }> = {
  INR: { symbol: '₹', label: 'INR (₹)' },
  USD: { symbol: '$', label: 'USD ($)' },
  EUR: { symbol: '€', label: 'EUR (€)' },
  GBP: { symbol: '£', label: 'GBP (£)' },
};

export function isValidTimeZone(tz: unknown): tz is string {
  if (typeof tz !== 'string') return false;
  const clean = tz.trim();
  if (!clean) return false;
  if (clean === 'auto') return true;
  try {
    new Intl.DateTimeFormat(undefined, { timeZone: clean });
    return true;
  } catch {
    return false;
  }
}

export function sanitizeAppPreferences(raw: unknown): AppPreferences {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_APP_PREFERENCES };
  }
  const obj = raw as Record<string, unknown>;
  const currency =
    typeof obj.defaultCurrency === 'string' && VALID_CURRENCIES.has(obj.defaultCurrency as AppCurrency)
      ? (obj.defaultCurrency as AppCurrency)
      : DEFAULT_APP_PREFERENCES.defaultCurrency;
  const timeFormat: AppTimeFormat =
    obj.timeFormat === '24h' || obj.timeFormat === '12h'
      ? obj.timeFormat
      : DEFAULT_APP_PREFERENCES.timeFormat;
  const timeZone = isValidTimeZone(obj.timeZone)
    ? obj.timeZone.trim()
    : DEFAULT_APP_PREFERENCES.timeZone;

  const reduceMotion =
    typeof obj.reduceMotion === 'boolean'
      ? obj.reduceMotion
      : DEFAULT_APP_PREFERENCES.reduceMotion;
  const rawThemeAnimation =
    typeof obj.themeAnimation === 'boolean'
      ? obj.themeAnimation
      : DEFAULT_APP_PREFERENCES.themeAnimation;

  return {
    themeAnimation: reduceMotion ? false : rawThemeAnimation,
    reduceMotion,
    soundEffects:
      typeof obj.soundEffects === 'boolean'
        ? obj.soundEffects
        : DEFAULT_APP_PREFERENCES.soundEffects,
    pullToRefresh:
      typeof obj.pullToRefresh === 'boolean'
        ? obj.pullToRefresh
        : DEFAULT_APP_PREFERENCES.pullToRefresh,
    haptics:
      typeof obj.haptics === 'boolean'
        ? obj.haptics
        : DEFAULT_APP_PREFERENCES.haptics,
    toastAlerts:
      typeof obj.toastAlerts === 'boolean'
        ? obj.toastAlerts
        : DEFAULT_APP_PREFERENCES.toastAlerts,
    defaultCurrency: currency,
    timeFormat,
    timeZone,
  };
}

function readStoredPreferences(): AppPreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_APP_PREFERENCES };
  try {
    const raw = window.localStorage.getItem(APP_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_APP_PREFERENCES };
    return sanitizeAppPreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_APP_PREFERENCES };
  }
}

function writeStoredPreferences(prefs: AppPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(APP_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage access errors in private browsing.
  }
}

export function applyReduceMotionDom(reduceMotion: boolean): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('linkos-reduce-motion', reduceMotion);
}

let currentPreferences: AppPreferences = readStoredPreferences();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function initAppPreferences(): AppPreferences {
  currentPreferences = readStoredPreferences();
  applyReduceMotionDom(currentPreferences.reduceMotion);
  return currentPreferences;
}

export function getAppPreferences(): AppPreferences {
  return currentPreferences;
}

export function updateAppPreferences(patch: Partial<AppPreferences>): AppPreferences {
  const merged: Partial<AppPreferences> = { ...currentPreferences, ...patch };
  if (patch.themeAnimation === true && patch.reduceMotion !== true) {
    merged.reduceMotion = false;
  } else if (patch.reduceMotion === true && patch.themeAnimation !== true) {
    merged.themeAnimation = false;
  }
  const next = sanitizeAppPreferences(merged);
  currentPreferences = next;
  writeStoredPreferences(next);
  applyReduceMotionDom(next.reduceMotion);
  if (typeof document !== 'undefined') {
    flushSync(() => {
      emit();
    });
  } else {
    emit();
  }
  return next;
}

export function resetAppPreferences(): AppPreferences {
  return updateAppPreferences({ ...DEFAULT_APP_PREFERENCES });
}

export function getCurrencySymbol(currency: AppCurrency = currentPreferences.defaultCurrency): string {
  return CURRENCY_META[currency]?.symbol ?? '₹';
}

export function getDetectedTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function resolveEffectiveTimeZone(prefTimeZone: string = currentPreferences.timeZone): string {
  if (prefTimeZone && prefTimeZone !== 'auto' && isValidTimeZone(prefTimeZone)) {
    return prefTimeZone;
  }
  return getDetectedTimeZone();
}

export function formatTimeWithPreference(
  date: Date = new Date(),
  format: AppTimeFormat = currentPreferences.timeFormat,
  timeZone: string = currentPreferences.timeZone,
): string {
  const resolvedTz = resolveEffectiveTimeZone(timeZone);
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: format === '12h',
      timeZone: resolvedTz,
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: format === '12h',
    }).format(date);
  }
}

export function formatDateTimeWithPreference(
  date: Date = new Date(),
  format: AppTimeFormat = currentPreferences.timeFormat,
  timeZone: string = currentPreferences.timeZone,
): string {
  const resolvedTz = resolveEffectiveTimeZone(timeZone);
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
      hour12: format === '12h',
      timeZone: resolvedTz,
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
      hour12: format === '12h',
    }).format(date);
  }
}

export function clearLocalUiCache(): number {
  if (typeof window === 'undefined') return 0;
  let cleared = 0;
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i++) {
      const k = window.sessionStorage.key(i);
      if (k?.startsWith('linkos_nav_')) {
        keys.push(k);
      }
    }
    for (const k of keys) {
      window.sessionStorage.removeItem(k);
      cleared += 1;
    }
  } catch {
    // Ignore storage access errors.
  }
  return cleared;
}

export function useAppPreferences(): {
  preferences: AppPreferences;
  updatePreferences: (patch: Partial<AppPreferences>) => AppPreferences;
  resetPreferences: () => AppPreferences;
} {
  const [, setTick] = useState(0);

  useEffect(() => {
    const onChange = () => setTick((n) => n + 1);
    listeners.add(onChange);
    return () => {
      listeners.delete(onChange);
    };
  }, []);

  return {
    preferences: currentPreferences,
    updatePreferences: updateAppPreferences,
    resetPreferences: resetAppPreferences,
  };
}
