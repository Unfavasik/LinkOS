import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  canNavigateBackInApp,
  getInAppNavigationCount,
} from '../lib/navigationRestore';

/**
 * Returns a Back handler that navigates cleanly to the exact previous page
 * (and restores its saved scroll position via POP navigation) whenever the user
 * arrived from inside Linkos, falling back to `fallbackPath` only when the page
 * was opened directly via URL/bookmark.
 */
export function useSmartBack(fallbackPath = '/') {
  const navigate = useNavigate();

  return useCallback(
    (overrideFallback?: string) => {
      const targetFallback = typeof overrideFallback === 'string' ? overrideFallback : fallbackPath;
      const historyStateIdx =
        typeof window !== 'undefined' && window.history?.state && typeof window.history.state === 'object'
          ? (window.history.state as { idx?: unknown }).idx
          : undefined;

      let sameOriginReferrer = false;
      if (typeof document !== 'undefined' && document.referrer && typeof window !== 'undefined') {
        try {
          sameOriginReferrer = new URL(document.referrer).origin === window.location.origin;
        } catch {
          sameOriginReferrer = false;
        }
      }

      if (
        canNavigateBackInApp({
          historyStateIdx,
          inAppNavCount: getInAppNavigationCount(),
          sameOriginReferrer,
        })
      ) {
        navigate(-1);
        return;
      }

      navigate(targetFallback);
    },
    [navigate, fallbackPath],
  );
}
