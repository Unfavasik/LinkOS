import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CircuitOpenError,
  createCircuitBreaker,
  createSingleflight,
} from './resilientFetch';
import { offlineQueue } from './offlineQueue';
import { onRequestGet as healthGet } from '../../functions/api/health';
import { onRequestGet as publicCacheGet } from '../../functions/api/public-cache';

test('createCircuitBreaker transitions closed -> open -> half-open -> closed', async () => {
  let clock = 1000;
  const breaker = createCircuitBreaker({
    failureThreshold: 2,
    resetTimeoutMs: 5000,
    now: () => clock,
  });

  assert.equal(breaker.getState(), 'closed');

  await assert.rejects(() => breaker.execute(async () => { throw new Error('boom1'); }));
  assert.equal(breaker.getState(), 'closed');

  await assert.rejects(() => breaker.execute(async () => { throw new Error('boom2'); }));
  assert.equal(breaker.getState(), 'open');

  await assert.rejects(
    () => breaker.execute(async () => 'should-not-run'),
    (err: unknown) => err instanceof CircuitOpenError,
  );

  clock += 5000;
  assert.equal(breaker.getState(), 'half-open');

  const ok = await breaker.execute(async () => 'recovered');
  assert.equal(ok, 'recovered');
  assert.equal(breaker.getState(), 'closed');
  assert.equal(breaker.getFailures(), 0);
});

test('createSingleflight coalesces concurrent calls for the same key into one execution', async () => {
  const sf = createSingleflight();
  let calls = 0;

  const results = await Promise.all(
    Array.from({ length: 5 }, () =>
      sf.run('plans', async () => {
        calls += 1;
        await new Promise((r) => setTimeout(r, 15));
        return 'shared-value';
      }),
    ),
  );

  assert.equal(calls, 1);
  assert.deepEqual(results, Array(5).fill('shared-value'));
  assert.equal(sf.size(), 0);
});

test('offlineQueue moves items to dead-letter queue after 5 failed attempts and supports retry', async () => {
  offlineQueue.clear();
  offlineQueue.clearDeadLetters();

  const entry = offlineQueue.enqueue('update_note', { id: 'n1' });
  let lastResult = { processed: 0, failed: 0, deadLettered: 0 };

  for (let i = 0; i < 5; i += 1) {
    lastResult = await offlineQueue.flush(async () => {
      throw new Error('network down');
    });
  }

  assert.equal(lastResult.deadLettered, 1);
  assert.equal(offlineQueue.list().length, 0);
  const dlq = offlineQueue.listDeadLetters();
  assert.equal(dlq.length, 1);
  assert.equal(dlq[0]?.id, entry.id);
  assert.equal(dlq[0]?.lastError, 'network down');

  assert.equal(offlineQueue.retryDeadLetter(entry.id), true);
  assert.equal(offlineQueue.listDeadLetters().length, 0);
  assert.equal(offlineQueue.list().length, 1);
  assert.equal(offlineQueue.list()[0]?.attempts, 0);

  offlineQueue.clear();
  offlineQueue.clearDeadLetters();
});

test('API contract: /api/health returns no-store JSON with edge and supabase status', async () => {
  const res = await healthGet({ env: {} });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('cache-control') || '', /no-store/);
  const body = (await res.json()) as {
    ok: boolean;
    status: string;
    checks: { edge: string; supabase: string };
  };
  assert.equal(body.ok, true);
  assert.equal(body.status, 'ok');
  assert.equal(body.checks.edge, 'ok');
  assert.equal(body.checks.supabase, 'unconfigured');
});

test('API contract: /api/public-cache rejects Authorization headers and serves ETag + 304', async () => {
  const authRes = await publicCacheGet({
    request: new Request('https://linkos.app/api/public-cache?resource=plans', {
      headers: { authorization: 'Bearer secret' },
    }),
    env: { SUPABASE_URL: 'https://example.supabase.co', SUPABASE_ANON_KEY: 'anon' },
  });
  assert.equal(authRes.status, 400);
  assert.match(authRes.headers.get('cache-control') || '', /no-store/);

  const originalFetch = globalThis.fetch;
  let fetchCount = 0;
  globalThis.fetch = async () => {
    fetchCount += 1;
    return new Response(JSON.stringify([{ id: 'free' }]), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };

  try {
    const first = await publicCacheGet({
      request: new Request('https://linkos.app/api/public-cache?resource=plans'),
      env: { SUPABASE_URL: 'https://example.supabase.co', SUPABASE_ANON_KEY: 'anon' },
    });
    assert.equal(first.status, 200);
    const etag = first.headers.get('etag');
    assert.ok(etag, 'Expected ETag header');
    assert.match(first.headers.get('cache-control') || '', /s-maxage=300/);
    assert.equal(first.headers.get('x-linkos-cache'), 'edge-eligible');

    const second = await publicCacheGet({
      request: new Request('https://linkos.app/api/public-cache?resource=plans', {
        headers: { 'if-none-match': etag },
      }),
      env: { SUPABASE_URL: 'https://example.supabase.co', SUPABASE_ANON_KEY: 'anon' },
    });
    assert.equal(second.status, 304);
    assert.equal(second.headers.get('etag'), etag);
    assert.equal(fetchCount, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
