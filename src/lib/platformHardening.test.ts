import test from 'node:test';
import assert from 'node:assert/strict';
import { retryWithBackoff, createLatestRequestController } from './resilientFetch';
import { offlineQueue } from './offlineQueue';
import { validateUploadFile, sanitizeUploadFilename } from './uploadGuard';
import { validatePublicHttpUrl } from './ssrfGuard';
import { formatLocalCurrency, formatLocalDate } from './localeFormat';

test('retryWithBackoff retries transient failures and stops on 4xx client errors', async () => {
  let attempts = 0;
  const result = await retryWithBackoff(
    async () => {
      attempts += 1;
      if (attempts < 3) throw new Error('temporary failure');
      return 'ok';
    },
    { maxAttempts: 4, baseDelayMs: 50, maxDelayMs: 100 },
  );
  assert.equal(result, 'ok');
  assert.equal(attempts, 3);

  let clientAttempts = 0;
  await assert.rejects(
    retryWithBackoff(
      async () => {
        clientAttempts += 1;
        const err = new Error('bad request') as Error & { status?: number };
        err.status = 400;
        throw err;
      },
      { maxAttempts: 3, baseDelayMs: 50 },
    ),
  );
  assert.equal(clientAttempts, 1);
});

test('createLatestRequestController aborts previous signal when next() is called', () => {
  const controller = createLatestRequestController();
  const s1 = controller.next();
  assert.equal(s1.aborted, false);
  const s2 = controller.next();
  assert.equal(s1.aborted, true);
  assert.equal(s2.aborted, false);
  controller.abort();
  assert.equal(s2.aborted, true);
});

test('offlineQueue enqueues, flushes, and retains failed mutations', async () => {
  offlineQueue.clear();
  const a = offlineQueue.enqueue('save_profile', { name: 'A' });
  const b = offlineQueue.enqueue('save_profile', { name: 'B' });
  assert.equal(offlineQueue.list().length, 2);

  const summary = await offlineQueue.flush(async (item) => {
    if (item.id === b.id) throw new Error('offline');
  });
  assert.equal(summary.processed, 1);
  assert.equal(summary.failed, 1);
  const remaining = offlineQueue.list();
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].id, b.id);
  assert.equal(remaining[0].attempts, 1);
  assert.notEqual(remaining[0].id, a.id);
  offlineQueue.clear();
});

test('validateUploadFile blocks dangerous extensions, wrong MIME types, and oversized files', () => {
  assert.equal(sanitizeUploadFilename('../../evil<script>.png'), 'evil_script_.png');

  const ok = validateUploadFile({ name: 'avatar.png', size: 1024, type: 'image/png' });
  assert.equal(ok.ok, true);

  const badExt = validateUploadFile({ name: 'payload.svg', size: 100, type: 'image/svg+xml' });
  assert.equal(badExt.ok, false);

  const badMime = validateUploadFile({ name: 'photo.jpg', size: 100, type: 'application/x-msdownload' });
  assert.equal(badMime.ok, false);

  const tooBig = validateUploadFile({ name: 'photo.jpg', size: 10 * 1024 * 1024, type: 'image/jpeg' });
  assert.equal(tooBig.ok, false);
});

test('validatePublicHttpUrl blocks SSRF targets (localhost, metadata, private IPs, non-http)', () => {
  assert.equal(validatePublicHttpUrl('https://linkos.app/docs').ok, true);
  assert.equal(validatePublicHttpUrl('http://localhost:3000').ok, false);
  assert.equal(validatePublicHttpUrl('http://127.0.0.1/admin').ok, false);
  assert.equal(validatePublicHttpUrl('http://169.254.169.254/latest/meta-data/').ok, false);
  assert.equal(validatePublicHttpUrl('http://10.0.0.1/internal').ok, false);
  assert.equal(validatePublicHttpUrl('http://192.168.1.1/').ok, false);
  assert.equal(validatePublicHttpUrl('http://[::1]/').ok, false);
  assert.equal(validatePublicHttpUrl('file:///etc/passwd').ok, false);
  assert.equal(validatePublicHttpUrl('https://user:pass@example.com').ok, false);
});

test('localeFormat formats currency and dates cleanly', () => {
  const formatted = formatLocalCurrency(1499, { currency: 'INR', locale: 'en-IN' });
  assert.ok(formatted.includes('1,499'));

  const dateStr = formatLocalDate('2026-12-29T00:00:00Z', { locale: 'en-US' });
  assert.ok(dateStr.includes('2026'));
  assert.equal(formatLocalDate('not-a-date'), '—');
});
