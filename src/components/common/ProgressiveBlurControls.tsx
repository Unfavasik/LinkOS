import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Pause, Play, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import {
  PROGRESSIVE_BLUR_DEFAULTS,
  progressiveBlurStore,
  useProgressiveBlurConfig,
} from '../../lib/progressiveBlurStore';
import { triggerHaptic } from '../../lib/haptics';

const SPRING_PANEL = { type: 'spring' as const, stiffness: 420, damping: 32, mass: 0.7 };
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);

/**
 * Compact Apple-style live control panel for the 5-layer `@cult-ui` Edge Blur overlays.
 * - Play/Pause Auto-Scroll (ping-pong smooth scroll; auto-pauses on manual wheel/touch/scrollbar/key scroll)
 * - Max Blur Strength slider (0px–24px; default 12px => [1, 2, 3, 6, 12])
 * - Blur Zone Height slider (60px–180px; default 75px)
 * - Top Progressive Blur toggle
 */
export const ProgressiveBlurControls: React.FC = () => {
  const { pathname } = useLocation();
  const config = useProgressiveBlurConfig();
  const [open, setOpen] = useState(false);
  const [autoScrolling, setAutoScrolling] = useState(false);
  const dirRef = useRef<1 | -1>(1);
  const rafRef = useRef<number | null>(null);
  const isProgrammaticScrollRef = useRef(false);

  // Hide inside embedded preview iframes, auth screens, and editor workspace
  const hiddenRoute =
    pathname.startsWith('/templates/preview/') ||
    pathname.startsWith('/admin/templates/') ||
    pathname.includes('/edit') ||
    pathname === '/auth' ||
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/reset-password';

  useEffect(() => {
    if (!autoScrolling) {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return undefined;
    }

    const stopAutoScroll = () => {
      setAutoScrolling(false);
    };

    // Pause immediately when user interacts via wheel, touch, scrollbar drag, or keyboard
    const onWheel = () => stopAutoScroll();
    const onTouchMove = () => stopAutoScroll();
    const onPointerDown = (e: PointerEvent) => {
      // Detect scrollbar grab (near right edge of viewport)
      if (e.clientX >= window.innerWidth - 18) {
        stopAutoScroll();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (SCROLL_KEYS.has(e.key)) stopAutoScroll();
    };
    const onScroll = () => {
      // If a scroll event arrives outside our rAF tick, treat it as manual scrollbar/trackpad scroll
      if (!isProgrammaticScrollRef.current) {
        stopAutoScroll();
      }
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScroll, { passive: true });

    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(48, Math.max(8, now - lastTime));
      lastTime = now;

      const maxScrollY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (maxScrollY <= 2) {
        setAutoScrolling(false);
        return;
      }

      const speedPxPerSec = 115;
      const step = (speedPxPerSec * dt) / 1000;
      const currentY = window.scrollY;
      let nextY = currentY + dirRef.current * step;

      if (nextY >= maxScrollY) {
        nextY = maxScrollY;
        dirRef.current = -1;
      } else if (nextY <= 0) {
        nextY = 0;
        dirRef.current = 1;
      }

      isProgrammaticScrollRef.current = true;
      window.scrollTo({ top: nextY, behavior: 'auto' });
      window.requestAnimationFrame(() => {
        isProgrammaticScrollRef.current = false;
      });

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScroll);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      isProgrammaticScrollRef.current = false;
    };
  }, [autoScrolling]);

  useEffect(() => {
    setAutoScrolling(false);
  }, [pathname]);

  if (hiddenRoute) return null;

  const isModified =
    config.maxBlurPx !== PROGRESSIVE_BLUR_DEFAULTS.maxBlurPx ||
    config.zoneHeightPx !== PROGRESSIVE_BLUR_DEFAULTS.zoneHeightPx ||
    config.topEnabled !== PROGRESSIVE_BLUR_DEFAULTS.topEnabled;

  return (
    <div className="fixed left-3 bottom-24 md:bottom-5 z-[55] flex flex-col items-start gap-2 pointer-events-none">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={SPRING_PANEL}
            role="dialog"
            aria-label="Progressive blur controls"
            className="pointer-events-auto w-[272px] rounded-2xl border border-black/10 dark:border-white/15 bg-white/88 dark:bg-[#16161a]/88 backdrop-blur-2xl shadow-[0_18px_48px_-12px_rgba(0,0,0,0.45)] p-3.5 text-[#111113] dark:text-white"
          >
            <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-black/[0.07] dark:border-white/[0.09]">
              <div className="flex items-center gap-2 min-w-0">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#007AFF] shrink-0" aria-hidden="true" />
                <span className="text-[12.5px] font-semibold tracking-[-0.01em] truncate">
                  Edge Blur
                </span>
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-[#007AFF]/12 text-[#007AFF] tabular-nums">
                  5L
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {isModified && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      progressiveBlurStore.reset();
                    }}
                    aria-label="Reset blur controls"
                    title="Reset defaults"
                    className="w-6 h-6 rounded-full inline-flex items-center justify-center text-[#6e6e73] dark:text-[#98989d] hover:bg-black/[0.06] dark:hover:bg-white/[0.1] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
                    setOpen(false);
                  }}
                  aria-label="Close blur controls"
                  className="w-6 h-6 rounded-full inline-flex items-center justify-center text-[#6e6e73] dark:text-[#98989d] hover:bg-black/[0.06] dark:hover:bg-white/[0.1] transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="space-y-3.5">
              {/* 1. Play / Pause Auto-Scroll */}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setAutoScrolling((prev) => !prev);
                }}
                aria-pressed={autoScrolling}
                className={`w-full h-9 rounded-xl px-3 flex items-center justify-center gap-2 text-[12.5px] font-semibold transition-colors cursor-pointer ${
                  autoScrolling
                    ? 'bg-[#007AFF] text-white hover:bg-[#0066D6]'
                    : 'bg-black/[0.06] dark:bg-white/[0.1] text-[#111113] dark:text-white hover:bg-black/[0.1] dark:hover:bg-white/[0.16]'
                }`}
              >
                {autoScrolling ? (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Pause Auto-Scroll</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Play Auto-Scroll</span>
                  </>
                )}
              </button>

              {/* 2. Max Blur Strength (0–24px) */}
              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="font-medium text-[#3c3c43] dark:text-[#d1d1d6]">
                    Max Blur Strength
                  </span>
                  <span className="font-semibold tabular-nums text-[#007AFF]">
                    {config.maxBlurPx}px
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  step={1}
                  value={config.maxBlurPx}
                  onChange={(e) => progressiveBlurStore.setMaxBlur(Number(e.target.value))}
                  aria-label="Max blur strength"
                  className="w-full h-1.5 rounded-full accent-[#007AFF] cursor-pointer"
                />
              </label>

              {/* 3. Blur Zone Height (60–180px) */}
              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="font-medium text-[#3c3c43] dark:text-[#d1d1d6]">
                    Blur Zone Height
                  </span>
                  <span className="font-semibold tabular-nums text-[#007AFF]">
                    {config.zoneHeightPx}px
                  </span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={180}
                  step={1}
                  value={config.zoneHeightPx}
                  onChange={(e) => progressiveBlurStore.setZoneHeight(Number(e.target.value))}
                  aria-label="Blur zone height"
                  className="w-full h-1.5 rounded-full accent-[#007AFF] cursor-pointer"
                />
              </label>

              {/* 4. Top Progressive Blur Toggle */}
              <div className="flex items-center justify-between gap-3 pt-0.5">
                <span className="text-[11.5px] font-medium text-[#3c3c43] dark:text-[#d1d1d6]">
                  Top Progressive Blur
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={config.topEnabled}
                  aria-label="Toggle top progressive blur"
                  onClick={() => {
                    triggerHaptic('selection');
                    progressiveBlurStore.setTopEnabled(!config.topEnabled);
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    config.topEnabled ? 'bg-[#34C759]' : 'bg-black/20 dark:bg-white/20'
                  }`}
                >
                  <span
                    className={`linkos-keep-light inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                      config.topEnabled ? 'translate-x-[22px]' : 'translate-x-[2px]'
                    }`}
                  />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => {
          triggerHaptic('selection');
          setOpen((prev) => !prev);
        }}
        aria-expanded={open}
        aria-label={open ? 'Hide blur controls' : 'Open progressive blur controls'}
        className="pointer-events-auto inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-black/10 dark:border-white/15 bg-white/75 dark:bg-[#16161a]/75 backdrop-blur-xl text-[12px] font-semibold text-[#111113] dark:text-white shadow-[0_8px_24px_-8px_rgba(0,0,0,0.35)] hover:bg-white/90 dark:hover:bg-[#1c1c22]/90 transition-colors cursor-pointer"
      >
        <SlidersHorizontal className="w-3.5 h-3.5 text-[#007AFF]" aria-hidden="true" />
        <span>Blur</span>
        {autoScrolling && (
          <span className="w-1.5 h-1.5 rounded-full bg-[#34C759]" aria-hidden="true" />
        )}
      </button>
    </div>
  );
};
