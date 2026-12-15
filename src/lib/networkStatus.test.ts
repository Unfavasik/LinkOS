import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyNetworkQuality,
  getNetworkToastSpec,
  NETWORK_OFFLINE_TOAST_ID,
  NETWORK_RESTORED_TOAST_ID,
  NETWORK_SLOW_TOAST_ID,
} from './networkStatus';

test('classifyNetworkQuality returns offline whenever online is false', () => {
  assert.equal(
    classifyNetworkQuality({ online: false, effectiveType: '4g', rtt: 40, downlink: 10 }),
    'offline',
  );
});

test('classifyNetworkQuality detects slow networks via effectiveType, RTT, downlink, or probe latency', () => {
  assert.equal(classifyNetworkQuality({ online: true, effectiveType: 'slow-2g' }), 'slow');
  assert.equal(classifyNetworkQuality({ online: true, effectiveType: '2g' }), 'slow');
  assert.equal(classifyNetworkQuality({ online: true, effectiveType: '3g' }), 'slow');
  assert.equal(classifyNetworkQuality({ online: true, effectiveType: '4g', rtt: 620 }), 'slow');
  assert.equal(classifyNetworkQuality({ online: true, effectiveType: '4g', downlink: 0.5 }), 'slow');
  assert.equal(classifyNetworkQuality({ online: true, effectiveType: '4g', probeLatencyMs: 2200 }), 'slow');
});

test('classifyNetworkQuality returns online for healthy 4G / broadband connections', () => {
  assert.equal(
    classifyNetworkQuality({ online: true, effectiveType: '4g', rtt: 75, downlink: 9.8, probeLatencyMs: 140 }),
    'online',
  );
  assert.equal(classifyNetworkQuality({ online: true }), 'online');
});

test('getNetworkToastSpec maps transitions to offline, slow, and back-online notifications', () => {
  const offline = getNetworkToastSpec('offline', 'online');
  assert.ok(offline);
  assert.equal(offline.id, NETWORK_OFFLINE_TOAST_ID);
  assert.equal(offline.persistent, true);
  assert.equal(offline.tone, 'error');

  const slow = getNetworkToastSpec('slow', 'online');
  assert.ok(slow);
  assert.equal(slow.id, NETWORK_SLOW_TOAST_ID);
  assert.equal(slow.persistent, false);
  assert.equal(slow.tone, 'warning');
  assert.match(slow.description, /signal|another spot|slow/i);

  const restored = getNetworkToastSpec('online', 'offline');
  assert.ok(restored);
  assert.equal(restored.id, NETWORK_RESTORED_TOAST_ID);
  assert.equal(restored.tone, 'success');

  assert.equal(getNetworkToastSpec('online', 'online'), null);
  assert.equal(getNetworkToastSpec('online', 'slow'), null);
});
