import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, Check, RefreshCw } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  classifyTouchDirection,
  computeDampedPullDistance,
  computePullProgress,
  isPullAllowedForTarget,
  isPullThresholdMet,
  PULL_TRIGGER_THRESHOLD,
  type PullToRefreshPhase,
} from '../lib/pullToRefresh';

interface PullToRefreshProps {
  onRefresh: () => Promise<void> | void;
  disabled?: boolean;
  hapticsEnabled?: boolean;
}

const MIN_REFRESH_SPINNER_MS = 520;
const DONE_HOLD_MS = 500;
const RING_RADIUS = 9;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export const PullToRefresh: React.FC<PullToRefreshProps> = ({ onRefresh, disabled = false, hapticsEnabled = true }) => {
  const prefersReducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<PullToRefreshPhase>('idle');
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshedCount, setRefreshedCount] = useState(0);
  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;
  const hapticsRef = useRef(hapticsEnabled);
  hapticsRef.current = hapticsEnabled;
  const phaseRef = useRef<PullToRefreshPhase>('idle');
  const pullDistanceRef = useRef(0);
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const activeRef = useRef(false);
  const lockRef = useRef<'pending' | 'pull' | 'scroll'>('pending');
  const crossedThresholdRef = useRef(false);
  const minSpinnerTimerRef = useRef<number | null>(null);
  const doneTimerRef = useRef<number | null>(null);

  const updatePhase = (next: PullToRefreshPhase) => { phaseRef.current = next; setPhase(next); };
  const updatePullDistance = (next: number) => { pullDistanceRef.current = next; setPullDistance(next); };

  useEffect(() => {
    if (disabled || typeof window === 'undefined') return;
    const triggerHaptic = (duration: number) => {
      if (!hapticsRef.current || typeof navigator.vibrate !== 'function') return;
      try { navigator.vibrate(duration); } catch { /* unsupported devices */ }
    };
    const reset = () => {
      activeRef.current = false;
      lockRef.current = 'pending';
      crossedThresholdRef.current = false;
    };
    const onStart = (event: TouchEvent) => {
      if (event.touches.length !== 1 || phaseRef.current === 'refreshing' || phaseRef.current === 'done') { reset(); return; }
      if (!isPullAllowedForTarget(event.target)) return;
      activeRef.current = true;
      lockRef.current = 'pending';
      const touch = event.touches[0];
      startXRef.current = touch.clientX;
      startYRef.current = touch.clientY;
    };
    const onMove = (event: TouchEvent) => {
      if (!activeRef.current || event.touches.length !== 1 || phaseRef.current === 'refreshing' || phaseRef.current === 'done') return;
      const touch = event.touches[0];
      const dx = touch.clientX - startXRef.current;
      const dy = touch.clientY - startYRef.current;
      if (lockRef.current === 'pending') {
        const direction = classifyTouchDirection(dx, dy);
        if (direction === 'pending') return;
        lockRef.current = direction;
        if (direction === 'scroll') { activeRef.current = false; return; }
      }
      if (lockRef.current !== 'pull') return;
      if (!isPullAllowedForTarget(event.target)) { reset(); updatePullDistance(0); updatePhase('idle'); return; }
      const distance = computeDampedPullDistance(dy);
      if (distance <= 0) { updatePullDistance(0); updatePhase('idle'); return; }
      if (event.cancelable) event.preventDefault();
      const ready = isPullThresholdMet(distance);
      if (ready && !crossedThresholdRef.current) { crossedThresholdRef.current = true; triggerHaptic(12); }
      if (!ready) crossedThresholdRef.current = false;
      updatePullDistance(distance);
      updatePhase(ready ? 'ready' : 'pulling');
    };
    const onEnd = () => {
      if (!activeRef.current) return;
      const wasPulling = lockRef.current === 'pull';
      const finalDistance = pullDistanceRef.current;
      reset();
      if (!wasPulling) return;
      if (!isPullThresholdMet(finalDistance)) { updatePullDistance(0); updatePhase('idle'); return; }
      updatePhase('refreshing');
      updatePullDistance(PULL_TRIGGER_THRESHOLD);
      const startedAt = Date.now();
      void Promise.resolve().then(() => onRefreshRef.current()).catch(() => undefined).finally(() => {
        const remaining = Math.max(0, MIN_REFRESH_SPINNER_MS - (Date.now() - startedAt));
        minSpinnerTimerRef.current = window.setTimeout(() => {
          setRefreshedCount((count) => count + 1);
          updatePhase('done');
          triggerHaptic(8);
          doneTimerRef.current = window.setTimeout(() => { updatePullDistance(0); updatePhase('idle'); }, DONE_HOLD_MS);
        }, remaining);
      });
    };
    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd, { passive: true });
    window.addEventListener('touchcancel', onEnd, { passive: true });
    return () => {
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('touchcancel', onEnd);
      if (minSpinnerTimerRef.current !== null) window.clearTimeout(minSpinnerTimerRef.current);
      if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
    };
  }, [disabled]);

  const progress = computePullProgress(pullDistance);
  const isVisible = phase !== 'idle' && (pullDistance > 6 || phase === 'refreshing' || phase === 'done');
  const translateY = phase === 'refreshing' || phase === 'done' ? 18 : Math.max(-44, Math.min(34, pullDistance * 0.52 - 22));
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - (phase === 'refreshing' || phase === 'done' ? 1 : progress));
  const label = phase === 'done' ? 'Updated' : phase === 'refreshing' ? 'Refreshing…' : phase === 'ready' ? 'Release to refresh' : 'Pull to refresh';

  return <div data-testid="pull-to-refresh-indicator" data-ptr-state={phase} data-ptr-refreshed-count={refreshedCount} aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-[90] flex justify-center px-4">
    {phase === 'refreshing' && <div aria-hidden="true" className="fixed inset-x-0 top-0 z-[91] h-[2.5px] overflow-hidden bg-black/[0.06]"><motion.div initial={{ x: '-100%' }} animate={prefersReducedMotion ? { x: '0%' } : { x: ['-100%', '100%'] }} transition={prefersReducedMotion ? { duration: 0.2 } : { repeat: Infinity, duration: 1.05, ease: 'easeInOut' }} className="h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#007AFF] to-[#5AC8FA]" /></div>}
    <AnimatePresence>{isVisible && <motion.div key="ptr-pill" initial={prefersReducedMotion ? { opacity: 0 } : { y: -32, opacity: 0, scale: 0.9 }} animate={{ y: translateY, opacity: phase === 'pulling' ? Math.min(1, 0.35 + progress * 0.65) : 1, scale: phase === 'ready' ? 1.03 : 1 }} exit={prefersReducedMotion ? { opacity: 0 } : { y: -28, opacity: 0, scale: 0.92 }} className={`inline-flex items-center gap-2.5 rounded-full border bg-white/92 px-3.5 py-2 text-[#1C1C1E] shadow-[0_12px_28px_-10px_rgba(0,0,0,0.18)] ${phase === 'done' ? 'border-[#34C759]/45' : phase === 'ready' ? 'border-[#007AFF]/35' : 'border-black/[0.08]'}`}>
      <span className="relative flex h-6 w-6 items-center justify-center"><svg aria-hidden="true" viewBox="0 0 24 24" className="absolute inset-0 h-6 w-6 -rotate-90"><circle cx="12" cy="12" r={RING_RADIUS} fill="none" stroke="rgba(60,60,67,0.14)" strokeWidth="2" /><circle cx="12" cy="12" r={RING_RADIUS} fill="none" stroke={phase === 'done' ? '#34C759' : phase === 'ready' || phase === 'refreshing' ? '#007AFF' : '#8E8E93'} strokeWidth="2" strokeLinecap="round" strokeDasharray={RING_CIRCUMFERENCE} strokeDashoffset={strokeDashoffset} /></svg>{phase === 'done' ? <Check className="h-3.5 w-3.5 text-[#34C759]" /> : phase === 'refreshing' ? <RefreshCw className={`h-3.5 w-3.5 text-[#007AFF] ${prefersReducedMotion ? '' : 'animate-spin'}`} /> : <ArrowDown className="h-3.5 w-3.5 text-[#1C1C1E] transition-transform duration-200" style={{ transform: `rotate(${phase === 'ready' ? 180 : Math.round(progress * 140)}deg)` }} />}</span>
      <span className="text-[11.5px] font-semibold">{label}</span>
    </motion.div>}</AnimatePresence>
  </div>;
};
