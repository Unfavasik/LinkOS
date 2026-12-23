import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildNavPlanBadge,
  getDashboardMobileDockTabs,
  getPublicMobileDockTabs,
  getPublicResourceLinks,
  isNavPathActive,
  resolveDashboardSectionTitle,
  resolveNavRole,
  resolveNavSurface,
} from './navigationFlow';

test('resolveNavRole and resolveNavSurface identify guest, member, and admin accurately', () => {
  assert.equal(resolveNavRole(false, false), 'guest');
  assert.equal(resolveNavRole(true, false), 'member');
  assert.equal(resolveNavRole(true, true), 'admin');

  assert.equal(resolveNavSurface('/'), 'public');
  assert.equal(resolveNavSurface('/pricing'), 'public');
  assert.equal(resolveNavSurface('/dashboard/websites'), 'dashboard');
  assert.equal(resolveNavSurface('/admin/plans'), 'admin');
});

test('getPublicResourceLinks hides My Support Tickets for guests and shows it for signed-in users', () => {
  const guest = getPublicResourceLinks('guest');
  assert.equal(guest.support.some((item) => item.id === 'tickets'), false);

  const member = getPublicResourceLinks('member');
  assert.equal(member.support.some((item) => item.id === 'tickets'), true);
});

test('getPublicMobileDockTabs and getDashboardMobileDockTabs maintain symmetric 5-slot dock with center Create', () => {
  const guestDock = getPublicMobileDockTabs('guest');
  assert.equal(guestDock.length, 5);
  assert.equal(guestDock[2].isPrimaryAction, true);
  assert.equal(guestDock[2].to, '/signup');
  assert.equal(guestDock[4].to, '/login');

  const memberDock = getPublicMobileDockTabs('member');
  assert.equal(memberDock[2].to, '/dashboard/websites/new');
  assert.equal(memberDock[4].to, '/dashboard');

  const adminDock = getPublicMobileDockTabs('admin');
  assert.equal(adminDock[2].to, '/admin/templates');
  assert.equal(adminDock[4].to, '/admin');

  const dashDock = getDashboardMobileDockTabs();
  assert.equal(dashDock.length, 5);
  assert.equal(dashDock[2].isPrimaryAction, true);
  assert.equal(dashDock[2].to, '/dashboard/websites/new');
  assert.equal(dashDock[4].action, 'open-menu');
});

test('buildNavPlanBadge reflects active, grace, and expired Pro plans with paused sites', () => {
  const now = new Date('2026-12-14T12:00:00Z');

  const free = buildNavPlanBadge({ plan: 'free' }, 0, now);
  assert.equal(free.badge.tone, 'neutral');
  assert.equal(free.badge.needsAttention, false);

  const grace = buildNavPlanBadge(
    {
      plan: 'pro',
      plan_expires_at: '2026-12-13T12:00:00Z',
      plan_grace_until: '2026-12-16T12:00:00Z',
    },
    0,
    now,
  );
  assert.equal(grace.badge.tone, 'amber');
  assert.equal(grace.badge.needsAttention, true);
  assert.equal(grace.badge.recommendedTier, 'pro');

  const expired = buildNavPlanBadge(
    {
      plan: 'free',
      plan_status: 'expired',
      previous_plan: 'pro',
      plan_expires_at: '2026-12-01T12:00:00Z',
    },
    4,
    now,
  );
  assert.equal(expired.badge.tone, 'red');
  assert.equal(expired.badge.needsAttention, true);
  assert.match(expired.badge.label, /4 Paused/);
  assert.equal(expired.badge.recommendedTier, 'pro');
});

test('isNavPathActive and resolveDashboardSectionTitle distinguish templates vs saved templates and subroutes', () => {
  assert.equal(isNavPathActive('/dashboard/templates', '', { to: '/dashboard/templates' }), true);
  assert.equal(
    isNavPathActive('/dashboard/templates', '?view=saved', { to: '/dashboard/templates' }),
    false,
  );
  assert.equal(
    isNavPathActive('/dashboard/templates', '?view=saved', {
      to: '/dashboard/templates?view=saved',
      query: 'view=saved',
    }),
    true,
  );
  assert.equal(resolveDashboardSectionTitle('/dashboard/templates', '?view=saved'), 'Saved Templates');
  assert.equal(resolveDashboardSectionTitle('/dashboard/websites/new'), 'New Website');
  assert.equal(isNavPathActive('/dashboard/websites', '', { to: '/dashboard/websites' }), true);
  assert.equal(isNavPathActive('/dashboard/websites/new', '', { to: '/dashboard/websites' }), false);
  assert.equal(
    isNavPathActive('/dashboard/websites/new', '', { to: '/dashboard/websites/new' }),
    true,
  );
  assert.equal(
    isNavPathActive('/dashboard/websites/abc-123', '', { to: '/dashboard/websites' }),
    true,
  );
});
