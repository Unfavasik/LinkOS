import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  isWithinQuietHours,
  resetNotificationSettings,
  sanitizeNotificationSettings,
  shouldTriggerNotificationFeedback,
  summarizeNotificationStatus,
  updateNotificationSettings,
} from './notificationSettings';

test('sanitizeNotificationSettings rejects invalid inputs and fills defaults', () => {
  assert.deepEqual(sanitizeNotificationSettings(null), DEFAULT_NOTIFICATION_SETTINGS);
  const clean = sanitizeNotificationSettings({
    enabled: false,
    soundType: 'unknown-tone',
    quietStart: '99:99',
    quietEnd: '07:30',
    emailDigest: 'hourly',
  });
  assert.equal(clean.enabled, false);
  assert.equal(clean.soundType, 'chime');
  assert.equal(clean.quietStart, '22:00');
  assert.equal(clean.quietEnd, '07:30');
  assert.equal(clean.emailDigest, 'instant');
});

test('isWithinQuietHours handles overnight and daytime schedules accurately', () => {
  const lateNight = new Date(2026, 0, 15, 23, 30, 0);
  const earlyMorning = new Date(2026, 0, 15, 6, 45, 0);
  const afternoon = new Date(2026, 0, 15, 14, 15, 0);

  const overnight = { quietHoursEnabled: true, quietStart: '22:00', quietEnd: '08:00' };
  assert.equal(isWithinQuietHours(lateNight, overnight), true);
  assert.equal(isWithinQuietHours(earlyMorning, overnight), true);
  assert.equal(isWithinQuietHours(afternoon, overnight), false);

  const disabled = { ...overnight, quietHoursEnabled: false };
  assert.equal(isWithinQuietHours(lateNight, disabled), false);
});

test('shouldTriggerNotificationFeedback enforces master switch, categories, and quiet hours', () => {
  const active = { ...DEFAULT_NOTIFICATION_SETTINGS, quietHoursEnabled: true, quietStart: '22:00', quietEnd: '08:00' };
  const noon = new Date(2026, 0, 15, 12, 0, 0);
  const midnight = new Date(2026, 0, 15, 0, 30, 0);

  assert.deepEqual(shouldTriggerNotificationFeedback('announcement', active, noon), {
    playSound: true,
    vibrate: true,
    showBanner: true,
  });
  assert.deepEqual(shouldTriggerNotificationFeedback('announcement', active, midnight), {
    playSound: false,
    vibrate: false,
    showBanner: false,
  });

  const noAnnouncements = { ...active, announcementsAlerts: false };
  assert.deepEqual(shouldTriggerNotificationFeedback('announcement', noAnnouncements, noon), {
    playSound: false,
    vibrate: false,
    showBanner: false,
  });
});

test('updateNotificationSettings and summarizeNotificationStatus track sound selection', () => {
  const updated = updateNotificationSettings({ soundType: 'ripple', soundEnabled: true });
  assert.equal(updated.soundType, 'ripple');
  assert.equal(summarizeNotificationStatus(updated, new Date(2026, 0, 15, 12, 0, 0)), 'Aurora Ripple');

  const muted = updateNotificationSettings({ enabled: false });
  assert.equal(summarizeNotificationStatus(muted), 'Muted');

  resetNotificationSettings();
});
