import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateTrafficAlert } from './liveTraffic';

test('evaluateTrafficAlert returns healthy (green) below 70% of threshold', () => {
  const res = evaluateTrafficAlert(20, 100, 80, 0);
  assert.equal(res.status, 'healthy');
  assert.equal(res.percentOfThreshold, 20);
});

test('evaluateTrafficAlert returns elevated (amber) at 70-99% of threshold or high latency', () => {
  const near = evaluateTrafficAlert(75, 100, 90, 0);
  assert.equal(near.status, 'elevated');
  assert.equal(near.percentOfThreshold, 75);

  const slow = evaluateTrafficAlert(5, 100, 650, 0);
  assert.equal(slow.status, 'elevated');
});

test('evaluateTrafficAlert returns critical (red) when active sessions reach configurable threshold or on errors', () => {
  const customThreshold = evaluateTrafficAlert(10, 10, 50, 0);
  assert.equal(customThreshold.status, 'critical');
  assert.equal(customThreshold.percentOfThreshold, 100);

  const probeErr = evaluateTrafficAlert(2, 5000, 100, 0.5);
  assert.equal(probeErr.status, 'critical');
  assert.equal(probeErr.percentOfThreshold, 100);
});
