import React, { useEffect, useRef } from 'react';
import { iosToast } from '../../lib/iosToastStore';
import {
  classifyNetworkQuality,
  getBrowserConnection,
  getNetworkToastSpec,
  NETWORK_OFFLINE_TOAST_ID,
  NETWORK_SLOW_TOAST_ID,
  readBrowserNetworkSample,
  type NetworkQuality,
} from '../../lib/networkStatus';

const SLOW_ALERT_COOLDOWN_MS = 45_000;
const PASSIVE_SLOW_FETCH_MS = 4_500;

/**
 * Monitors browser online/offline state, Network Information API speed metrics,
 * and slow fetch response latency. Automatically surfaces Apple iOS frosted
 * notifications when the user's internet slows down, goes offline, or returns.
 */
export const NetworkStatusMonitor: React.FC = () => {
  const qualityRef = useRef<NetworkQuality>('online');
  const lastSlowAlertRef = useRef<number>(0);

  useEffect(() => {
    let active = true;

    const retryConnection = async () => {
      const sample = readBrowserNetworkSample();
      if (!sample.online) {
        iosToast.warning(
          'Still offline',
          'No signal detected yet. Try moving to a spot with better coverage.',
          { icon: 'wifi-off', durationMs: 3600 },
        );
        return;
      }

      const started = performance.now();
      try {
        await fetch(`/favicon.ico?ping=${Date.now()}`, {
          method: 'HEAD',
          cache: 'no-store',
        });
        if (!active) return;
        const elapsed = performance.now() - started;
        evaluate(elapsed, true);
      } catch {
        if (!active) return;
        iosToast.warning(
          'Connection still unstable',
          'Connection is very slow. Please check your signal or move elsewhere.',
          { icon: 'wifi-low', durationMs: 4200 },
        );
      }
    };

    const evaluate = (probeLatencyMs?: number | null, forceSlowNotice = false) => {
      const sample = readBrowserNetworkSample(probeLatencyMs);
      const next = classifyNetworkQuality(sample);
      const prev = qualityRef.current;
      qualityRef.current = next;

      if (next === 'offline') {
        iosToast.dismiss(NETWORK_SLOW_TOAST_ID);
        const spec = getNetworkToastSpec('offline', prev);
        if (spec) {
          iosToast.show({
            id: spec.id,
            title: spec.title,
            description: spec.description,
            tone: spec.tone,
            icon: spec.icon,
            persistent: true,
            action: {
              label: 'Retry',
              onClick: () => void retryConnection(),
            },
          });
        }
        return;
      }

      // Clear persistent offline pill as soon as connectivity returns
      iosToast.dismiss(NETWORK_OFFLINE_TOAST_ID);

      if (next === 'slow') {
        const now = Date.now();
        if (forceSlowNotice || prev !== 'slow' || now - lastSlowAlertRef.current >= SLOW_ALERT_COOLDOWN_MS) {
          lastSlowAlertRef.current = now;
          const spec = getNetworkToastSpec('slow', prev);
          if (spec) {
            iosToast.show({
              id: spec.id,
              title: spec.title,
              description: spec.description,
              tone: spec.tone,
              icon: spec.icon,
              durationMs: spec.durationMs,
              persistent: false,
            });
          }
        }
        return;
      }

      // Connection is good
      iosToast.dismiss(NETWORK_SLOW_TOAST_ID);
      if (prev === 'offline') {
        const spec = getNetworkToastSpec('online', prev);
        if (spec) {
          iosToast.show({
            id: spec.id,
            title: spec.title,
            description: spec.description,
            tone: spec.tone,
            icon: spec.icon,
            durationMs: spec.durationMs,
            persistent: false,
          });
        }
      }
    };

    const handleOnline = () => evaluate(null);
    const handleOffline = () => evaluate(null);
    const handleConnectionChange = () => evaluate(null);

    // Initial evaluation on mount (catches users opening the app offline or on 2G/3G)
    evaluate(null);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const conn = getBrowserConnection();
    conn?.addEventListener?.('change', handleConnectionChange);

    // Lightweight passive PerformanceObserver for genuinely slow network responses
    let perfObserver: PerformanceObserver | null = null;
    if (typeof PerformanceObserver !== 'undefined') {
      try {
        perfObserver = new PerformanceObserver((list) => {
          if (!active || navigator.onLine === false) return;
          for (const entry of list.getEntries()) {
            const res = entry as PerformanceResourceTiming;
            if (
              (res.initiatorType === 'fetch' || res.initiatorType === 'xmlhttprequest') &&
              res.duration >= PASSIVE_SLOW_FETCH_MS
            ) {
              evaluate(res.duration);
              break;
            }
          }
        });
        perfObserver.observe({ type: 'resource', buffered: false });
      } catch {
        perfObserver = null;
      }
    }

    return () => {
      active = false;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      conn?.removeEventListener?.('change', handleConnectionChange);
      perfObserver?.disconnect();
    };
  }, []);

  return null;
};
