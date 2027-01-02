import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

export interface ScrollHideInput {
  currentY: number;
  lastY: number;
  wasHidden: boolean;
  maxScrollY: number;
  topThreshold?: number;
  bottomThreshold?: number;
  deltaThreshold?: number;
}

/**
 * Pure transition helper for hiding bottom navigation while scrolling down
 * and revealing it again when scrolling up (or near top/bottom edges).
 */
export function computeScrollHideState({
  currentY,
  lastY,
  wasHidden,
  maxScrollY,
  topThreshold = 48,
  bottomThreshold = 48,
  deltaThreshold = 8,
}: ScrollHideInput): boolean {
  if (currentY <= topThreshold) return false;
  if (maxScrollY > 0 && maxScrollY - currentY <= bottomThreshold) return false;

  const delta = currentY - lastY;
  if (Math.abs(delta) < deltaThreshold) return wasHidden;
  return delta > 0;
}

/**
 * Tracks scroll direction and returns `true` when bottom chrome should slide
 * down out of view (scrolling down) and `false` when it should reappear (scrolling up).
 */
export function useScrollDirectionHide(options?: {
  topThreshold?: number;
  bottomThreshold?: number;
  deltaThreshold?: number;
}): boolean {
  const { pathname } = useLocation();
  const [hidden, setHidden] = useState(false);
  const lastYRef = useRef(0);
  const hiddenRef = useRef(false);
  const rafRef = useRef<number | null>(null);

  const topThreshold = options?.topThreshold ?? 48;
  const bottomThreshold = options?.bottomThreshold ?? 48;
  const deltaThreshold = options?.deltaThreshold ?? 8;

  useEffect(() => {
    hiddenRef.current = false;
    setHidden(false);
    lastYRef.current = typeof window !== 'undefined' ? Math.max(0, window.scrollY) : 0;
  }, [pathname]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    lastYRef.current = Math.max(0, window.scrollY);

    const update = () => {
      rafRef.current = null;
      const currentY = Math.max(0, window.scrollY);
      const maxScrollY = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const nextHidden = computeScrollHideState({
        currentY,
        lastY: lastYRef.current,
        wasHidden: hiddenRef.current,
        maxScrollY,
        topThreshold,
        bottomThreshold,
        deltaThreshold,
      });

      if (Math.abs(currentY - lastYRef.current) >= deltaThreshold || currentY <= topThreshold) {
        lastYRef.current = currentY;
      }

      if (nextHidden !== hiddenRef.current) {
        hiddenRef.current = nextHidden;
        setHidden(nextHidden);
      }
    };

    const onScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [topThreshold, bottomThreshold, deltaThreshold]);

  return hidden;
}
