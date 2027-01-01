import { iosToast } from './iosToastStore';

const RELOAD_VERSION_KEY = 'linkos:auto_reloaded_version';
const RELOAD_TIMESTAMP_KEY = 'linkos:auto_reload_ts';
const RELOAD_COOLDOWN_MS = 15_000;
const CHECK_INTERVAL_MS = 60_000;
const MIN_FOCUS_CHECK_GAP_MS = 10_000;

export interface BuildVersionPayload {
  version: string;
  builtAt?: string;
}

export function getCurrentBuildId(): string {
  try {
    return typeof __LINKOS_BUILD_ID__ === 'string' && __LINKOS_BUILD_ID__.trim()
      ? __LINKOS_BUILD_ID__.trim()
      : 'dev';
  } catch {
    return 'dev';
  }
}

export function isBuildVersionMismatch(
  currentVersion: string,
  remoteVersion: unknown,
): remoteVersion is string {
  if (!currentVersion || currentVersion === 'dev') return false;
  if (typeof remoteVersion !== 'string') return false;
  const trimmed = remoteVersion.trim();
  if (!trimmed || trimmed === 'dev') return false;
  return trimmed !== currentVersion;
}

export function shouldTriggerAutoReload(params: {
  targetVersion: string;
  lastReloadedVersion: string | null;
  lastReloadTimestampMs: number;
  nowMs: number;
  cooldownMs?: number;
}): boolean {
  const {
    targetVersion,
    lastReloadedVersion,
    lastReloadTimestampMs,
    nowMs,
    cooldownMs = RELOAD_COOLDOWN_MS,
  } = params;
  if (!targetVersion || targetVersion === 'dev') return false;
  if (lastReloadedVersion === targetVersion) return false;
  if (lastReloadTimestampMs > 0 && nowMs - lastReloadTimestampMs < cooldownMs) {
    return false;
  }
  return true;
}

function readSessionValue(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSessionValue(key: string, value: string): void {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Ignore storage errors in strict privacy mode.
  }
}

let inFlightCheck: Promise<boolean> | null = null;
let reloadScheduled = false;
let lastCheckedAt = 0;

function performReload(targetVersion: string, options?: { immediate?: boolean }): void {
  if (reloadScheduled || typeof window === 'undefined') return;
  const nowMs = Date.now();
  const lastVersion = readSessionValue(RELOAD_VERSION_KEY);
  const lastTs = Number(readSessionValue(RELOAD_TIMESTAMP_KEY) || '0');

  if (
    !shouldTriggerAutoReload({
      targetVersion,
      lastReloadedVersion: lastVersion,
      lastReloadTimestampMs: Number.isFinite(lastTs) ? lastTs : 0,
      nowMs,
    })
  ) {
    return;
  }

  reloadScheduled = true;
  writeSessionValue(RELOAD_VERSION_KEY, targetVersion);
  writeSessionValue(RELOAD_TIMESTAMP_KEY, String(nowMs));

  if (options?.immediate) {
    window.location.reload();
    return;
  }

  try {
    iosToast.info('Updating Linkos', 'A new update is ready. Refreshing automatically…');
  } catch {
    // Reload even if toast store isn't ready.
  }

  window.setTimeout(() => {
    window.location.reload();
  }, 850);
}

/**
 * Checks `/version.json` bypassing CDN/browser caches. If a newer deployed build
 * is detected, triggers a safe, loop-guarded auto-refresh.
 * Returns `true` if a newer version was detected.
 */
export async function checkForAppUpdate(options?: {
  force?: boolean;
  immediate?: boolean;
}): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  const currentVersion = getCurrentBuildId();
  if (!import.meta.env.PROD || currentVersion === 'dev') return false;

  const now = Date.now();
  if (!options?.force && now - lastCheckedAt < MIN_FOCUS_CHECK_GAP_MS) {
    return false;
  }

  if (inFlightCheck) return inFlightCheck;

  lastCheckedAt = now;
  inFlightCheck = (async () => {
    try {
      const response = await fetch(`/version.json?t=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
          Pragma: 'no-cache',
        },
      });
      if (!response.ok) return false;
      const payload = (await response.json()) as Partial<BuildVersionPayload>;
      if (isBuildVersionMismatch(currentVersion, payload.version)) {
        performReload(payload.version, { immediate: options?.immediate });
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      inFlightCheck = null;
    }
  })();

  return inFlightCheck;
}

let autoRefreshInitialized = false;

/**
 * Starts background deployment update detection (interval + focus/visibility/online
 * + Vite lazy-chunk preload error recovery). Safe to call once in `main.tsx`.
 */
export function initAppAutoRefresh(): void {
  if (autoRefreshInitialized || typeof window === 'undefined') return;
  autoRefreshInitialized = true;

  if (!import.meta.env.PROD || getCurrentBuildId() === 'dev') return;

  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      void checkForAppUpdate();
    }
  };

  const onFocusOrOnline = () => {
    void checkForAppUpdate();
  };

  // Recover automatically when a lazy-loaded route chunk 404s after a new deploy.
  const onPreloadError = (event: Event) => {
    event.preventDefault();
    const fallbackTarget = `preload-${Date.now()}`;
    void checkForAppUpdate({ force: true, immediate: true }).then((updated) => {
      if (!updated) {
        performReload(fallbackTarget, { immediate: true });
      }
    });
  };

  window.addEventListener('focus', onFocusOrOnline);
  window.addEventListener('online', onFocusOrOnline);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('vite:preloadError', onPreloadError);

  window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      void checkForAppUpdate();
    }
  }, CHECK_INTERVAL_MS);
}
