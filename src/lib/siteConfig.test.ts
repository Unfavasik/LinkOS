import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RESERVED_PUBLIC_SLUGS,
  displaySlugUrl,
  fullSlugUrl,
  getAppHost,
  getAppOrigin,
  isPlatformHost,
  isValidPublicSlug,
  normalizePublicSlug,
} from './siteConfig.ts';

test('RESERVED_PUBLIC_SLUGS blocks every static route in App.tsx', () => {
  const appRoutes = [
    'about',
    'pricing',
    'features',
    'studio',
    'templates',
    'resources',
    'legal',
    'delete-account',
    'help',
    'announcements',
    'admin',
    'login',
    'signup',
    'reset-password',
    'onboarding',
    'dashboard',
    'site',
    'websites',
    'products',
    'orders',
    'customers',
    'analytics',
    'qr',
    'profile',
    'queue',
    'notifications',
  ];

  for (const route of appRoutes) {
    assert.equal(
      RESERVED_PUBLIC_SLUGS.has(route),
      true,
      `Expected static route "/${route}" to be present in RESERVED_PUBLIC_SLUGS`,
    );
    assert.equal(
      isValidPublicSlug(route),
      false,
      `Expected reserved route "${route}" to be rejected by isValidPublicSlug`,
    );
  }
});

test('isValidPublicSlug blocks path traversal, protocol injection, and malformed handles', () => {
  const invalidSlugs = [
    '',
    'ab',
    '../admin',
    'foo/bar',
    'https://evil.com',
    'skybrew cafe',
    '-leading-dash',
    '_leading_under',
    'a'.repeat(61),
    'LOGIN',
    '  dashboard  ',
  ];

  for (const slug of invalidSlugs) {
    assert.equal(isValidPublicSlug(slug), false, `Expected "${slug}" to be rejected`);
  }

  const validSlugs = ['skybrew-cafe', 'dr-mehta-dental', 'atelier_noor', 'fit99', 'a1b'];
  for (const slug of validSlugs) {
    assert.equal(isValidPublicSlug(slug), true, `Expected "${slug}" to be accepted`);
  }
});

test('isPlatformHost isolates platform hosts from merchant custom domains', () => {
  assert.equal(isPlatformHost('localhost'), true);
  assert.equal(isPlatformHost('127.0.0.1'), true);
  assert.equal(isPlatformHost('linkos-app.pages.dev'), true);
  assert.equal(isPlatformHost('preview-123.linkos-app.pages.dev'), true);
  assert.equal(isPlatformHost('ais-dev.run.app'), true);

  assert.equal(isPlatformHost('skybrew.in'), false);
  assert.equal(isPlatformHost('www.ateliernoor.com'), false);
  assert.equal(isPlatformHost('clinic.dr-mehta.org'), false);
});

test('VITE_APP_URL dynamically shifts platform host detection without code edits', () => {
  const prevUrl = process.env.VITE_APP_URL;
  try {
    process.env.VITE_APP_URL = 'https://linkos.in';
    assert.equal(isPlatformHost('linkos.in'), true);
    assert.equal(isPlatformHost('www.linkos.in'), true);
    assert.equal(isPlatformHost('shop.linkos.in'), true);
    assert.equal(isPlatformHost('merchant-custom.in'), false);
    assert.equal(getAppOrigin(), 'https://linkos.in');
    assert.equal(getAppHost(), 'linkos.in');
    assert.equal(displaySlugUrl('SkyBrew-Cafe'), 'linkos.in/skybrew-cafe');
    assert.equal(displaySlugUrl('SkyBrew-Cafe', { useSitePrefix: true }), 'linkos.in/site/skybrew-cafe');
    assert.equal(fullSlugUrl('SkyBrew-Cafe'), 'https://linkos.in/skybrew-cafe');
  } finally {
    if (prevUrl === undefined) delete process.env.VITE_APP_URL;
    else process.env.VITE_APP_URL = prevUrl;
  }
});

test('normalizePublicSlug trims and lowercases handles safely', () => {
  assert.equal(normalizePublicSlug('  SkyBrew-Cafe '), 'skybrew-cafe');
  assert.equal(normalizePublicSlug(null), '');
});
