import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  getNotificationSoundMeta,
  isValidNotificationSoundId,
  playNotificationSound,
  type NotificationSoundId,
} from './notificationSounds';
import { triggerHaptic } from './haptics';

export type EmailDigestCadence = 'instant' | 'daily' | 'weekly' | 'off';

export interface NotificationSettings {
  enabled: boolean;
  soundEnabled: boolean;
  soundType: NotificationSoundId;
  vibrationEnabled: boolean;
  inAppBanners: boolean;
  unreadBadge: boolean;
  ordersAlerts: boolean;
  inquiriesAlerts: boolean;
  announcementsAlerts: boolean;
  securityAlerts: boolean;
  quietHoursEnabled: boolean;
  quietStart: string;
  quietEnd: string;
  emailDigest: EmailDigestCadence;
}

export const NOTIFICATION_PREFS_STORAGE_KEY = 'linkos:notification_prefs_v1';

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  enabled: true,
  soundEnabled: true,
  soundType: 'chime',
  vibrationEnabled: true,
  inAppBanners: true,
  unreadBadge: true,
  ordersAlerts: true,
  inquiriesAlerts: true,
  announcementsAlerts: true,
  securityAlerts: true,
  quietHoursEnabled: false,
  quietStart: '22:00',
  quietEnd: '08:00',
  emailDigest: 'instant',
};

const VALID_DIGESTS: ReadonlySet<EmailDigestCadence> = new Set(['instant', 'daily', 'weekly', 'off']);
const TIME_HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

function sanitizeTimeHHMM(raw: unknown, fallback: string): string {
  if (typeof raw === 'string' && TIME_HHMM_RE.test(raw.trim())) {
    return raw.trim();
  }
  return fallback;
}

export function sanitizeNotificationSettings(raw: unknown): NotificationSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_NOTIFICATION_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  const boolOr = (key: keyof NotificationSettings, fallback: boolean): boolean =>
    typeof obj[key] === 'boolean' ? (obj[key] as boolean) : fallback;

  return {
    enabled: boolOr('enabled', DEFAULT_NOTIFICATION_SETTINGS.enabled),
    soundEnabled: boolOr('soundEnabled', DEFAULT_NOTIFICATION_SETTINGS.soundEnabled),
    soundType: isValidNotificationSoundId(obj.soundType)
      ? obj.soundType
      : DEFAULT_NOTIFICATION_SETTINGS.soundType,
    vibrationEnabled: boolOr('vibrationEnabled', DEFAULT_NOTIFICATION_SETTINGS.vibrationEnabled),
    inAppBanners: boolOr('inAppBanners', DEFAULT_NOTIFICATION_SETTINGS.inAppBanners),
    unreadBadge: boolOr('unreadBadge', DEFAULT_NOTIFICATION_SETTINGS.unreadBadge),
    ordersAlerts: boolOr('ordersAlerts', DEFAULT_NOTIFICATION_SETTINGS.ordersAlerts),
    inquiriesAlerts: boolOr('inquiriesAlerts', DEFAULT_NOTIFICATION_SETTINGS.inquiriesAlerts),
    announcementsAlerts: boolOr('announcementsAlerts', DEFAULT_NOTIFICATION_SETTINGS.announcementsAlerts),
    securityAlerts: boolOr('securityAlerts', DEFAULT_NOTIFICATION_SETTINGS.securityAlerts),
    quietHoursEnabled: boolOr('quietHoursEnabled', DEFAULT_NOTIFICATION_SETTINGS.quietHoursEnabled),
    quietStart: sanitizeTimeHHMM(obj.quietStart, DEFAULT_NOTIFICATION_SETTINGS.quietStart),
    quietEnd: sanitizeTimeHHMM(obj.quietEnd, DEFAULT_NOTIFICATION_SETTINGS.quietEnd),
    emailDigest:
      typeof obj.emailDigest === 'string' && VALID_DIGESTS.has(obj.emailDigest as EmailDigestCadence)
        ? (obj.emailDigest as EmailDigestCadence)
        : DEFAULT_NOTIFICATION_SETTINGS.emailDigest,
  };
}

function parseMinutes(hhmm: string): number {
  const m = TIME_HHMM_RE.exec(hhmm);
  if (!m) return 0;
  return Number(m[1]) * 60 + Number(m[2]);
}

export function isWithinQuietHours(
  date: Date = new Date(),
  settings: Pick<NotificationSettings, 'quietHoursEnabled' | 'quietStart' | 'quietEnd'>,
): boolean {
  if (!settings.quietHoursEnabled) return false;
  const nowMin = date.getHours() * 60 + date.getMinutes();
  const startMin = parseMinutes(settings.quietStart);
  const endMin = parseMinutes(settings.quietEnd);
  if (startMin === endMin) return true;
  if (startMin < endMin) {
    return nowMin >= startMin && nowMin < endMin;
  }
  // Overnight quiet window (e.g. 22:00 -> 08:00)
  return nowMin >= startMin || nowMin < endMin;
}

export function shouldTriggerNotificationFeedback(
  kind: 'general' | 'announcement' | 'security' | 'order',
  settings: NotificationSettings,
  now: Date = new Date(),
): { playSound: boolean; vibrate: boolean; showBanner: boolean } {
  if (!settings.enabled) {
    return { playSound: false, vibrate: false, showBanner: false };
  }
  const categoryAllowed =
    kind === 'announcement'
      ? settings.announcementsAlerts
      : kind === 'order'
        ? settings.ordersAlerts
        : kind === 'security'
          ? settings.securityAlerts
          : settings.inquiriesAlerts;

  if (!categoryAllowed) {
    return { playSound: false, vibrate: false, showBanner: false };
  }

  const mutedBySchedule = isWithinQuietHours(now, settings);
  return {
    playSound: settings.soundEnabled && !mutedBySchedule,
    vibrate: settings.vibrationEnabled && !mutedBySchedule,
    showBanner: settings.inAppBanners && !mutedBySchedule,
  };
}

export function summarizeNotificationStatus(
  settings: NotificationSettings,
  now: Date = new Date(),
): string {
  if (!settings.enabled) return 'Muted';
  if (isWithinQuietHours(now, settings)) return 'Quiet Hours';
  if (!settings.soundEnabled) return 'Silent';
  return getNotificationSoundMeta(settings.soundType).name;
}

function readStoredNotificationSettings(): NotificationSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_NOTIFICATION_SETTINGS };
  try {
    const raw = window.localStorage.getItem(NOTIFICATION_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_NOTIFICATION_SETTINGS };
    return sanitizeNotificationSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_NOTIFICATION_SETTINGS };
  }
}

function writeStoredNotificationSettings(next: NotificationSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(NOTIFICATION_PREFS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors in restricted contexts.
  }
}

let currentSettings: NotificationSettings = readStoredNotificationSettings();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function getNotificationSettings(): NotificationSettings {
  return currentSettings;
}

export function updateNotificationSettings(
  patch: Partial<NotificationSettings>,
): NotificationSettings {
  const next = sanitizeNotificationSettings({ ...currentSettings, ...patch });
  currentSettings = next;
  writeStoredNotificationSettings(next);
  if (typeof document !== 'undefined') {
    flushSync(() => {
      emit();
    });
  } else {
    emit();
  }
  return next;
}

export function resetNotificationSettings(): NotificationSettings {
  return updateNotificationSettings({ ...DEFAULT_NOTIFICATION_SETTINGS });
}

export function previewNotificationFeedback(
  soundId: NotificationSoundId = currentSettings.soundType,
  options?: { vibrate?: boolean },
): void {
  playNotificationSound(soundId);
  if (options?.vibrate !== false && currentSettings.vibrationEnabled) {
    triggerHaptic('light');
  }
}

export function useNotificationSettings(): {
  settings: NotificationSettings;
  updateSettings: (patch: Partial<NotificationSettings>) => NotificationSettings;
  resetSettings: () => NotificationSettings;
} {
  const [, setTick] = useState(0);

  useEffect(() => {
    const onChange = () => setTick((n) => n + 1);
    listeners.add(onChange);
    return () => {
      listeners.delete(onChange);
    };
  }, []);

  return {
    settings: currentSettings,
    updateSettings: updateNotificationSettings,
    resetSettings: resetNotificationSettings,
  };
}
