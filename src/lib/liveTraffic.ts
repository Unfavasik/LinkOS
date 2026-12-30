import { supabase, isSupabaseConfigured } from './supabase';
import type { RealtimeChannel } from '@supabase/supabase-js';

export interface LiveTrafficSnapshot {
  totalUsers: number;
  adminUsers: number;
  publicUsers: number;
  connected: boolean;
}

export interface ServerTrafficStats {
  requestsLast60s: number;
  requestsLast10m: number;
  activeBlockedClients: number;
  checkedAt: string | null;
}

export interface ServerHealthProbeResult {
  latencyMs: number;
  errorRate: number;
  checkedAt: number;
  stats: ServerTrafficStats | null;
}

export interface TrafficAlertEvaluation {
  percentOfThreshold: number;
  status: 'healthy' | 'elevated' | 'critical';
  reason: string;
}

const CHANNEL_NAME = 'linkos:live-traffic';
const SESSION_TAB_KEY = 'linkos_live_tab_id';

function getTabPresenceKey(): string {
  try {
    const existing = window.sessionStorage.getItem(SESSION_TAB_KEY);
    if (existing) return existing;
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `tab_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(SESSION_TAB_KEY, created);
    return created;
  } catch {
    return `tab_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function evaluateTrafficAlert(
  activeSessions: number,
  alertThreshold: number,
  probeLatencyMs: number,
  errorRate: number,
): TrafficAlertEvaluation {
  const safeThreshold = Math.max(1, Math.round(alertThreshold || 100));
  const rawPct = Math.round((Math.max(0, activeSessions) / safeThreshold) * 100);
  const percentOfThreshold = Math.min(100, Math.max(0, rawPct));

  if (errorRate >= 0.2) {
    return {
      percentOfThreshold: Math.max(percentOfThreshold, 100),
      status: 'critical',
      reason: 'API health probe reported errors',
    };
  }
  if (activeSessions >= safeThreshold) {
    return {
      percentOfThreshold: 100,
      status: 'critical',
      reason: `Active sessions (${activeSessions}) reached alert threshold (${safeThreshold})`,
    };
  }
  if (percentOfThreshold >= 70 || probeLatencyMs >= 500) {
    return {
      percentOfThreshold,
      status: 'elevated',
      reason:
        probeLatencyMs >= 500
          ? `Elevated API latency (${probeLatencyMs} ms)`
          : `Approaching threshold (${activeSessions} / ${safeThreshold})`,
    };
  }
  return {
    percentOfThreshold,
    status: 'healthy',
    reason: 'Within configured threshold',
  };
}

export async function measureServerHealthAndTraffic(): Promise<ServerHealthProbeResult> {
  const t0 = performance.now();
  let failures = 0;
  const totalProbes = 2;
  let stats: ServerTrafficStats | null = null;

  if (isSupabaseConfigured && supabase) {
    const [settingsRes, statsRes] = await Promise.allSettled([
      supabase.from('system_settings').select('maintenance_mode').eq('id', 'global').limit(1),
      supabase.rpc('get_server_traffic_stats'),
    ]);

    if (
      settingsRes.status === 'rejected' ||
      (settingsRes.status === 'fulfilled' && settingsRes.value.error)
    ) {
      failures += 1;
    }
    if (
      statsRes.status === 'rejected' ||
      (statsRes.status === 'fulfilled' && statsRes.value.error)
    ) {
      failures += 1;
    } else if (statsRes.status === 'fulfilled' && statsRes.value.data) {
      const d = statsRes.value.data as Record<string, unknown>;
      stats = {
        requestsLast60s: Number(d.requests_last_60s ?? 0),
        requestsLast10m: Number(d.requests_last_10m ?? 0),
        activeBlockedClients: Number(d.active_blocked_clients ?? 0),
        checkedAt: typeof d.checked_at === 'string' ? d.checked_at : null,
      };
    }
  }

  const latencyMs = Math.max(1, Math.round(performance.now() - t0));
  const errorRate = failures / totalProbes;

  return {
    latencyMs,
    errorRate,
    checkedAt: Date.now(),
    stats,
  };
}

let sharedChannel: RealtimeChannel | null = null;
let sharedSubscribed = false;
let latestSnapshot: LiveTrafficSnapshot = {
  totalUsers: 1,
  adminUsers: 0,
  publicUsers: 1,
  connected: false,
};
let latestMeta: { path: string; isAdmin: boolean } = { path: '/', isAdmin: false };
const listeners = new Set<(snapshot: LiveTrafficSnapshot) => void>();

function readSnapshotFromChannel(channel: RealtimeChannel, connected: boolean): LiveTrafficSnapshot {
  const state = channel.presenceState<{ isAdmin?: boolean }>();
  const entries = Object.values(state).flat();
  let adminUsers = 0;
  let publicUsers = 0;
  for (const item of entries) {
    if (item?.isAdmin) adminUsers += 1;
    else publicUsers += 1;
  }
  const totalUsers = Math.max(1, adminUsers + publicUsers);
  return { totalUsers, adminUsers, publicUsers, connected };
}

function notifyListeners() {
  for (const listener of listeners) {
    listener(latestSnapshot);
  }
}

function ensureSharedChannel(): RealtimeChannel | null {
  if (!isSupabaseConfigured || !supabase) return null;
  if (sharedChannel) return sharedChannel;

  const channel = supabase.channel(CHANNEL_NAME, {
    config: { presence: { key: getTabPresenceKey() } },
  });

  const sync = (connected: boolean) => {
    latestSnapshot = readSnapshotFromChannel(channel, connected);
    notifyListeners();
  };

  channel
    .on('presence', { event: 'sync' }, () => sync(true))
    .on('presence', { event: 'join' }, () => sync(true))
    .on('presence', { event: 'leave' }, () => sync(true))
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        sharedSubscribed = true;
        try {
          await channel.track({
            path: latestMeta.path,
            isAdmin: latestMeta.isAdmin,
            joinedAt: new Date().toISOString(),
          });
        } catch {
          // Non-fatal presence error
        }
        sync(true);
      }
    });

  sharedChannel = channel;
  return channel;
}

export function updateLiveTrafficPresence(meta: { path: string; isAdmin: boolean }): void {
  latestMeta = meta;
  const channel = ensureSharedChannel();
  if (channel && sharedSubscribed) {
    void channel
      .track({
        path: meta.path,
        isAdmin: meta.isAdmin,
        updatedAt: new Date().toISOString(),
      })
      .catch(() => {});
  }
}

export function subscribeLiveTrafficSnapshot(
  onSnapshot: (snapshot: LiveTrafficSnapshot) => void,
): () => void {
  listeners.add(onSnapshot);
  const channel = ensureSharedChannel();
  if (channel && sharedSubscribed) {
    latestSnapshot = readSnapshotFromChannel(channel, true);
  }
  onSnapshot(latestSnapshot);

  return () => {
    listeners.delete(onSnapshot);
  };
}
