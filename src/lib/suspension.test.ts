import test from 'node:test';
import assert from 'node:assert/strict';
import {
  areAllWebsitesSelected,
  computeBusinessModerationSummary,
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
  assert.equal(partial.label, '1/2 Suspended');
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
  assert.equal(allSitesSuspended.label, 'Suspended');

  // Account-level suspension marks all websites effectively suspended
  const accountSuspended = computeBusinessModerationSummary(
    { is_published: true, is_suspended: true },
    [{ id: 'w1', status: 'live', is_suspended: false }],
  );
  assert.equal(accountSuspended.status, 'suspended');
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
