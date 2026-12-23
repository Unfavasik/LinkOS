/**
 * Support Mode — a restricted admin panel view.
 *
 * Support staff are always in support mode. Owners and admins can also
 * temporarily switch into it to see exactly what support sees (and to work
 * ticket queues without full-power tools in the way). The flag is per-browser
 * and never changes the admin's real role.
 */
import { useSyncExternalStore } from 'react';
import { volatileStorage } from './volatileStorage';
import { normalizeRole, type AdminRole } from './adminPermissions';

const KEY = 'linkos_admin_support_mode_v1';
const listeners = new Set<() => void>();

export function subscribeSupportMode(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isSupportModeActive(): boolean {
  try {
    return volatileStorage.getItem(KEY) === 'on';
  } catch {
    return false;
  }
}

export function useSupportModeActive(): boolean {
  return useSyncExternalStore(subscribeSupportMode, isSupportModeActive, () => false);
}

export function setSupportMode(on: boolean): void {
  try {
    if (on) volatileStorage.setItem(KEY, 'on');
    else volatileStorage.removeItem(KEY);
  } catch {
    /* storage unavailable — mode just won't persist */
  }
  listeners.forEach((listener) => listener());
}

/** The role the panel should behave as, accounting for Support Mode. */
export function getEffectiveRole(role: string | null | undefined): AdminRole {
  const actual = normalizeRole(role);
  if (actual === 'support') return 'support';
  if (isSupportModeActive()) return 'support';
  return actual;
}
