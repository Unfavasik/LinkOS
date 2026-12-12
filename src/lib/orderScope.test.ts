import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWebsiteInquiryOrder,
  buildOrderInsertCandidates,
  collectOwnedTargetIds,
  dedupeSortOrdersDesc,
  mergeCustomersWithOrders,
  resolveOrderSourceInfo,
  resolveStorefrontSubmissionTargets,
} from './orderScope';
import type { Customer, Order } from '../types';

test('storefront submissions use the generated website ID and keep the owner profile separate', () => {
  assert.deepEqual(
    resolveStorefrontSubmissionTargets({ id: 'site_generated', owner_profile_id: 'profile_owner' }),
    { orderTargetId: 'site_generated', ownerProfileId: 'profile_owner' },
  );
  assert.deepEqual(
    resolveStorefrontSubmissionTargets({ id: 'profile_legacy' }),
    { orderTargetId: 'profile_legacy', ownerProfileId: 'profile_legacy' },
  );
});

test('website contact form creates an order-scoped inquiry visible to the website owner', () => {
  const inquiry = buildWebsiteInquiryOrder(
    { id: 'site_generated', owner_profile_id: 'profile_owner' },
    {
      id: 'inq_1',
      name: 'Ariya Sen',
      phone: '+919876543210',
      message: 'Please call me about an appointment.',
      createdAt: '2026-12-12T12:31:00.000Z',
    },
  );

  assert.equal(inquiry?.profile_id, 'site_generated');
  assert.equal(inquiry?.product_name, 'Website contact inquiry');
  assert.equal(inquiry?.notes, 'Please call me about an appointment.');
  assert.equal(inquiry?.status, 'pending');
  assert.equal(
    buildWebsiteInquiryOrder({ id: '', owner_profile_id: '' }, {
      id: 'inq_2',
      name: 'Ariya Sen',
      phone: '+919876543210',
      message: 'Hello',
      createdAt: '2026-12-12T12:31:00.000Z',
    }),
    null,
  );
});

test('collectOwnedTargetIds includes profile id and all website ids without duplicates', () => {
  const ids = collectOwnedTargetIds('prof_test2', [
    { id: 'site_clothing_1' },
    { id: 'site_salon_2' },
    { id: 'prof_test2' },
    { id: '' },
  ]);

  assert.deepEqual(ids, ['prof_test2', 'site_clothing_1', 'site_salon_2']);
});

test('collectOwnedTargetIds works even when main profile id is missing', () => {
  const ids = collectOwnedTargetIds(null, [{ id: 'site_only_1' }]);
  assert.deepEqual(ids, ['site_only_1']);
});

test('buildOrderInsertCandidates provides schema-safe fallback without optional columns', () => {
  const order: Order = {
    id: 'ord_123',
    profile_id: 'site_clothing_1',
    customer_id: 'cust_123',
    customer_name: 'Asik Ikbal',
    customer_phone: '5666889659',
    product_name: 'Handloom Oxford Shirt ×1',
    quantity: 1,
    total_amount: 2890,
    notes: 'Order Ref: VSR-2922 · Size: M',
    items: [{ productId: 'p1', name: 'Handloom Oxford Shirt', price: 2890, quantity: 1 }],
    status: 'pending',
    created_at: '2026-12-12T12:31:00.000Z',
  };

  const { fullPayload, fallbackPayload } = buildOrderInsertCandidates(order);
  assert.equal(fullPayload.quantity, 1);
  assert.equal(fallbackPayload.quantity, undefined);
  assert.equal(fallbackPayload.profile_id, 'site_clothing_1');
  assert.equal(fallbackPayload.total_amount, 2890);
});

test('dedupeSortOrdersDesc removes duplicates and sorts newest first', () => {
  const older: Order = {
    id: 'ord_old',
    profile_id: 'prof_1',
    customer_name: 'A',
    customer_phone: '111',
    total_amount: 100,
    status: 'pending',
    created_at: '2026-12-11T10:00:00.000Z',
  };
  const newer: Order = {
    id: 'ord_new',
    profile_id: 'site_1',
    customer_name: 'Asik Ikbal',
    customer_phone: '5666889659',
    total_amount: 2890,
    status: 'pending',
    created_at: '2026-12-12T12:31:00.000Z',
  };

  const sorted = dedupeSortOrdersDesc([older, newer, newer]);
  assert.deepEqual(
    sorted.map((o) => o.id),
    ['ord_new', 'ord_old'],
  );
});

test('resolveOrderSourceInfo maps website orders to website name and slug', () => {
  const sites = [{ id: 'site_test2', name: 'test2', slug: 'test2' }];
  assert.deepEqual(resolveOrderSourceInfo('site_test2', 'prof_test2', sites), {
    kind: 'website',
    label: 'test2',
    slug: 'test2',
  });
  assert.deepEqual(resolveOrderSourceInfo('prof_test2', 'prof_test2', sites), {
    kind: 'profile',
    label: 'My Page',
  });
});

test('mergeCustomersWithOrders synthesizes storefront buyers missing from customers table', () => {
  const existing: Customer[] = [
    {
      id: 'cust_1',
      profile_id: 'prof_1',
      name: 'Existing Buyer',
      phone: '9999999999',
      email: 'a@b.com',
      total_orders: 2,
      total_spent: 500,
      created_at: '2026-12-10T10:00:00.000Z',
    },
  ];
  const orders: Order[] = [
    {
      id: 'ord_1',
      profile_id: 'site_test2',
      customer_name: 'Asik Ikbal',
      customer_phone: '5666889659',
      product_name: 'Handloom Oxford Shirt ×1',
      total_amount: 2890,
      notes: 'Order Ref: VSR-2922',
      status: 'pending',
      created_at: '2026-12-12T12:31:00.000Z',
    },
    {
      id: 'ord_2',
      profile_id: 'site_test2',
      customer_name: 'Asik Ikbal',
      customer_phone: '5666889659',
      product_name: 'Linen Trouser ×1',
      total_amount: 1990,
      status: 'pending',
      created_at: '2026-12-12T13:00:00.000Z',
    },
  ];

  const merged = mergeCustomersWithOrders(existing, orders);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].name, 'Asik Ikbal');
  assert.equal(merged[0].total_orders, 2);
  assert.equal(merged[0].total_spent, 4880);
});
