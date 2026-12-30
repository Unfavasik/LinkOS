import { supabase, isSupabaseConfigured } from './supabase';
import type { RealtimeChannel } from '@supabase/supabase-js';

export interface LiveTrafficSnapshot {
  totalUsers: number;
  adminUsers: number;
  publicUsers: number;
  connected: boolean;
}

export interface ServerLoadProbeResult {
  latencyMs: number;
  errorRate: number;
  loadPercent: number;
  status: 'healthy' | 'elevated' | 'critical';
  checkedAt: number;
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

export function computeServerLoad(
  activeUsers: number,
  latencyMs: number,
  errorRate: number,
): { loadPercent: number; status: 'healthy' | 'elevated' | 'critical' } {
  const userScore =
    activeUsers <= 10
      ? activeUsers * 0.8
      : activeUsers <= 100
        ? 8 + ((activeUsers - 10) / 90) * 17
        : activeUsers <= 1000
          ? 25 + ((activeUsers - 100) / 900) * 30
          : 55 + Math.min(45, ((activeUsers - 1000) / 4000) * 45);

  const latencyScore =
    latencyMs <= 120
      ? (latencyMs / 120) * 5
      : latencyMs <= 400
        ? 5 + ((latencyMs - 120) / 280) * 20
        : latencyMs <= 1200
          ? 25 + ((latencyMs - 400) / 800) * 35
          : 60 + Math.min(35, ((latencyMs - 1200) / 1500) * 35);

  const errorPenalty = errorRate > 0 ? Math.min(80, Math.round(errorRate * 100) + 25) : 0;

  const raw = Math.round(
    Math.min(
      100,
      Math.max(2, Math.max(userScore, latencyScore * 0.85) + userScore * 0.25 + errorPenalty),
    ),
  );
  const status: 'healthy' | 'elevated' | 'critical' =
    raw >= 75 || errorRate >= 0.2 ? 'critical' : raw >= 50 ? 'elevated' : 'healthy';

  return { loadPercent: raw, status };
}

export async function measureServerLoadProbe(
  activeUsers: number,
): Promise<ServerLoadProbeResult> {
  const t0 = performance.now();
  let failures = 0;
  const totalProbes = 2;

  if (isSupabaseConfigured && supabase) {
    const [settingsRes, sessionRes] = await Promise.allSettled([
      supabase.from('system_settings').select('maintenance_mode').limit(1),
      supabase.auth.getSession(),
    ]);

    if (
      settingsRes.status === 'rejected' ||
      (settingsRes.status === 'fulfilled' && settingsRes.value.error)
    ) {
      failures += 1;
    }
    if (
      sessionRes.status === 'rejected' ||
      (sessionRes.status === 'fulfilled' && sessionRes.value.error)
    ) {
      failures += 1;
    }
  }

  const latencyMs = Math.max(1, Math.round(performance.now() - t0));
  const errorRate = failures / totalProbes;
  const { loadPercent, status } = computeServerLoad(activeUsers, latencyMs, errorRate);

  return {
    latencyMs,
    errorRate,
    loadPercent,
    status,
    checkedAt: Date.now(),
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
