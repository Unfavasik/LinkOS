export type NetworkQuality = 'online' | 'slow' | 'offline';

export interface NetworkSample {
  online: boolean;
  effectiveType?: string | null;
  rtt?: number | null;
  downlink?: number | null;
  saveData?: boolean;
  probeLatencyMs?: number | null;
}

export interface NetworkToastSpec {
  id: string;
  title: string;
  description: string;
  tone: 'success' | 'warning' | 'error';
  icon: 'wifi' | 'wifi-low' | 'wifi-off';
  persistent: boolean;
  durationMs: number;
}

export const NETWORK_OFFLINE_TOAST_ID = 'linkos-network-offline';
export const NETWORK_SLOW_TOAST_ID = 'linkos-network-slow';
export const NETWORK_RESTORED_TOAST_ID = 'linkos-network-restored';

const SLOW_EFFECTIVE_TYPES = new Set(['slow-2g', '2g', '3g']);
export const SLOW_RTT_THRESHOLD_MS = 500;
export const SLOW_DOWNLINK_THRESHOLD_MBPS = 0.8;
export const SLOW_PROBE_THRESHOLD_MS = 1800;

/**
 * Pure classification of current connection quality based on navigator.onLine,
 * Network Information API metrics, and optional round-trip probe latency.
 */
export function classifyNetworkQuality(sample: NetworkSample): NetworkQuality {
  if (!sample.online) {
    return 'offline';
  }

  const eff = (sample.effectiveType || '').toLowerCase().trim();
  if (eff && SLOW_EFFECTIVE_TYPES.has(eff)) {
    return 'slow';
  }

  if (typeof sample.rtt === 'number' && Number.isFinite(sample.rtt) && sample.rtt >= SLOW_RTT_THRESHOLD_MS) {
    return 'slow';
  }

  if (
    typeof sample.downlink === 'number' &&
    Number.isFinite(sample.downlink) &&
    sample.downlink > 0 &&
    sample.downlink <= SLOW_DOWNLINK_THRESHOLD_MBPS
  ) {
    return 'slow';
  }

  if (
    typeof sample.probeLatencyMs === 'number' &&
    Number.isFinite(sample.probeLatencyMs) &&
    sample.probeLatencyMs >= SLOW_PROBE_THRESHOLD_MS
  ) {
    return 'slow';
  }

  return 'online';
}

/**
 * Maps a network quality transition into the exact Apple iOS notification payload,
 * or null when no user-facing notification is needed.
 */
export function getNetworkToastSpec(
  next: NetworkQuality,
  prev: NetworkQuality,
): NetworkToastSpec | null {
  if (next === 'offline') {
    return {
      id: NETWORK_OFFLINE_TOAST_ID,
      title: "You're offline",
      description: 'No internet connection. Move to a better area or reconnect to continue.',
      tone: 'error',
      icon: 'wifi-off',
      persistent: true,
      durationMs: 0,
    };
  }

  if (next === 'slow') {
    return {
      id: NETWORK_SLOW_TOAST_ID,
      title: 'Slow internet connection',
      description: 'Your network is slow. Try moving to another spot with stronger signal.',
      tone: 'warning',
      icon: 'wifi-low',
      persistent: false,
      durationMs: 6500,
    };
  }

  if (next === 'online' && prev === 'offline') {
    return {
      id: NETWORK_RESTORED_TOAST_ID,
      title: 'Back online',
      description: 'Your internet connection has been restored.',
      tone: 'success',
      icon: 'wifi',
      persistent: false,
      durationMs: 3200,
    };
  }

  return null;
}

export interface BrowserNetworkConnection {
  effectiveType?: string;
  rtt?: number;
  downlink?: number;
  saveData?: boolean;
  addEventListener?: (type: 'change', listener: () => void) => void;
  removeEventListener?: (type: 'change', listener: () => void) => void;
}

export function getBrowserConnection(): BrowserNetworkConnection | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as Navigator & {
    connection?: BrowserNetworkConnection;
    mozConnection?: BrowserNetworkConnection;
    webkitConnection?: BrowserNetworkConnection;
  };
  return nav.connection ?? nav.mozConnection ?? nav.webkitConnection ?? null;
}

export function readBrowserNetworkSample(probeLatencyMs?: number | null): NetworkSample {
  if (typeof navigator === 'undefined') {
    return { online: true, probeLatencyMs: probeLatencyMs ?? null };
  }
  const conn = getBrowserConnection();
  return {
    online: navigator.onLine !== false,
    effectiveType: conn?.effectiveType ?? null,
    rtt: typeof conn?.rtt === 'number' ? conn.rtt : null,
    downlink: typeof conn?.downlink === 'number' ? conn.downlink : null,
    saveData: Boolean(conn?.saveData),
    probeLatencyMs: probeLatencyMs ?? null,
  };
}
