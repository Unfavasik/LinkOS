import test from 'node:test';
import assert from 'node:assert/strict';
import {
  areAllWebsitesSelected,
  computeAccountHeroStatus,
  computeBusinessModerationSummary,
  countSuspendedWebsites,
  getAdminPlanVisualTheme,
  isSiteEffectivelySuspended,
  partitionSelectedWebsitesByState,
  toggleAllWebsitesSelection,
  toggleSingleWebsiteSelection,
} from './suspension';

test('computeBusinessModerationSummary derives live, draft, partial, and suspended states accurately', () => {
  // Business with draft profile but live websites should display Live
  const withLiveSite = computeBusinessModerationSummary(
    { is_published: false, is_suspended: false },
    [
      { id: 'w1', status: 'live', is_suspended: false },
      { id: 'w2', status: 'draft', is_suspended: false },
    ],
  );
  assert.equal(withLiveSite.status, 'live');
  assert.equal(withLiveSite.label, 'Live');
  assert.equal(withLiveSite.liveWebsites, 1);

  // Partial suspension when 1 of 2 sites is suspended
  const partial = computeBusinessModerationSummary(
    { is_published: true, is_suspended: false },
    [
      { id: 'w1', status: 'live', is_suspended: true },
      { id: 'w2', status: 'live', is_suspended: false },
    ],
  );
  assert.equal(partial.status, 'partial_suspended');
  assert.equal(partial.scope, 'site');
  assert.equal(partial.label, '1/2 Sites Suspended');
  assert.equal(partial.suspendedWebsites, 1);

  // Full suspension when all websites are suspended
  const allSitesSuspended = computeBusinessModerationSummary(
    { is_published: true, is_suspended: false },
    [
      { id: 'w1', status: 'live', is_suspended: true },
      { id: 'w2', status: 'draft', is_suspended: true },
    ],
  );
  assert.equal(allSitesSuspended.status, 'suspended');
  assert.equal(allSitesSuspended.scope, 'site');
  assert.equal(allSitesSuspended.label, 'Site Suspended');

  // Account-level suspension marks all websites effectively suspended
  const accountSuspended = computeBusinessModerationSummary(
    { is_published: true, is_suspended: true },
    [{ id: 'w1', status: 'live', is_suspended: false }],
  );
  assert.equal(accountSuspended.status, 'suspended');
  assert.equal(accountSuspended.scope, 'user');
  assert.equal(accountSuspended.label, 'User Suspended');
  assert.equal(accountSuspended.suspendedWebsites, 1);
  assert.equal(isSiteEffectivelySuspended({ is_suspended: false }, { is_suspended: true }), true);
});

test('selection helpers support ticking individual websites and Select All toggle', () => {
  const sites = [
    { id: 'w1', status: 'live', is_suspended: false },
    { id: 'w2', status: 'live', is_suspended: true },
    { id: 'w3', status: 'draft', is_suspended: false },
  ];

  let selected: string[] = [];
  selected = toggleSingleWebsiteSelection(selected, 'w1');
  assert.deepEqual(selected, ['w1']);
  assert.equal(areAllWebsitesSelected(sites, selected), false);

  // Tapping Select All ticks every website
  selected = toggleAllWebsitesSelection(sites, selected);
  assert.deepEqual(selected, ['w1', 'w2', 'w3']);
  assert.equal(areAllWebsitesSelected(sites, selected), true);

  // Partition separates active vs already-suspended sites cleanly
  const { toSuspendIds, toUnsuspendIds } = partitionSelectedWebsitesByState(sites, selected);
  assert.deepEqual(toSuspendIds, ['w1', 'w3']);
  assert.deepEqual(toUnsuspendIds, ['w2']);

  // Tapping Select All again clears selection
  selected = toggleAllWebsitesSelection(sites, selected);
  assert.deepEqual(selected, []);
});

test('getAdminPlanVisualTheme assigns yellow to Pro, blue to Starter, and neutral normal white to Free', () => {
  const pro = getAdminPlanVisualTheme('pro');
  assert.equal(pro.planId, 'pro');
  assert.equal(pro.badgeTone, 'amber');
  assert.equal(pro.cardClass.includes('admin-plan-card--pro'), true);
  assert.equal(pro.heroBannerClass.includes('admin-plan-hero--pro'), true);

  const starter = getAdminPlanVisualTheme('Starter');
  assert.equal(starter.planId, 'starter');
  assert.equal(starter.badgeTone, 'blue');
  assert.equal(starter.cardClass.includes('admin-plan-card--starter'), true);
  assert.equal(starter.heroBannerClass.includes('admin-plan-hero--starter'), true);

  const free = getAdminPlanVisualTheme('free');
  assert.equal(free.planId, 'free');
  assert.equal(free.badgeTone, 'slate');
  assert.equal(free.cardClass.includes('bg-white'), true);

  const fallback = getAdminPlanVisualTheme(null);
  assert.equal(fallback.planId, 'free');
  assert.equal(fallback.cardClass.includes('bg-white'), true);
});

test('computeAccountHeroStatus reflects only account suspension while countSuspendedWebsites counts suspended sites', () => {
  // Active account stays Live even when individual websites are suspended
  const activeHero = computeAccountHeroStatus({ is_suspended: false });
  assert.equal(activeHero.status, 'live');
  assert.equal(activeHero.label, 'Live');
  assert.equal(activeHero.tone, 'green');

  // Locked account shows User Suspended
  const lockedHero = computeAccountHeroStatus({ is_suspended: true });
  assert.equal(lockedHero.status, 'suspended');
  assert.equal(lockedHero.label, 'User Suspended');
  assert.equal(lockedHero.tone, 'red');

  // Counts only individually suspended websites
  assert.equal(
    countSuspendedWebsites([
      { is_suspended: false },
      { is_suspended: false },
    ]),
    0,
  );
  assert.equal(
    countSuspendedWebsites([
      { is_suspended: true },
      { is_suspended: false },
      { is_suspended: true },
    ]),
    2,
  );
});
