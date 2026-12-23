import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import {
  buildRouteKey,
  globalScrollStore,
  recordInAppNavigationVisit,
  resolveScrollRestorePlan,
  setLastNavigationType,
  type NavigationActionType,
} from '../../lib/navigationRestore';

const RESTORE_WINDOW_MS = 1800;

function readScrollableContainers(): Record<string, number> | undefined {
  if (typeof document === 'undefined') return undefined;
  const nodes = document.querySelectorAll<HTMLElement>('[data-scroll-restore]');
  if (!nodes.length) return undefined;
  const result: Record<string, number> = {};
  nodes.forEach((node) => {
    const id = node.getAttribute('data-scroll-restore');
    if (id && node.scrollTop > 0) {
      result[id] = Math.round(node.scrollTop);
    }
  });
  return Object.keys(result).length > 0 ? result : undefined;
}

function restoreScrollableContainers(containers?: Record<string, number>) {
  if (!containers || typeof document === 'undefined') return;
  for (const [id, top] of Object.entries(containers)) {
    const node = document.querySelector<HTMLElement>(`[data-scroll-restore="${CSS.escape(id)}"]`);
    if (node) {
      node.scrollTop = top;
    }
  }
}

/**
 * Global navigation & scroll restoration manager.
 *
 * - Continuously captures exact scroll position (window + tagged containers) for
 *   every visited route & history entry before leaving.
 * - On POP (browser Back/Forward or `navigate(-1)`), restores the exact saved
 *   position — including across React.lazy chunks and async data fetches — while
 *   immediately yielding if the user manually scrolls.
 * - On PUSH to a new page, scrolls cleanly to top (or to `#hash`).
 * - On same-pathname query/filter updates, preserves current scroll position.
 */
export const NavigationScrollManager: React.FC = () => {
  const location = useLocation();
  const navigationType = useNavigationType() as NavigationActionType;

  const activeEntryRef = useRef<{
    key: string;
    routeKey: string;
    pathname: string;
  }>({
    key: location.key,
    routeKey: buildRouteKey(location.pathname, location.search),
    pathname: location.pathname,
  });

  const prevPathnameRef = useRef<string | null>(null);
  const isRestoringRef = useRef(false);

  // Disable browser's competing auto-restoration so our async-aware restoration
  // owns exact positioning cleanly across lazy routes.
  useEffect(() => {
    if (typeof window === 'undefined' || !('scrollRestoration' in window.history)) return;
    const prev = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => {
      window.history.scrollRestoration = prev;
    };
  }, []);

  // Continuously save scroll position for the active entry (rAF-throttled on scroll,
  // plus synchronous capture on pointerdown/keydown/pagehide BEFORE any click triggers navigation).
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let rafId: number | null = null;

    const persistCurrent = () => {
      if (isRestoringRef.current) return;
      const current = activeEntryRef.current;
      globalScrollStore.save(current.key, current.routeKey, window.scrollY, {
        x: window.scrollX,
        containers: readScrollableContainers(),
      });
    };

    const onScroll = () => {
      if (isRestoringRef.current) return;
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        persistCurrent();
      });
    };

    const onPreNavigateCapture = (event: Event) => {
      // Save exact scrollY right before any link/button click or Enter-press starts navigation.
      if (event.type === 'keydown') {
        const key = (event as KeyboardEvent).key;
        if (key !== 'Enter' && key !== ' ') return;
      }
      persistCurrent();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', persistCurrent);
    document.addEventListener('pointerdown', onPreNavigateCapture, { capture: true, passive: true });
    document.addEventListener('keydown', onPreNavigateCapture, { capture: true, passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', persistCurrent);
      document.removeEventListener('pointerdown', onPreNavigateCapture, true);
      document.removeEventListener('keydown', onPreNavigateCapture, true);
    };
  }, []);

  // Handle route transitions: record visit, update active ref, and apply scroll plan.
  useLayoutEffect(() => {
    if (typeof window === 'undefined') return;

    setLastNavigationType(navigationType);

    const nextRouteKey = buildRouteKey(location.pathname, location.search);
    const prevPathname = prevPathnameRef.current;

    if (prevPathname === null || (navigationType === 'PUSH' && prevPathname !== location.pathname)) {
      recordInAppNavigationVisit();
    }

    const plan = resolveScrollRestorePlan({
      navigationType,
      locationKey: location.key,
      routeKey: nextRouteKey,
      prevPathname,
      nextPathname: location.pathname,
      hash: location.hash,
      store: globalScrollStore,
    });

    // Update active entry refs AFTER computing plan (and before any user scroll on new page).
    activeEntryRef.current = {
      key: location.key,
      routeKey: nextRouteKey,
      pathname: location.pathname,
    };
    prevPathnameRef.current = location.pathname;

    if (plan.action === 'preserve') {
      return;
    }

    if (plan.action === 'top') {
      isRestoringRef.current = false;
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      return;
    }

    if (plan.action === 'hash') {
      isRestoringRef.current = false;
      const targetId = plan.hash.replace(/^#/, '');
      if (!targetId) return;

      let cancelled = false;
      const startedAt = performance.now();
      const tryHashScroll = () => {
        if (cancelled) return;
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'auto', block: 'start' });
          return;
        }
        if (performance.now() - startedAt < RESTORE_WINDOW_MS) {
          window.requestAnimationFrame(tryHashScroll);
        }
      };
      tryHashScroll();
      return () => {
        cancelled = true;
      };
    }

    // POP restoration: restore exact saved Y (and container offsets), waiting cleanly
    // for lazy chunks / async data to expand page height, while canceling instantly
    // if the user scrolls manually.
    const targetY = plan.y;
    const targetX = plan.x;
    const containers = plan.containers;

    let cancelled = false;
    let rafId: number | null = null;
    let timeoutId: number | null = null;
    let observer: ResizeObserver | null = null;
    let lastProgrammaticY: number | null = null;
    const startedAt = performance.now();

    isRestoringRef.current = true;

    const finish = () => {
      if (cancelled) return;
      cancelled = true;
      isRestoringRef.current = false;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      observer?.disconnect();
      window.removeEventListener('wheel', cancelOnUserInput);
      window.removeEventListener('touchstart', cancelOnUserInput);
      window.removeEventListener('pointerdown', cancelOnUserInput);
      window.removeEventListener('scroll', cancelOnScroll);
      window.removeEventListener('keydown', cancelOnScrollKey);
    };

    const cancelOnUserInput = () => {
      finish();
    };

    const cancelOnScroll = () => {
      if (lastProgrammaticY === null) return;
      if (Math.abs(window.scrollY - lastProgrammaticY) > 6) {
        finish();
      }
    };

    const cancelOnScrollKey = (e: KeyboardEvent) => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key)) {
        finish();
      }
    };

    window.addEventListener('wheel', cancelOnUserInput, { passive: true });
    window.addEventListener('touchstart', cancelOnUserInput, { passive: true });
    window.addEventListener('pointerdown', cancelOnUserInput, { passive: true });
    window.addEventListener('scroll', cancelOnScroll, { passive: true });
    window.addEventListener('keydown', cancelOnScrollKey, { passive: true });

    const scrollProgrammatically = () => {
      const maxScrollableY = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      lastProgrammaticY = Math.min(targetY, maxScrollableY);
      window.scrollTo({ top: targetY, left: targetX, behavior: 'instant' });
      restoreScrollableContainers(containers);
      return maxScrollableY;
    };

    const attemptRestore = () => {
      if (cancelled) return;

      const maxScrollableY = scrollProgrammatically();
      const reachedTarget =
        targetY === 0 || (maxScrollableY >= targetY - 2 && Math.abs(window.scrollY - targetY) <= 4);

      if (reachedTarget) {
        // Hold briefly through one extra paint frame in case layout shifts slightly,
        // then finish cleanly.
        if (performance.now() - startedAt > 120 || targetY === 0) {
          finish();
          return;
        }
      }

      if (performance.now() - startedAt >= RESTORE_WINDOW_MS) {
        finish();
        return;
      }

      rafId = window.requestAnimationFrame(attemptRestore);
    };

    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        if (!cancelled) {
          scrollProgrammatically();
        }
      });
      observer.observe(document.documentElement);
    }

    attemptRestore();
    timeoutId = window.setTimeout(finish, RESTORE_WINDOW_MS + 50);

    return () => {
      // Persist latest scroll if we navigated away after restoration completed
      if (!isRestoringRef.current) {
        globalScrollStore.save(location.key, nextRouteKey, window.scrollY, {
          x: window.scrollX,
          containers: readScrollableContainers(),
        });
      }
      finish();
    };
  }, [location.key, location.pathname, location.search, location.hash, navigationType]);

  return null;
};
