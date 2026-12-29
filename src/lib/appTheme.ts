import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { getAppPreferences } from './appPreferences';
import { triggerHaptic } from './haptics';

export type AppThemePreference = 'light' | 'dark' | 'system';
export type ResolvedAppTheme = 'light' | 'dark';

export interface ThemeTransitionOrigin {
  clientX?: number;
  clientY?: number;
  currentTarget?: EventTarget | null;
}

const STORAGE_KEY = 'linkos:app_theme_v2';
const LEGACY_STORAGE_KEY = 'linkos:app_theme';

function readStoredPreference(): AppThemePreference {
  if (typeof window === 'undefined') return 'system';
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
    if (window.localStorage.getItem(LEGACY_STORAGE_KEY) !== null) {
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
  } catch {
    // ignore storage access errors
  }
  return 'system';
}

function resolveTheme(pref: AppThemePreference): ResolvedAppTheme {
  if (pref === 'dark') return 'dark';
  if (pref === 'light') return 'light';
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches) {
    return 'light';
  }
  return 'dark';
}

let currentPreference: AppThemePreference = readStoredPreference();
let currentResolved: ResolvedAppTheme = resolveTheme(currentPreference);
const listeners = new Set<() => void>();

function applyDomTheme(resolved: ResolvedAppTheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', resolved === 'dark');
  root.style.colorScheme = resolved;
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', resolved === 'dark' ? '#000000' : '#f7f8fa');
  }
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

function applyThemeImmediate(pref: AppThemePreference): ResolvedAppTheme {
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
  return currentResolved;
}

function getTransitionCoordinates(origin?: ThemeTransitionOrigin): { x: number; y: number } {
  if (typeof window === 'undefined') return { x: 0, y: 0 };
  if (origin?.currentTarget && origin.currentTarget instanceof Element) {
    const rect = origin.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
    }
  }
  if (typeof origin?.clientX === 'number' && typeof origin?.clientY === 'number' && (origin.clientX > 0 || origin.clientY > 0)) {
    return { x: origin.clientX, y: origin.clientY };
  }
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

type ViewTransitionDoc = Document & {
  startViewTransition?: (callback: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
};

type ThemeInkTransitionRunner = (
  swap: () => void | Promise<void>,
  options?: { x?: number; y?: number; color?: string },
) => Promise<void>;

let inkTransitionRunner: ThemeInkTransitionRunner | null = null;

export function registerThemeInkTransition(
  runner: ThemeInkTransitionRunner | null,
): void {
  inkTransitionRunner = runner;
}

export function setAppTheme(
  pref: AppThemePreference,
  origin?: ThemeTransitionOrigin,
): ResolvedAppTheme {
  if (pref !== currentPreference) {
    triggerHaptic('selection');
  }
  const nextResolved = resolveTheme(pref);

  // If the visual mode does not change (e.g. Dark -> System while OS is dark),
  // persist preference immediately without playing a full-screen wipe.
  if (
    nextResolved === currentResolved ||
    typeof document === 'undefined' ||
    typeof window === 'undefined'
  ) {
    return applyThemeImmediate(pref);
  }

  const prefs = getAppPreferences();
  const prefersReducedMotion =
    prefs.reduceMotion ||
    !prefs.themeAnimation ||
    (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

  if (prefersReducedMotion) {
    return applyThemeImmediate(pref);
  }

  const { x, y } = getTransitionCoordinates(origin);

  if (inkTransitionRunner) {
    void inkTransitionRunner(
      () => {
        flushSync(() => {
          applyThemeImmediate(pref);
        });
      },
      {
        x,
        y,
        color: nextResolved === 'dark' ? '#000000' : '#f7f8fa',
      },
    );
    return nextResolved;
  }

  const doc = document as ViewTransitionDoc;
  if (typeof doc.startViewTransition !== 'function') {
    return applyThemeImmediate(pref);
  }

  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );

  try {
    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        applyThemeImmediate(pref);
      });
    });

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 600,
            easing: 'ease-in-out',
            pseudoElement: '::view-transition-new(root)',
          },
        );
      })
      .catch(() => {
        // Fallback already applied inside startViewTransition callback.
      });
  } catch {
    return applyThemeImmediate(pref);
  }

  return nextResolved;
}

export function toggleAppTheme(origin?: ThemeTransitionOrigin): ResolvedAppTheme {
  const next: AppThemePreference = currentResolved === 'dark' ? 'light' : 'dark';
  return setAppTheme(next, origin);
}

export function useAppTheme(): {
  preference: AppThemePreference;
  resolved: ResolvedAppTheme;
  isDark: boolean;
  setTheme: (pref: AppThemePreference, origin?: ThemeTransitionOrigin) => void;
  toggleTheme: (origin?: ThemeTransitionOrigin) => void;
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
