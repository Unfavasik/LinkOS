import test from 'node:test';
import assert from 'node:assert/strict';
import { computeServerLoad } from './liveTraffic';

test('computeServerLoad returns healthy (green) under normal low traffic and fast latency', () => {
  const res = computeServerLoad(5, 80, 0);
  assert.equal(res.status, 'healthy');
  assert.ok(res.loadPercent < 50);
});

test('computeServerLoad returns elevated (amber) under moderate load', () => {
  const res = computeServerLoad(650, 650, 0);
  assert.equal(res.status, 'elevated');
  assert.ok(res.loadPercent >= 50 && res.loadPercent < 75);
});

test('computeServerLoad returns critical (red) under 5k concurrent users or high error rate', () => {
  const spike = computeServerLoad(5000, 1460, 0);
  assert.equal(spike.status, 'critical');
  assert.ok(spike.loadPercent >= 75);

  const errors = computeServerLoad(10, 100, 0.5);
  assert.equal(errors.status, 'critical');
  assert.ok(errors.loadPercent >= 75);
});
