/**
 * Pure, framework-agnostic navigation history & scroll restoration engine.
 *
 * Ensures that whenever a user navigates from Page A (at any scroll position)
 * to Page B and presses Back (browser Back button OR any in-app Back button),
 * they return to the exact previous page and exact scroll position.
 */

export type NavigationActionType = 'POP' | 'PUSH' | 'REPLACE';

export interface ScrollSnapshot {
  y: number;
  x?: number;
  containers?: Record<string, number>;
  updatedAt: number;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

const STORAGE_KEY = 'linkos_nav_scroll_positions_v1';
const MAX_ENTRIES = 120;

export function buildRouteKey(pathname: string, search = ''): string {
  const cleanPath = pathname || '/';
  return search ? `${cleanPath}${search}` : cleanPath;
}

export function sanitizeScrollCoord(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num);
}

export class ScrollPositionStore {
  private entries = new Map<string, ScrollSnapshot>();
  private storage: StorageLike | null;

  constructor(storage?: StorageLike | null) {
    this.storage =
      storage !== undefined
        ? storage
        : typeof window !== 'undefined'
          ? (() => {
              try {
                return window.sessionStorage;
              } catch {
                return null;
              }
            })()
          : null;
    this.hydrate();
  }

  private hydrate() {
    if (!this.storage) return;
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      const list = Array.isArray(parsed) ? parsed : Object.entries(parsed);
      for (const item of list) {
        if (!Array.isArray(item) || item.length < 2) continue;
        const [k, v] = item;
        if (typeof k !== 'string' || !v || typeof v !== 'object') continue;
        const snap = v as Partial<ScrollSnapshot>;
        this.entries.set(k, {
          y: sanitizeScrollCoord(snap.y),
          x: sanitizeScrollCoord(snap.x ?? 0),
          containers:
            snap.containers && typeof snap.containers === 'object'
              ? { ...snap.containers }
              : undefined,
          updatedAt: typeof snap.updatedAt === 'number' ? snap.updatedAt : Date.now(),
        });
      }
      this.trim();
    } catch {
      // Ignore corrupt sessionStorage entries.
    }
  }

  private persist() {
    if (!this.storage) return;
    try {
      const serialized = JSON.stringify(Array.from(this.entries.entries()));
      this.storage.setItem(STORAGE_KEY, serialized);
    } catch {
      // Ignore quota / privacy mode failures.
    }
  }

  private trim() {
    if (this.entries.size <= MAX_ENTRIES) return;
    const sorted = Array.from(this.entries.entries()).sort(
      (a, b) => (a[1].updatedAt || 0) - (b[1].updatedAt || 0),
    );
    const excess = sorted.length - MAX_ENTRIES;
    for (let i = 0; i < excess; i++) {
      this.entries.delete(sorted[i][0]);
    }
  }

  save(
    locationKey: string | undefined,
    routeKey: string,
    y: number,
    options?: { x?: number; containers?: Record<string, number>; now?: number },
  ): void {
    const snapshot: ScrollSnapshot = {
      y: sanitizeScrollCoord(y),
      x: sanitizeScrollCoord(options?.x ?? 0),
      containers:
        options?.containers && Object.keys(options.containers).length > 0
          ? { ...options.containers }
          : undefined,
      updatedAt: options?.now ?? Date.now(),
    };

    if (locationKey && locationKey !== 'default') {
      this.entries.set(`key:${locationKey}`, snapshot);
    }
    this.entries.set(`route:${routeKey}`, snapshot);
    this.trim();
    this.persist();
  }

  get(locationKey: string | undefined, routeKey: string): ScrollSnapshot | null {
    if (locationKey && locationKey !== 'default') {
      const exact = this.entries.get(`key:${locationKey}`);
      if (exact) return exact;
    }
    return this.entries.get(`route:${routeKey}`) ?? null;
  }

  size(): number {
    return this.entries.size;
  }

  clear(): void {
    this.entries.clear();
    try {
      this.storage?.removeItem?.(STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }
}

export type ScrollRestorePlan =
  | { action: 'restore'; y: number; x: number; containers?: Record<string, number> }
  | { action: 'hash'; hash: string }
  | { action: 'top'; y: 0; x: 0 }
  | { action: 'preserve' };

export function resolveScrollRestorePlan(params: {
  navigationType: NavigationActionType;
  locationKey?: string;
  routeKey: string;
  prevPathname: string | null;
  nextPathname: string;
  hash?: string;
  store: ScrollPositionStore;
}): ScrollRestorePlan {
  const { navigationType, locationKey, routeKey, prevPathname, nextPathname, hash, store } = params;

  if (navigationType === 'POP') {
    const saved = store.get(locationKey, routeKey);
    if (saved) {
      return {
        action: 'restore',
        y: saved.y,
        x: saved.x ?? 0,
        containers: saved.containers,
      };
    }
    if (hash) {
      return { action: 'hash', hash };
    }
    return { action: 'top', y: 0, x: 0 };
  }

  // Same pathname (e.g., changing query filters or active tab in URL) — keep scroll steady
  // unless an explicit hash anchor was targeted.
  if (prevPathname !== null && prevPathname === nextPathname) {
    if (hash) {
      return { action: 'hash', hash };
    }
    return { action: 'preserve' };
  }

  if (hash) {
    return { action: 'hash', hash };
  }

  return { action: 'top', y: 0, x: 0 };
}

/**
 * Determines whether invoking `navigate(-1)` will safely return to a previous
 * page inside the app rather than exiting to an external origin / blank tab.
 */
export function canNavigateBackInApp(params: {
  historyStateIdx?: unknown;
  inAppNavCount: number;
  sameOriginReferrer?: boolean;
}): boolean {
  const { historyStateIdx, inAppNavCount, sameOriginReferrer = false } = params;
  if (typeof historyStateIdx === 'number') {
    if (historyStateIdx > 0) return true;
    return sameOriginReferrer;
  }
  if (inAppNavCount > 1) {
    return true;
  }
  return sameOriginReferrer;
}

// Singleton store & in-app visit counter shared between NavigationScrollManager and useSmartBack.
export const globalScrollStore = new ScrollPositionStore();

let inAppNavigationCount = 0;
let lastNavigationType: NavigationActionType = 'PUSH';

export function recordInAppNavigationVisit(): number {
  inAppNavigationCount += 1;
  return inAppNavigationCount;
}

export function getInAppNavigationCount(): number {
  return inAppNavigationCount;
}

export function resetInAppNavigationCountForTest(): void {
  inAppNavigationCount = 0;
}

export function setLastNavigationType(type: NavigationActionType): void {
  lastNavigationType = type;
}

export function getLastNavigationType(): NavigationActionType {
  return lastNavigationType;
}
