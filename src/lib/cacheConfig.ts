import type { SWRConfiguration } from 'swr';

export interface CachePolicy {
  /** Minimum ms between duplicate SWR requests for the same key. */
  dedupingIntervalMs: number;
  /** Optional background refresh interval in ms (undefined = no polling). */
  refreshIntervalMs?: number;
  /** Whether to refetch when browser window regains focus. */
  revalidateOnFocus: boolean;
  /** Whether to refetch on network reconnect. */
  revalidateOnReconnect: boolean;
  /** Cloudflare CDN s-maxage (seconds) for shared public data; 0 = never edge-cache. */
  edgeMaxAgeSec: number;
  /** Cloudflare CDN stale-while-revalidate (seconds); 0 = disabled. */
  edgeStaleWhileRevalidateSec: number;
}

/**
 * Single tunable cache configuration for LinkOS.
 * Adjust any TTL or deduping window here without touching individual components.
 *
 * Security rule:
 * - Private user data, auth state, payments, and admin-only data MUST keep
 *   `edgeMaxAgeSec: 0` and `edgeStaleWhileRevalidateSec: 0` (never shared-cached).
 */
export const CACHE_CONFIG = {
  /** Shared public catalog: templates rarely change. */
  templates: {
    dedupingIntervalMs: 5 * 60_000, // 5 min
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    edgeMaxAgeSec: 300, // 5 min CDN cache
    edgeStaleWhileRevalidateSec: 1800, // 30 min SWR
  },

  /** Shared public plan & pricing catalog. */
  plans: {
    dedupingIntervalMs: 5 * 60_000, // 5 min
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    edgeMaxAgeSec: 300,
    edgeStaleWhileRevalidateSec: 1800,
  },

  /** Public guides, team members, and announcements. */
  publicContent: {
    dedupingIntervalMs: 5 * 60_000, // 5 min
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    edgeMaxAgeSec: 300,
    edgeStaleWhileRevalidateSec: 1800,
  },

  /** Public site pages (slug / custom domain storefronts). */
  publicPages: {
    dedupingIntervalMs: 60_000, // 1 min
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    edgeMaxAgeSec: 60,
    edgeStaleWhileRevalidateSec: 300,
  },

  /** Global system settings (maintenance mode, feature flags): short TTL for fast propagation. */
  settings: {
    dedupingIntervalMs: 30_000, // 30s
    revalidateOnFocus: false,
    revalidateOnReconnect: true,
    edgeMaxAgeSec: 15,
    edgeStaleWhileRevalidateSec: 45,
  },

  /** Public feedback board (changes more often). */
  publicFeedback: {
    dedupingIntervalMs: 45_000, // 45s
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    edgeMaxAgeSec: 0,
    edgeStaleWhileRevalidateSec: 0,
  },

  /** Private signed-in user's websites & profile (NEVER edge-cached). */
  userPrivate: {
    dedupingIntervalMs: 30_000, // 30s
    revalidateOnFocus: false,
    revalidateOnReconnect: true,
    edgeMaxAgeSec: 0,
    edgeStaleWhileRevalidateSec: 0,
  },

  /** Private user analytics & notifications (shorter TTL, NEVER edge-cached). */
  userActivity: {
    dedupingIntervalMs: 20_000, // 20s
    revalidateOnFocus: false,
    revalidateOnReconnect: true,
    edgeMaxAgeSec: 0,
    edgeStaleWhileRevalidateSec: 0,
  },

  /** Admin-only counters and tables (NEVER edge-cached). */
  admin: {
    dedupingIntervalMs: 30_000, // 30s
    refreshIntervalMs: 120_000, // 2 min
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    edgeMaxAgeSec: 0,
    edgeStaleWhileRevalidateSec: 0,
  },
} as const satisfies Record<string, CachePolicy>;

export type CacheCategory = keyof typeof CACHE_CONFIG;

export function swrOptionsFor(category: CacheCategory): SWRConfiguration {
  const cfg = CACHE_CONFIG[category] as CachePolicy;
  return {
    dedupingInterval: cfg.dedupingIntervalMs,
    revalidateOnFocus: cfg.revalidateOnFocus,
    revalidateOnReconnect: cfg.revalidateOnReconnect,
    ...(cfg.refreshIntervalMs ? { refreshInterval: cfg.refreshIntervalMs } : {}),
  };
}

export const GLOBAL_SWR_CONFIG: SWRConfiguration = {
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  dedupingInterval: 30_000,
  focusThrottleInterval: 30_000,
  errorRetryCount: 2,
};

export function buildEdgeCacheHeader(category: CacheCategory): string {
  const cfg = CACHE_CONFIG[category];
  if (cfg.edgeMaxAgeSec <= 0) {
    return 'private, no-store';
  }
  return `public, max-age=0, s-maxage=${cfg.edgeMaxAgeSec}, stale-while-revalidate=${cfg.edgeStaleWhileRevalidateSec}`;
}
