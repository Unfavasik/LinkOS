import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CACHE_CONFIG,
  GLOBAL_SWR_CONFIG,
  buildEdgeCacheHeader,
  swrOptionsFor,
} from './cacheConfig';

test('private, user, and admin cache categories never allow shared edge caching', () => {
  for (const key of ['publicFeedback', 'userPrivate', 'userActivity', 'admin'] as const) {
    assert.equal(CACHE_CONFIG[key].edgeMaxAgeSec, 0);
    assert.equal(CACHE_CONFIG[key].edgeStaleWhileRevalidateSec, 0);
    assert.equal(buildEdgeCacheHeader(key), 'private, no-store');
  }
});

test('public shared categories emit s-maxage and stale-while-revalidate headers', () => {
  for (const key of ['templates', 'plans', 'publicContent', 'publicPages', 'settings'] as const) {
    const header = buildEdgeCacheHeader(key);
    assert.match(header, /^public, max-age=0, s-maxage=\d+, stale-while-revalidate=\d+$/);
  }
});

test('global SWR config disables focus and reconnect refetching by default', () => {
  assert.equal(GLOBAL_SWR_CONFIG.revalidateOnFocus, false);
  assert.equal(GLOBAL_SWR_CONFIG.revalidateOnReconnect, false);
  assert.equal(swrOptionsFor('templates').dedupingInterval, CACHE_CONFIG.templates.dedupingIntervalMs);
  assert.equal(swrOptionsFor('plans').revalidateOnFocus, false);
});
