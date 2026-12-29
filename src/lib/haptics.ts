/**
 * Lightweight tactile feedback helper using the Web Vibration API (`navigator.vibrate`).
 * Fails silently on unsupported devices (desktop browsers, iOS Safari) and respects
 * the user's `haptics` preference in General Settings.
 */

import { getAppPreferences } from './appPreferences';

export type HapticStyle =
  | 'selection'
  | 'light'
  | 'medium'
  | 'heavy'
  | 'success'
  | 'warning'
  | 'error';

export const HAPTIC_PATTERNS: Record<HapticStyle, number | number[]> = {
  selection: 8,
  light: 12,
  medium: 20,
  heavy: 32,
  success: [12, 36, 18],
  warning: [18, 40, 18],
  error: [24, 36, 24, 36, 28],
};

export function resolveHapticPattern(style: HapticStyle = 'selection'): number | number[] {
  return HAPTIC_PATTERNS[style] ?? HAPTIC_PATTERNS.selection;
}

export interface HapticOptions {
  /** Play haptic feedback even if global preference check would skip (e.g. toggling Haptics ON). */
  force?: boolean;
  /** Optional explicit override from component state. */
  enabled?: boolean;
}

export function isHapticsSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export function triggerHaptic(
  style: HapticStyle = 'selection',
  options?: HapticOptions,
): boolean {
  const isEnabled = options?.force
    ? true
    : options?.enabled !== undefined
      ? options.enabled
      : getAppPreferences().haptics;

  if (!isEnabled) return false;
  if (!isHapticsSupported()) return false;

  try {
    return Boolean(navigator.vibrate(resolveHapticPattern(style)));
  } catch {
    return false;
  }
}
