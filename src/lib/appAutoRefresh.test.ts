import assert from 'node:assert/strict';
import test from 'node:test';
import { isBuildVersionMismatch, shouldTriggerAutoReload } from './appAutoRefresh.ts';

test('isBuildVersionMismatch ignores dev and matching versions', () => {
  assert.equal(isBuildVersionMismatch('dev', 'abc123'), false);
  assert.equal(isBuildVersionMismatch('abc123', 'dev'), false);
  assert.equal(isBuildVersionMismatch('abc123', 'abc123'), false);
  assert.equal(isBuildVersionMismatch('abc123', ''), false);
  assert.equal(isBuildVersionMismatch('abc123', null), false);
});

test('isBuildVersionMismatch detects newly deployed build IDs', () => {
  assert.equal(isBuildVersionMismatch('abc123', 'def456'), true);
  assert.equal(isBuildVersionMismatch('abc123', '  def456  '), true);
});

test('shouldTriggerAutoReload prevents infinite reload loops for same version or during cooldown', () => {
  const now = 1_000_000;
  assert.equal(
    shouldTriggerAutoReload({
      targetVersion: 'v2',
      lastReloadedVersion: null,
      lastReloadTimestampMs: 0,
      nowMs: now,
    }),
    true,
  );
  assert.equal(
    shouldTriggerAutoReload({
      targetVersion: 'v2',
      lastReloadedVersion: 'v2',
      lastReloadTimestampMs: now - 60_000,
      nowMs: now,
    }),
    false,
  );
  assert.equal(
    shouldTriggerAutoReload({
      targetVersion: 'v3',
      lastReloadedVersion: 'v2',
      lastReloadTimestampMs: now - 5_000,
      nowMs: now,
    }),
    false,
  );
  assert.equal(
    shouldTriggerAutoReload({
      targetVersion: 'v3',
      lastReloadedVersion: 'v2',
      lastReloadTimestampMs: now - 20_000,
      nowMs: now,
    }),
    true,
  );
});
