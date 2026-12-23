import React, { useEffect, useRef } from 'react';
import { iosToast } from '../../lib/iosToastStore';
import {
  getNetworkToastSpec,
  NETWORK_OFFLINE_TOAST_ID,
  NETWORK_SLOW_TOAST_ID,
  readBrowserNetworkSample,
  type NetworkQuality,
} from '../../lib/networkStatus';

/**
 * Monitors browser online/offline state and surfaces Apple iOS frosted
 * notifications only when the device genuinely goes offline or reconnects.
 * The repetitive "Slow internet connection" toast has been removed.
 */
export const NetworkStatusMonitor: React.FC = () => {
  const qualityRef = useRef<NetworkQuality>('online');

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

      try {
        await fetch(`/favicon.ico?ping=${Date.now()}`, {
          method: 'HEAD',
          cache: 'no-store',
        });
        if (!active) return;
        evaluate();
      } catch {
        if (!active) return;
        iosToast.warning(
          'Still unable to reach server',
          'Please check your internet connection and try again.',
          { icon: 'wifi-off', durationMs: 3600 },
        );
      }
    };

    const evaluate = () => {
      const sample = readBrowserNetworkSample();
      const next: NetworkQuality = sample.online ? 'online' : 'offline';
      const prev = qualityRef.current;
      qualityRef.current = next;

      // Always ensure any lingering slow toast is cleared.
      iosToast.dismiss(NETWORK_SLOW_TOAST_ID);

      if (next === 'offline') {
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

      // Clear persistent offline pill as soon as connectivity returns.
      iosToast.dismiss(NETWORK_OFFLINE_TOAST_ID);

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

    evaluate();

    window.addEventListener('online', evaluate);
    window.addEventListener('offline', evaluate);

    return () => {
      active = false;
      window.removeEventListener('online', evaluate);
      window.removeEventListener('offline', evaluate);
    };
  }, []);

  return null;
};
