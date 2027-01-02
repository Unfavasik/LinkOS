import { useSyncExternalStore } from 'react';

export interface ProgressiveBlurConfig {
  /** Max blur radius in px (0–24). */
  maxBlurPx: number;
  /** Height of the progressive blur zone in px (60–180). */
  zoneHeightPx: number;
  /** Whether the matching 7-layer top-edge progressive blur is visible. */
  topEnabled: boolean;
}

export const PROGRESSIVE_BLUR_DEFAULTS: ProgressiveBlurConfig = {
  maxBlurPx: 20,
  zoneHeightPx: 120,
  topEnabled: true,
};

export function clampMaxBlur(value: number): number {
  if (!Number.isFinite(value)) return PROGRESSIVE_BLUR_DEFAULTS.maxBlurPx;
  return Math.max(0, Math.min(24, Math.round(value * 10) / 10));
}

export function clampZoneHeight(value: number): number {
  if (!Number.isFinite(value)) return PROGRESSIVE_BLUR_DEFAULTS.zoneHeightPx;
  return Math.max(60, Math.min(180, Math.round(value)));
}

let state: ProgressiveBlurConfig = { ...PROGRESSIVE_BLUR_DEFAULTS };
const listeners = new Set<() => void>();

function applyCssVars(cfg: ProgressiveBlurConfig): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--lk-pblur-max', `${cfg.maxBlurPx}px`);
  root.style.setProperty('--lk-pblur-height', `${cfg.zoneHeightPx}px`);
}

function emit(): void {
  applyCssVars(state);
  listeners.forEach((listener) => listener());
}

export const progressiveBlurStore = {
  getSnapshot(): ProgressiveBlurConfig {
    return state;
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  setMaxBlur(value: number): void {
    const next = clampMaxBlur(value);
    if (next === state.maxBlurPx) return;
    state = { ...state, maxBlurPx: next };
    emit();
  },
  setZoneHeight(value: number): void {
    const next = clampZoneHeight(value);
    if (next === state.zoneHeightPx) return;
    state = { ...state, zoneHeightPx: next };
    emit();
  },
  setTopEnabled(enabled: boolean): void {
    const next = Boolean(enabled);
    if (next === state.topEnabled) return;
    state = { ...state, topEnabled: next };
    emit();
  },
  reset(): void {
    state = { ...PROGRESSIVE_BLUR_DEFAULTS };
    emit();
  },
};

export function useProgressiveBlurConfig(): ProgressiveBlurConfig {
  return useSyncExternalStore(
    progressiveBlurStore.subscribe,
    progressiveBlurStore.getSnapshot,
    () => PROGRESSIVE_BLUR_DEFAULTS,
  );
}
