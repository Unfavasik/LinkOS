import test from 'node:test';
import assert from 'node:assert/strict';
import { safePostAuthPath, resolveAuthRedirect } from './authSession';
import { resolveCafeTableLabel } from './cafeTables';
import { templateContentSnapshot } from './websites';
import type { Profile } from '../types';
import { TEMPLATES } from '../data/templates';

test('safePostAuthPath rejects auth routes and unsafe redirects', () => {
  assert.equal(safePostAuthPath('/dashboard/websites', '/dashboard'), '/dashboard/websites');
  assert.equal(safePostAuthPath('/login', '/dashboard'), '/dashboard');
  assert.equal(safePostAuthPath('/login?redirect=/admin', '/dashboard'), '/dashboard');
  assert.equal(safePostAuthPath('/signup', '/dashboard'), '/dashboard');
  assert.equal(safePostAuthPath('/reset-password', '/dashboard'), '/dashboard');
  assert.equal(safePostAuthPath('//evil.com', '/dashboard'), '/dashboard');
  assert.equal(safePostAuthPath('/\\evil.com', '/dashboard'), '/dashboard');
  assert.equal(safePostAuthPath('https://evil.com', '/dashboard'), '/dashboard');
});

test('resolveAuthRedirect routes admins to /admin and users to /dashboard', () => {
  assert.equal(resolveAuthRedirect(null, true), '/admin');
  assert.equal(resolveAuthRedirect('/dashboard', true), '/admin');
  assert.equal(resolveAuthRedirect('/dashboard/websites', true), '/admin');
  assert.equal(resolveAuthRedirect('/admin/users', true), '/admin/users');
  assert.equal(resolveAuthRedirect('/login', true), '/admin');
  assert.equal(resolveAuthRedirect(null, false), '/dashboard');
  assert.equal(resolveAuthRedirect('/dashboard/orders', false), '/dashboard/orders');
  assert.equal(resolveAuthRedirect('/signup', false), '/dashboard');
});

test('templateContentSnapshot preserves owner profile id for cafe_tables & product fallback', () => {
  const tpl = TEMPLATES[0];
  assert.ok(tpl, 'at least one template should exist');
  const ownerProfile = {
    id: 'prof_abc_123',
    user_id: 'user_xyz',
    business_name: 'Urban Brew',
  } as Profile;

  const snap = templateContentSnapshot(tpl, 'Urban Brew Site', ownerProfile);
  assert.equal(snap.id, 'prof_abc_123');
  assert.equal(snap.user_id, 'prof_abc_123');

  const emptySnap = templateContentSnapshot(tpl, 'New Site', null);
  assert.equal(emptySnap.id, '');
  assert.equal(emptySnap.user_id, '');
});

test('resolveCafeTableLabel falls back to first active table when URL table is invalid', () => {
  const rows = [
    { table_number: 1, label: 'Table 1' },
    { table_number: 2, label: 'Window 2' },
  ];

  assert.equal(resolveCafeTableLabel(rows, 'Table 2'), 'Window 2');
  assert.equal(resolveCafeTableLabel(rows, '2'), 'Window 2');
  assert.equal(resolveCafeTableLabel(rows, 'Table 99'), 'Table 1');
  assert.equal(resolveCafeTableLabel(rows, ''), 'Table 1');
  assert.equal(resolveCafeTableLabel([], 'Table 99', { isPreview: false }), 'Counter Pickup');
  assert.equal(resolveCafeTableLabel([], 'Table 2', { isPreview: true }), 'Table 2');
});
