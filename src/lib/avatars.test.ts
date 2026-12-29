import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_AVATAR_URL,
  JONNA_AVATARS,
  getDeterministicJonnaAvatar,
  isLegacyDefaultAvatar,
  isPresetAvatarUrl,
  resolveAvatarUrl,
} from './avatars.ts';

test('JONNA_AVATARS exposes 24 unique preset URLs under /images/avatars/', () => {
  assert.equal(JONNA_AVATARS.length, 24);
  const urls = new Set(JONNA_AVATARS.map((a) => a.url));
  assert.equal(urls.size, 24);
  for (const avatar of JONNA_AVATARS) {
    assert.match(avatar.url, /^\/images\/avatars\/jonna-\d{2}\.svg$/);
    assert.equal(isPresetAvatarUrl(avatar.url), true);
  }
});

test('isLegacyDefaultAvatar detects empty values and deleted default-avatar.png', () => {
  assert.equal(isLegacyDefaultAvatar(undefined), true);
  assert.equal(isLegacyDefaultAvatar(null), true);
  assert.equal(isLegacyDefaultAvatar(''), true);
  assert.equal(isLegacyDefaultAvatar('   '), true);
  assert.equal(isLegacyDefaultAvatar('/images/default-avatar.png'), true);
  assert.equal(isLegacyDefaultAvatar('https://example.com/images/default-avatar.png'), true);
  assert.equal(isLegacyDefaultAvatar('https://cdn.example.com/photo.webp'), false);
  assert.equal(isLegacyDefaultAvatar(DEFAULT_AVATAR_URL), false);
});

test('getDeterministicJonnaAvatar is stable and case-insensitive', () => {
  assert.equal(getDeterministicJonnaAvatar(''), DEFAULT_AVATAR_URL);
  assert.equal(getDeterministicJonnaAvatar('Test@Example.com'), getDeterministicJonnaAvatar('test@example.com'));
  const distinct = new Set(
    Array.from({ length: 40 }, (_, i) => getDeterministicJonnaAvatar(`user-${i}@linkos.app`)),
  );
  assert.ok(distinct.size > 5, 'expected multiple distinct Jonna Kids avatars across seeds');
});

test('resolveAvatarUrl preserves custom photos and presets while replacing legacy defaults', () => {
  const custom = 'https://cdn.example.com/me.webp';
  assert.equal(resolveAvatarUrl(custom, 'user@example.com'), custom);

  const chosen = JONNA_AVATARS[7].url;
  assert.equal(resolveAvatarUrl(chosen, 'user@example.com'), chosen);

  assert.equal(
    resolveAvatarUrl('/images/default-avatar.png', 'user@example.com'),
    getDeterministicJonnaAvatar('user@example.com'),
  );
  assert.equal(
    resolveAvatarUrl(null, 'user@example.com'),
    getDeterministicJonnaAvatar('user@example.com'),
  );
});
