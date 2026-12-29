import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NOTIFICATION_SOUNDS,
  SOUND_PRESETS,
  getNotificationSoundMeta,
  isValidNotificationSoundId,
  playNotificationSound,
} from './notificationSounds';

test('provides 3 distinct offline-ready notification sound presets', () => {
  assert.equal(NOTIFICATION_SOUNDS.length, 3);
  const ids = new Set(NOTIFICATION_SOUNDS.map((s) => s.id));
  assert.deepEqual([...ids], ['chime', 'pulse', 'ripple']);

  assert.ok(SOUND_PRESETS.chime.length >= 2);
  assert.ok(SOUND_PRESETS.pulse.length >= 2);
  assert.ok(SOUND_PRESETS.ripple.length >= 3);

  // Distinct first frequencies ensure distinct auditory signatures
  assert.notEqual(SOUND_PRESETS.chime[0].freq, SOUND_PRESETS.pulse[0].freq);
  assert.notEqual(SOUND_PRESETS.pulse[0].freq, SOUND_PRESETS.ripple[0].freq);
});

test('isValidNotificationSoundId and getNotificationSoundMeta handle invalid inputs safely', () => {
  assert.equal(isValidNotificationSoundId('chime'), true);
  assert.equal(isValidNotificationSoundId('pulse'), true);
  assert.equal(isValidNotificationSoundId('ripple'), true);
  assert.equal(isValidNotificationSoundId('invalid'), false);
  assert.equal(getNotificationSoundMeta('ripple').name, 'Aurora Ripple');
});

test('playNotificationSound returns false cleanly without AudioContext in headless Node', () => {
  assert.equal(playNotificationSound('chime'), false);
});
