import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ScrollPositionStore,
  buildRouteKey,
  canNavigateBackInApp,
  resolveScrollRestorePlan,
  type StorageLike,
} from './navigationRestore';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

test('ScrollPositionStore saves, retrieves by exact locationKey or routeKey, and persists across instances', () => {
  const storage = createMemoryStorage();
  const store1 = new ScrollPositionStore(storage);

  const routeKey = buildRouteKey('/templates', '?category=cafe');
  store1.save('key-a', routeKey, 1240.4, { containers: { sidebar: 210 } });
  store1.save('key-b', routeKey, 480);

  // Exact locationKey wins over shared routeKey
  assert.equal(store1.get('key-a', routeKey)?.y, 1240);
  assert.equal(store1.get('key-a', routeKey)?.containers?.sidebar, 210);
  assert.equal(store1.get('key-b', routeKey)?.y, 480);

  // New store instance hydrates from backing sessionStorage
  const store2 = new ScrollPositionStore(storage);
  assert.equal(store2.get('key-a', routeKey)?.y, 1240);
  // Unknown key falls back to latest saved position for that route
  assert.equal(store2.get('unknown-key', routeKey)?.y, 480);
});

test('resolveScrollRestorePlan restores exact scroll position on POP (Back/Forward)', () => {
  const store = new ScrollPositionStore(createMemoryStorage());
  store.save('home-1', '/', 1650);

  const plan = resolveScrollRestorePlan({
    navigationType: 'POP',
    locationKey: 'home-1',
    routeKey: '/',
    prevPathname: '/pricing',
    nextPathname: '/',
    hash: '',
    store,
  });

  assert.deepEqual(plan, { action: 'restore', y: 1650, x: 0, containers: undefined });
});

test('resolveScrollRestorePlan scrolls to top on PUSH to new page, preserves scroll on same-page query update, and respects hash', () => {
  const store = new ScrollPositionStore(createMemoryStorage());
  store.save('templates-1', '/templates', 920);

  // Forward navigation to a new page -> top
  const forwardPlan = resolveScrollRestorePlan({
    navigationType: 'PUSH',
    locationKey: 'pricing-1',
    routeKey: '/pricing',
    prevPathname: '/templates',
    nextPathname: '/pricing',
    hash: '',
    store,
  });
  assert.deepEqual(forwardPlan, { action: 'top', y: 0, x: 0 });

  // Changing filter query param on same pathname -> preserve scroll
  const filterPlan = resolveScrollRestorePlan({
    navigationType: 'REPLACE',
    locationKey: 'templates-2',
    routeKey: '/templates?category=salon',
    prevPathname: '/templates',
    nextPathname: '/templates',
    hash: '',
    store,
  });
  assert.deepEqual(filterPlan, { action: 'preserve' });

  // Forward navigation with anchor hash -> hash
  const hashPlan = resolveScrollRestorePlan({
    navigationType: 'PUSH',
    locationKey: 'features-1',
    routeKey: '/features',
    prevPathname: '/',
    nextPathname: '/features',
    hash: '#whatsapp',
    store,
  });
  assert.deepEqual(hashPlan, { action: 'hash', hash: '#whatsapp' });
});

test('canNavigateBackInApp returns false when history index is 0, true when index > 0 or unknown with same-origin referrer', () => {
  assert.equal(canNavigateBackInApp({ historyStateIdx: 0, inAppNavCount: 1 }), false);
  assert.equal(canNavigateBackInApp({ historyStateIdx: 2, inAppNavCount: 1 }), true);
  assert.equal(canNavigateBackInApp({ historyStateIdx: 0, inAppNavCount: 2 }), false);
  assert.equal(
    canNavigateBackInApp({ historyStateIdx: undefined, inAppNavCount: 1, sameOriginReferrer: true }),
    true,
  );
});
