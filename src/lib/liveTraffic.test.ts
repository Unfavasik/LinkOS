import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateTrafficAlert,
  shouldJoinLiveTrafficPresence,
  summarizePresenceState,
} from './liveTraffic';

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

test('summarizePresenceState accurately separates mobile, desktop, visitors, admins, and unique IDs', () => {
  const snapshot = summarizePresenceState(
    {
      a: [
        { id: 'u1', device: 'mobile', isAdmin: false },
        { id: 'u1', device: 'mobile', isAdmin: false },
      ],
      b: [{ id: 'u2', device: 'desktop', isAdmin: false }],
      c: [{ id: 'u3', device: 'desktop', isAdmin: true }],
    },
    true,
  );
  assert.equal(snapshot.connected, true);
  assert.equal(snapshot.totalUsers, 4);
  assert.equal(snapshot.uniqueUsers, 3);
  assert.equal(snapshot.publicUsers, 3);
  assert.equal(snapshot.adminUsers, 1);
  assert.equal(snapshot.mobileUsers, 2);
  assert.equal(snapshot.desktopUsers, 2);
  assert.equal(snapshot.mobileVisitors, 2);
  assert.equal(snapshot.desktopVisitors, 1);
});

test('shouldJoinLiveTrafficPresence skips anonymous public visitors and includes signed-in/admin/app routes', () => {
  assert.equal(shouldJoinLiveTrafficPresence({ isSignedIn: false, isAdmin: false, path: '/' }), false);
  assert.equal(shouldJoinLiveTrafficPresence({ isSignedIn: false, isAdmin: false, path: '/templates' }), false);
  assert.equal(shouldJoinLiveTrafficPresence({ isSignedIn: false, isAdmin: false, path: '/pricing' }), false);
  assert.equal(shouldJoinLiveTrafficPresence({ isSignedIn: false, isAdmin: false, path: '/urbanbrew' }), false);

  assert.equal(shouldJoinLiveTrafficPresence({ isSignedIn: true, isAdmin: false, path: '/' }), true);
  assert.equal(shouldJoinLiveTrafficPresence({ isSignedIn: false, isAdmin: true, path: '/' }), true);
  assert.equal(shouldJoinLiveTrafficPresence({ isSignedIn: false, isAdmin: false, path: '/admin/settings' }), true);
  assert.equal(shouldJoinLiveTrafficPresence({ isSignedIn: false, isAdmin: false, path: '/dashboard' }), true);
});
