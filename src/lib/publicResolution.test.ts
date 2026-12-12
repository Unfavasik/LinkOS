import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeWebsiteStatus,
  parsePublicWebsiteRow,
  parseResolvedCustomDomainPayload,
  parseResolvedPublicSlugPayload,
  pickResolvedProducts,
} from './publicResolution';
import type { Product } from '../types';

test('parseResolvedPublicSlugPayload parses live website payloads for /site/:slug and /:slug', () => {
  const parsed = parseResolvedPublicSlugPayload(
    {
      kind: 'website',
      slug: 'test1',
      data: {
        id: 'site-123',
        template_id: 'salon-royal-cuts',
        name: 'test1',
        slug: 'test1',
        status: 'live',
        content: {
          business_name: 'Royal Cuts',
          category: 'Salon & Studio',
          plan: 'free',
        },
        created_at: '2026-12-12T00:00:00Z',
        updated_at: '2026-12-12T00:00:00Z',
      },
    },
    'Test1',
  );

  assert.ok(parsed);
  assert.equal(parsed.kind, 'website');
  assert.equal(parsed.website.id, 'site-123');
  assert.equal(parsed.website.slug, 'test1');
  assert.equal(parsed.website.status, 'live');
  assert.equal(parsed.website.content.business_name, 'Royal Cuts');
});

test('parseResolvedPublicSlugPayload handles suspended, profile, reserved, and empty payloads', () => {
  const suspended = parseResolvedPublicSlugPayload({ kind: 'suspended', slug: 'test1' }, 'test1');
  assert.deepEqual(suspended, { kind: 'suspended', slug: 'test1' });

  const profile = parseResolvedPublicSlugPayload(
    { kind: 'profile', slug: 'anant', data: { id: 'prof-1', username: 'anant', business_name: 'Anant' } },
    'anant',
  );
  assert.ok(profile);
  assert.equal(profile.kind, 'profile');
  assert.equal(profile.profile.username, 'anant');

  assert.equal(parseResolvedPublicSlugPayload(null, 'test1'), null);
  assert.equal(parseResolvedPublicSlugPayload({ kind: 'website', data: { id: 'x' } }, 'dashboard'), null);
});

test('parseResolvedCustomDomainPayload normalizes domain host and suspension responses', () => {
  const live = parseResolvedCustomDomainPayload(
    {
      kind: 'website',
      data: { id: 'site-9', slug: 'myshop', status: 'live', content: { business_name: 'MyShop' } },
    },
    'MyShop.IN:443',
  );
  assert.ok(live);
  assert.equal(live.kind, 'website');
  assert.equal(live.website.slug, 'myshop');

  const suspended = parseResolvedCustomDomainPayload({ kind: 'suspended' }, 'MyShop.IN');
  assert.deepEqual(suspended, { kind: 'suspended', domain: 'myshop.in' });
});

test('parsePublicWebsiteRow & pickResolvedProducts enforce safe defaults and fallback precedence', () => {
  assert.equal(normalizeWebsiteStatus('live'), 'live');
  assert.equal(normalizeWebsiteStatus('draft'), 'draft');
  assert.equal(normalizeWebsiteStatus('anything-else'), 'draft');

  const row = parsePublicWebsiteRow({ id: 'w1', slug: 'test1', status: 'live' });
  assert.equal(row.name, 'My Website');
  assert.deepEqual(row.content, {});

  const p1 = [{ id: 't1', profile_id: 'w1', name: 'Cut', price: 300 }] as Product[];
  const p2 = [{ id: 's1', profile_id: 'w1', name: 'Wash', price: 150 }] as Product[];
  const p3 = [{ id: 'o1', profile_id: 'owner', name: 'Style', price: 500 }] as Product[];

  assert.deepEqual(pickResolvedProducts(p1, p2, p3), p1);
  assert.deepEqual(pickResolvedProducts([], p2, p3), p2);
  assert.deepEqual(pickResolvedProducts([], [], p3), p3);
  assert.deepEqual(pickResolvedProducts([], null, []), []);
});
