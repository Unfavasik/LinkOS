import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_APP_PREFERENCES,
  formatTimeWithPreference,
  getCurrencySymbol,
  isValidTimeZone,
  resetAppPreferences,
  resolveEffectiveTimeZone,
  sanitizeAppPreferences,
  updateAppPreferences,
} from './appPreferences';

test('sanitizeAppPreferences falls back to defaults for invalid input', () => {
  assert.deepEqual(sanitizeAppPreferences(null), DEFAULT_APP_PREFERENCES);
  assert.deepEqual(
    sanitizeAppPreferences({
      themeAnimation: 'yes',
      reduceMotion: true,
      defaultCurrency: 'XYZ',
      timeFormat: '99h',
      timeZone: 'Invalid/Zone_123',
    }),
    {
      ...DEFAULT_APP_PREFERENCES,
      themeAnimation: false,
      reduceMotion: true,
      timeZone: 'auto',
    },
  );
});

test('enabling Reduce Motion turns off Theme Ink Animation and vice versa', () => {
  resetAppPreferences();
  const reduced = updateAppPreferences({ reduceMotion: true });
  assert.equal(reduced.reduceMotion, true);
  assert.equal(reduced.themeAnimation, false);

  const animated = updateAppPreferences({ themeAnimation: true });
  assert.equal(animated.themeAnimation, true);
  assert.equal(animated.reduceMotion, false);

  resetAppPreferences();
});

test('updateAppPreferences and resetAppPreferences update and restore values including timeZone', () => {
  const updated = updateAppPreferences({
    soundEffects: false,
    haptics: false,
    defaultCurrency: 'USD',
    timeFormat: '24h',
    timeZone: 'Asia/Kolkata',
  });
  assert.equal(updated.soundEffects, false);
  assert.equal(updated.haptics, false);
  assert.equal(updated.defaultCurrency, 'USD');
  assert.equal(updated.timeFormat, '24h');
  assert.equal(updated.timeZone, 'Asia/Kolkata');
  assert.equal(getCurrencySymbol('USD'), '$');
  assert.equal(isValidTimeZone('Asia/Kolkata'), true);
  assert.equal(isValidTimeZone('Not/ATimezone'), false);
  assert.equal(resolveEffectiveTimeZone('Asia/Kolkata'), 'Asia/Kolkata');

  const restored = resetAppPreferences();
  assert.deepEqual(restored, DEFAULT_APP_PREFERENCES);
});

test('formatTimeWithPreference respects 12h/24h and explicit timeZone', () => {
  const utcSample = new Date(Date.UTC(2026, 0, 15, 12, 0, 0));
  const ist = formatTimeWithPreference(utcSample, '24h', 'Asia/Kolkata');
  const utc = formatTimeWithPreference(utcSample, '24h', 'UTC');
  assert.match(ist, /17:30/);
  assert.match(utc, /12:00/);
  const utc12 = formatTimeWithPreference(utcSample, '12h', 'UTC');
  assert.match(utc12, /12:00/);
});
