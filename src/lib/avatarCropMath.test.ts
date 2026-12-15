import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AVATAR_MAX_ZOOM,
  AVATAR_MIN_ZOOM,
  AVATAR_ZOOM_STEP,
  clampZoom,
  computeRotatedBoundingBox,
  computeScaledCropSize,
  normalizeRotation,
  rotateClockwise90,
  stepZoom,
  validateAvatarCandidate,
} from './avatarCropMath';

test('clampZoom and stepZoom stay within 1x to 3x bounds', () => {
  assert.equal(clampZoom(0.2), AVATAR_MIN_ZOOM);
  assert.equal(clampZoom(5), AVATAR_MAX_ZOOM);
  assert.equal(clampZoom(Number.NaN), AVATAR_MIN_ZOOM);
  assert.equal(clampZoom(1.567), 1.57);

  assert.equal(stepZoom(1, AVATAR_ZOOM_STEP), 1.25);
  assert.equal(stepZoom(2.9, AVATAR_ZOOM_STEP), 3);
  assert.equal(stepZoom(1.1, -AVATAR_ZOOM_STEP), 1);
});

test('normalizeRotation and rotateClockwise90 wrap cleanly around 360 degrees', () => {
  assert.equal(normalizeRotation(0), 0);
  assert.equal(normalizeRotation(360), 0);
  assert.equal(normalizeRotation(-90), 270);
  assert.equal(normalizeRotation(450), 90);
  assert.equal(rotateClockwise90(0), 90);
  assert.equal(rotateClockwise90(270), 0);
});

test('computeRotatedBoundingBox swaps dimensions on 90/270 and preserves on 0/180', () => {
  assert.deepEqual(computeRotatedBoundingBox(800, 400, 0), { width: 800, height: 400 });
  assert.deepEqual(computeRotatedBoundingBox(800, 400, 90), { width: 400, height: 800 });
  assert.deepEqual(computeRotatedBoundingBox(800, 400, 180), { width: 800, height: 400 });
  assert.deepEqual(computeRotatedBoundingBox(800, 400, 270), { width: 400, height: 800 });
});

test('computeScaledCropSize caps large crops to maxSize without upscaling small crops', () => {
  assert.deepEqual(computeScaledCropSize(1200, 1200, 512), { width: 512, height: 512 });
  assert.deepEqual(computeScaledCropSize(300, 300, 512), { width: 300, height: 300 });
  assert.deepEqual(computeScaledCropSize(1000, 500, 512), { width: 512, height: 256 });
  assert.deepEqual(computeScaledCropSize(0, 400, 512), { width: 0, height: 0 });
});

test('validateAvatarCandidate accepts supported images and rejects invalid/oversized files with clean messages', () => {
  const maxBytes = 20 * 1024 * 1024;
  assert.deepEqual(validateAvatarCandidate({ type: 'image/png', size: 120_000 }, maxBytes), { ok: true });
  assert.deepEqual(validateAvatarCandidate({ type: 'image/jpeg', size: 500_000 }, maxBytes), { ok: true });

  const badType = validateAvatarCandidate({ type: 'application/pdf', size: 1000 }, maxBytes);
  assert.equal(badType.ok, false);
  if (!badType.ok) {
    assert.equal(/webp|jpg|png|supabase|server/i.test(badType.error), false);
  }

  const tooBig = validateAvatarCandidate({ type: 'image/png', size: maxBytes + 1 }, maxBytes);
  assert.equal(tooBig.ok, false);
  if (!tooBig.ok) {
    assert.match(tooBig.error, /20 MB/);
  }
});
