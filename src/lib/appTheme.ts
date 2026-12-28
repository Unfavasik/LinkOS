import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

export type AppThemePreference = 'light' | 'dark' | 'system';
export type ResolvedAppTheme = 'light' | 'dark';

export interface ThemeTransitionOrigin {
  clientX?: number;
  clientY?: number;
  currentTarget?: EventTarget | null;
}

const STORAGE_KEY = 'linkos:app_theme';

function readStoredPreference(): AppThemePreference {
  if (typeof window === 'undefined') return 'dark';
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
  } catch {
    // ignore storage access errors
  }
  return 'dark';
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
    themeMeta.setAttribute('content', resolved === 'dark' ? '#0B0B0F' : '#F2F2F7');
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

export function toggleAppTheme(origin?: ThemeTransitionOrigin): ResolvedAppTheme {
  const next: AppThemePreference = currentResolved === 'dark' ? 'light' : 'dark';
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    setAppTheme(next);
    return currentResolved;
  }

  const prefersReducedMotion =
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  if (prefersReducedMotion) {
    setAppTheme(next);
    return currentResolved;
  }

  const { x, y } = getTransitionCoordinates(origin);

  if (inkTransitionRunner) {
    void inkTransitionRunner(
      () => {
        flushSync(() => {
          setAppTheme(next);
        });
      },
      {
        x,
        y,
        color: next === 'dark' ? '#0b0b0f' : '#f2f2f7',
      },
    );
    return next;
  }

  const doc = document as ViewTransitionDoc;
  if (typeof doc.startViewTransition !== 'function') {
    setAppTheme(next);
    return currentResolved;
  }

  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );

  try {
    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        setAppTheme(next);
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
    setAppTheme(next);
  }

  return currentResolved;
}

export function useAppTheme(): {
  preference: AppThemePreference;
  resolved: ResolvedAppTheme;
  isDark: boolean;
  setTheme: (pref: AppThemePreference) => void;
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
