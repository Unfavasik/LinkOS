import test from 'node:test';
import assert from 'node:assert/strict';
import { createIosToastStore } from './iosToastStore';

test('semantic helpers create expected Apple iOS toast items', () => {
  let clock = 1000;
  const store = createIosToastStore(() => clock);

  store.saved('Profile Saved', 'Username updated.');
  clock += 1000;
  store.madePublic('Feedback Public', 'Visible on Recent Feedback.');
  clock += 1000;
  store.hidden('Feedback Hidden', 'Removed from public view.');

  const snap = store.getSnapshot();
  assert.equal(snap.length, 3);
  assert.equal(snap[0].title, 'Feedback Hidden');
  assert.equal(snap[0].icon, 'eye-off');
  assert.equal(snap[1].title, 'Feedback Public');
  assert.equal(snap[1].icon, 'eye');
  assert.equal(snap[2].title, 'Profile Saved');
  assert.equal(snap[2].icon, 'save');
});

test('caps visible toasts at 3 while keeping persistent offline toast pinned first', () => {
  let clock = 1000;
  const store = createIosToastStore(() => clock);

  store.show({
    id: 'offline',
    title: "You're offline",
    tone: 'error',
    icon: 'wifi-off',
    persistent: true,
  });
  clock += 1000;
  store.saved('One');
  clock += 1000;
  store.published('Two');
  clock += 1000;
  store.unpublished('Three');

  const snap = store.getSnapshot();
  assert.equal(snap.length, 3);
  assert.equal(snap[0].id, 'offline');
  assert.equal(snap[0].persistent, true);
  assert.equal(snap[1].title, 'Three');
  assert.equal(snap[2].title, 'Two');
});

test('deduplicates rapid identical toasts within 700ms and supports dismiss/clear', () => {
  let clock = 5000;
  const store = createIosToastStore(() => clock);

  const id1 = store.copied('Link copied', 'Ready to share.');
  clock += 200;
  const id2 = store.copied('Link copied', 'Ready to share.');

  assert.equal(id1, id2);
  assert.equal(store.getSnapshot().length, 1);

  store.dismiss(id1);
  assert.equal(store.getSnapshot().length, 0);
});
