import { supabase, isSupabaseConfigured } from './supabase';
import type { RealtimeChannel } from '@supabase/supabase-js';

export type DeviceType = 'mobile' | 'desktop';

export interface PresenceMeta {
  id?: string;
  device?: DeviceType;
  path?: string;
  isAdmin?: boolean;
  joinedAt?: string;
  updatedAt?: string;
}

export interface LiveTrafficSnapshot {
  totalUsers: number;
  uniqueUsers: number;
  adminUsers: number;
  publicUsers: number;
  mobileUsers: number;
  desktopUsers: number;
  mobileVisitors: number;
  desktopVisitors: number;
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

export function detectDeviceType(): DeviceType {
  if (typeof window === 'undefined') return 'desktop';
  return window.innerWidth < 768 ? 'mobile' : 'desktop';
}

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

export function summarizePresenceState(
  state: Record<string, PresenceMeta[]>,
  connected: boolean,
): LiveTrafficSnapshot {
  const uniqueIds = new Set<string>();
  let adminUsers = 0;
  let publicUsers = 0;
  let mobileUsers = 0;
  let desktopUsers = 0;
  let mobileVisitors = 0;
  let desktopVisitors = 0;

  for (const [key, metas] of Object.entries(state)) {
    if (!Array.isArray(metas) || metas.length === 0) continue;
    for (const item of metas) {
      const id = typeof item?.id === 'string' && item.id ? item.id : key;
      uniqueIds.add(id);
      const isMobile = item?.device === 'mobile';
      if (isMobile) mobileUsers += 1;
      else desktopUsers += 1;

      if (item?.isAdmin) {
        adminUsers += 1;
      } else {
        publicUsers += 1;
        if (isMobile) mobileVisitors += 1;
        else desktopVisitors += 1;
      }
    }
  }

  const totalUsers = adminUsers + publicUsers;
  if (totalUsers === 0) {
    const localDevice = detectDeviceType();
    return {
      totalUsers: 1,
      uniqueUsers: 1,
      adminUsers: 0,
      publicUsers: 1,
      mobileUsers: localDevice === 'mobile' ? 1 : 0,
      desktopUsers: localDevice === 'desktop' ? 1 : 0,
      mobileVisitors: localDevice === 'mobile' ? 1 : 0,
      desktopVisitors: localDevice === 'desktop' ? 1 : 0,
      connected,
    };
  }

  return {
    totalUsers,
    uniqueUsers: uniqueIds.size,
    adminUsers,
    publicUsers,
    mobileUsers,
    desktopUsers,
    mobileVisitors,
    desktopVisitors,
    connected,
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
let presenceEventsBound = false;
let lastTrackedDevice: DeviceType = detectDeviceType();
let latestSnapshot: LiveTrafficSnapshot = {
  totalUsers: 1,
  uniqueUsers: 1,
  adminUsers: 0,
  publicUsers: 1,
  mobileUsers: detectDeviceType() === 'mobile' ? 1 : 0,
  desktopUsers: detectDeviceType() === 'desktop' ? 1 : 0,
  mobileVisitors: detectDeviceType() === 'mobile' ? 1 : 0,
  desktopVisitors: detectDeviceType() === 'desktop' ? 1 : 0,
  connected: false,
};
let latestMeta: { path: string; isAdmin: boolean } = { path: '/', isAdmin: false };
const listeners = new Set<(snapshot: LiveTrafficSnapshot) => void>();

function readSnapshotFromChannel(channel: RealtimeChannel, connected: boolean): LiveTrafficSnapshot {
  const state = channel.presenceState<PresenceMeta>();
  return summarizePresenceState(state, connected);
}

function notifyListeners() {
  for (const listener of listeners) {
    listener(latestSnapshot);
  }
}

function trackCurrentPresence(channel: RealtimeChannel): void {
  const device = detectDeviceType();
  lastTrackedDevice = device;
  void channel
    .track({
      id: getTabPresenceKey(),
      device,
      path: latestMeta.path,
      isAdmin: latestMeta.isAdmin,
      updatedAt: new Date().toISOString(),
    })
    .catch(() => {});
}

function bindPresenceLifecycleListeners(): void {
  if (presenceEventsBound || typeof window === 'undefined') return;
  presenceEventsBound = true;

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && sharedChannel && sharedSubscribed) {
      trackCurrentPresence(sharedChannel);
    }
  });

  window.addEventListener('resize', () => {
    if (!sharedChannel || !sharedSubscribed) return;
    const nextDevice = detectDeviceType();
    if (nextDevice !== lastTrackedDevice) {
      trackCurrentPresence(sharedChannel);
    }
  });
}

function ensureSharedChannel(): RealtimeChannel | null {
  if (!isSupabaseConfigured || !supabase) return null;
  if (sharedChannel) return sharedChannel;

  bindPresenceLifecycleListeners();

  const tabKey = getTabPresenceKey();
  const channel = supabase.channel(CHANNEL_NAME, {
    config: { presence: { key: tabKey } },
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
          const device = detectDeviceType();
          lastTrackedDevice = device;
          await channel.track({
            id: tabKey,
            device,
            path: latestMeta.path,
            isAdmin: latestMeta.isAdmin,
            joinedAt: new Date().toISOString(),
          });
        } catch {
          // Non-fatal presence error
        }
        sync(true);
      } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        sharedSubscribed = false;
        latestSnapshot = { ...latestSnapshot, connected: false };
        notifyListeners();
      }
    });

  sharedChannel = channel;
  return channel;
}

export interface PresenceEligibilityInput {
  isSignedIn?: boolean;
  isAdmin?: boolean;
  path?: string;
}

/**
 * Only open a persistent Supabase Realtime Presence WebSocket for signed-in users,
 * admins, or authenticated app routes (/dashboard, /admin). Anonymous public visitors
 * (Home, Templates, Pricing, public shops) stay off Presence to prevent exhausting
 * Supabase concurrent WebSocket limits during viral traffic spikes.
 */
export function shouldJoinLiveTrafficPresence({
  isSignedIn = false,
  isAdmin = false,
  path = '/',
}: PresenceEligibilityInput): boolean {
  if (isAdmin || isSignedIn) return true;
  if (path.startsWith('/admin') || path.startsWith('/dashboard')) return true;
  return false;
}

export function disconnectLiveTrafficPresence(): void {
  if (listeners.size > 0) return;
  if (!sharedChannel || !supabase) return;
  const ch = sharedChannel;
  sharedChannel = null;
  sharedSubscribed = false;
  latestSnapshot = { ...latestSnapshot, connected: false };
  void supabase.removeChannel(ch).catch(() => {});
}

export function updateLiveTrafficPresence(meta: {
  path: string;
  isAdmin: boolean;
  isSignedIn?: boolean;
}): void {
  latestMeta = { path: meta.path, isAdmin: meta.isAdmin };
  if (!shouldJoinLiveTrafficPresence(meta)) {
    disconnectLiveTrafficPresence();
    return;
  }
  const channel = ensureSharedChannel();
  if (channel && sharedSubscribed) {
    trackCurrentPresence(channel);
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
