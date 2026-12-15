import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDrawerPlanPrice,
  createPlanDrawerStore,
  getFeatureLockPreset,
  isPlanSufficient,
  resolveDefaultDrawerPlan,
} from './planDrawerStore';
import type { PlanCatalogEntry } from './plans';

const SAMPLE_CATALOG: PlanCatalogEntry[] = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'Get started with the basics',
    monthly_price: 0,
    monthly_discount_percent: 0,
    yearly_price: 0,
    discount_percent: 0,
    website_limit: 1,
    product_limit: 5,
    features: ['Linkos branding', 'Basic templates', 'Up to 5 products/services'],
    is_active: true,
    sort_order: 0,
  },
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'For small businesses',
    monthly_price: 299,
    monthly_discount_percent: 0,
    yearly_price: 2870,
    discount_percent: 20,
    website_limit: 3,
    product_limit: null,
    features: [
      'Custom page address (/yourname)',
      'Remove Linkos branding',
      'Contact & location',
      'Photo gallery',
      'Basic analytics',
      'Premium templates',
    ],
    is_active: true,
    sort_order: 1,
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'For growing businesses',
    monthly_price: 599,
    monthly_discount_percent: 0,
    yearly_price: 5750,
    discount_percent: 20,
    website_limit: 5,
    product_limit: null,
    features: [
      'Everything in Starter',
      'Advanced customization',
      'Online booking / WhatsApp CTAs',
      'Discounts & offers',
      'Customer reviews',
      'Social media links',
      'Priority support',
    ],
    is_active: true,
    sort_order: 2,
  },
];

test('resolveDefaultDrawerPlan selects required tier for free users and pro for starter users', () => {
  assert.equal(resolveDefaultDrawerPlan('free', 'starter'), 'starter');
  assert.equal(resolveDefaultDrawerPlan('free', 'pro'), 'pro');
  assert.equal(resolveDefaultDrawerPlan('starter', 'starter'), 'pro');
  assert.equal(resolveDefaultDrawerPlan('starter', 'pro'), 'pro');
  assert.equal(resolveDefaultDrawerPlan('free', undefined), 'pro');
});

test('isPlanSufficient validates starter vs pro requirements accurately', () => {
  assert.equal(isPlanSufficient('starter', 'starter'), true);
  assert.equal(isPlanSufficient('pro', 'starter'), true);
  assert.equal(isPlanSufficient('starter', 'pro'), false);
  assert.equal(isPlanSufficient('pro', 'pro'), true);
});

test('computeDrawerPlanPrice computes monthly and yearly prices and savings', () => {
  const pro = SAMPLE_CATALOG[2];
  const monthly = computeDrawerPlanPrice(pro, 'monthly');
  assert.equal(monthly.displayPrice, 599);
  assert.equal(monthly.periodLabel, '/ month');
  assert.equal(monthly.savingsAmount, 0);

  const yearly = computeDrawerPlanPrice(pro, 'yearly');
  assert.equal(yearly.displayPrice, 5750);
  assert.equal(yearly.listPrice, 599 * 12);
  assert.equal(yearly.savingsAmount, 599 * 12 - 5750);
  assert.equal(yearly.discountPercent, 20);
  assert.equal(yearly.periodLabel, '/ year');
});

test('getFeatureLockPreset resolves starter and pro requirements from plan catalog', () => {
  const analytics = getFeatureLockPreset('basic_analytics', SAMPLE_CATALOG);
  assert.equal(analytics.requiredPlan, 'starter');
  assert.match(analytics.title, /Analytics/i);

  const queue = getFeatureLockPreset('booking_whatsapp', SAMPLE_CATALOG);
  assert.equal(queue.requiredPlan, 'pro');
  assert.match(queue.title, /Live Queue/i);

  const domain = getFeatureLockPreset('external_domain', SAMPLE_CATALOG);
  assert.equal(domain.requiredPlan, 'pro');
});

test('createPlanDrawerStore manages open, plan selection, billing cycle, and close', () => {
  const store = createPlanDrawerStore();
  let notifications = 0;
  const unsub = store.subscribe(() => {
    notifications += 1;
  });

  assert.equal(store.getSnapshot().isOpen, false);

  store.openForFeature('booking_whatsapp', { currentPlan: 'free', source: 'sidebar' }, SAMPLE_CATALOG);
  const snap1 = store.getSnapshot();
  assert.equal(snap1.isOpen, true);
  assert.equal(snap1.selectedPlan, 'pro');
  assert.equal(snap1.payload?.requiredPlan, 'pro');
  assert.equal(snap1.payload?.source, 'sidebar');

  store.selectPlan('starter');
  assert.equal(store.getSnapshot().selectedPlan, 'starter');

  store.setBillingCycle('yearly');
  assert.equal(store.getSnapshot().billingCycle, 'yearly');

  store.close();
  assert.equal(store.getSnapshot().isOpen, false);
  assert.equal(notifications, 4);

  unsub();
});
