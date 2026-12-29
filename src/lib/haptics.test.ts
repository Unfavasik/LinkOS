import test from 'node:test';
import assert from 'node:assert/strict';
import { resetAppPreferences, updateAppPreferences } from './appPreferences';
import { HAPTIC_PATTERNS, resolveHapticPattern, triggerHaptic } from './haptics';

test('resolveHapticPattern returns expected vibration patterns', () => {
  assert.equal(resolveHapticPattern('selection'), HAPTIC_PATTERNS.selection);
  assert.deepEqual(resolveHapticPattern('success'), [12, 36, 18]);
  assert.deepEqual(resolveHapticPattern('error'), [24, 36, 24, 36, 28]);
});

test('triggerHaptic respects appPreferences.haptics and force flag', () => {
  const calls: Array<number | number[]> = [];
  const origNav = globalThis.navigator;
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      vibrate: (pattern: number | number[]) => {
        calls.push(pattern);
        return true;
      },
    },
  });

  try {
    updateAppPreferences({ haptics: false });
    assert.equal(triggerHaptic('selection'), false);
    assert.equal(calls.length, 0);

    assert.equal(triggerHaptic('success', { force: true }), true);
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0], [12, 36, 18]);

    updateAppPreferences({ haptics: true });
    assert.equal(triggerHaptic('light'), true);
    assert.equal(calls.length, 2);
    assert.equal(calls[1], 12);
  } finally {
    resetAppPreferences();
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: origNav,
    });
  }
});
