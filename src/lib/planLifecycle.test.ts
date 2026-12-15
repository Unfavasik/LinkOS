import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluatePlanLifecycle,
  reconcileWebsitesForPlan,
  planWebsiteSwap,
  summarizePlanWebsiteUsage,
  formatPlanStatusSummary,
  type PlanLifecycleWebsiteInput,
} from './planLifecycle';

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = Date.parse('2026-12-14T12:00:00.000Z');

test('evaluatePlanLifecycle handles active, expiring_soon, grace, and expired paid plans', () => {
  // Active Pro with 20 days left
  const active = evaluatePlanLifecycle(
    {
      plan: 'pro',
      plan_expires_at: new Date(NOW + 20 * DAY_MS).toISOString(),
    },
    NOW,
  );
  assert.equal(active.effectivePlan, 'pro');
  assert.equal(active.status, 'active');
  assert.equal(active.daysUntilExpiry, 20);
  assert.equal(active.isExpiringSoon, false);

  // Expiring soon (4 days left)
  const soon = evaluatePlanLifecycle(
    {
      plan: 'starter',
      plan_expires_at: new Date(NOW + 4 * DAY_MS).toISOString(),
    },
    NOW,
  );
  assert.equal(soon.effectivePlan, 'starter');
  assert.equal(soon.status, 'expiring_soon');
  assert.equal(soon.isExpiringSoon, true);
  assert.equal(soon.daysUntilExpiry, 4);

  // Grace period (expired 1 day ago, 3-day default grace -> 2 days remaining, still Pro)
  const grace = evaluatePlanLifecycle(
    {
      plan: 'pro',
      plan_expires_at: new Date(NOW - 1 * DAY_MS).toISOString(),
    },
    NOW,
  );
  assert.equal(grace.effectivePlan, 'pro');
  assert.equal(grace.status, 'grace');
  assert.equal(grace.isInGracePeriod, true);
  assert.equal(grace.graceDaysRemaining, 2);

  // Past grace period (expired 5 days ago -> effective plan drops to Free immediately)
  const expired = evaluatePlanLifecycle(
    {
      plan: 'pro',
      plan_expires_at: new Date(NOW - 5 * DAY_MS).toISOString(),
    },
    NOW,
  );
  assert.equal(expired.effectivePlan, 'free');
  assert.equal(expired.previousPlan, 'pro');
  assert.equal(expired.status, 'expired');
  assert.equal(expired.isExpired, true);
  assert.equal(expired.renewalTargetPlan, 'pro');
  assert.match(formatPlanStatusSummary(expired), /Pro plan expired/i);
});

test('evaluatePlanLifecycle recognizes already-downgraded Free accounts with previous paid plan', () => {
  const downgraded = evaluatePlanLifecycle(
    {
      plan: 'free',
      plan_status: 'expired',
      previous_plan: 'pro',
      plan_expires_at: new Date(NOW - 6 * DAY_MS).toISOString(),
    },
    NOW,
  );
  assert.equal(downgraded.effectivePlan, 'free');
  assert.equal(downgraded.previousPlan, 'pro');
  assert.equal(downgraded.status, 'expired');
  assert.equal(downgraded.isExpired, true);
  assert.equal(downgraded.renewalTargetPlan, 'pro');
});

test('reconcileWebsitesForPlan pauses excess sites on Pro->Free (5->1) and Pro->Starter (5->3) without deleting', () => {
  const fiveSites: PlanLifecycleWebsiteInput[] = [1, 2, 3, 4, 5].map((n) => ({
    id: `site-${n}`,
    name: `Site ${n}`,
    status: 'live',
    updated_at: new Date(NOW - (6 - n) * DAY_MS).toISOString(), // site-5 newest
  }));

  // Pro -> Free (limit 1): newest site stays live, 4 paused
  const proToFree = reconcileWebsitesForPlan(fiveSites, 1);
  assert.deepEqual(proToFree.liveIds, ['site-5']);
  assert.equal(proToFree.pausedIds.length, 4);
  assert.deepEqual(proToFree.pausedIds, ['site-4', 'site-3', 'site-2', 'site-1']);

  // Pro -> Starter (limit 3): top 3 stay live, 2 paused
  const proToStarter = reconcileWebsitesForPlan(fiveSites, 3);
  assert.deepEqual(proToStarter.liveIds, ['site-5', 'site-4', 'site-3']);
  assert.deepEqual(proToStarter.pausedIds, ['site-2', 'site-1']);
});

test('reconcileWebsitesForPlan restores paused sites when renewing Free->Starter or Free->Pro', () => {
  const downgradedSites: PlanLifecycleWebsiteInput[] = [
    { id: 'site-5', status: 'live', plan_paused: false, updated_at: new Date(NOW - 1 * DAY_MS).toISOString() },
    { id: 'site-4', status: 'draft', plan_paused: true, was_live_before_pause: true, updated_at: new Date(NOW - 2 * DAY_MS).toISOString() },
    { id: 'site-3', status: 'draft', plan_paused: true, was_live_before_pause: true, updated_at: new Date(NOW - 3 * DAY_MS).toISOString() },
    { id: 'site-2', status: 'draft', plan_paused: true, was_live_before_pause: true, updated_at: new Date(NOW - 4 * DAY_MS).toISOString() },
    { id: 'site-1', status: 'draft', plan_paused: true, was_live_before_pause: true, updated_at: new Date(NOW - 5 * DAY_MS).toISOString() },
  ];

  // Renew to Starter (limit 3): site-5 stays live + site-4 & site-3 restored, site-2 & site-1 remain paused
  const toStarter = reconcileWebsitesForPlan(downgradedSites, 3);
  assert.deepEqual(toStarter.restoredIds, ['site-4', 'site-3']);
  assert.deepEqual(toStarter.liveIds, ['site-5', 'site-4', 'site-3']);
  assert.deepEqual(toStarter.pausedIds, ['site-2', 'site-1']);

  // Renew to Pro (limit 5): all 4 paused sites restored automatically
  const toPro = reconcileWebsitesForPlan(downgradedSites, 5);
  assert.equal(toPro.restoredIds.length, 4);
  assert.equal(toPro.liveIds.length, 5);
  assert.deepEqual(toPro.pausedIds, []);
});

test('planWebsiteSwap lets downgraded users swap which site occupies the active slot safely', () => {
  const sites: PlanLifecycleWebsiteInput[] = [
    { id: 'site-1', status: 'live', plan_paused: false, updated_at: new Date(NOW - 1 * DAY_MS).toISOString() },
    { id: 'site-2', status: 'draft', plan_paused: true, was_live_before_pause: true, updated_at: new Date(NOW - 2 * DAY_MS).toISOString() },
    { id: 'site-3', status: 'draft', plan_paused: true, is_suspended: true, updated_at: new Date(NOW - 3 * DAY_MS).toISOString() },
  ];

  // Free user (limit 1) swaps site-2 into active slot -> site-1 gets paused
  const swap = planWebsiteSwap(sites, 'site-2', 1);
  assert.equal(swap.ok, true);
  assert.equal(swap.activatedId, 'site-2');
  assert.deepEqual(swap.pausedIds, ['site-1']);

  // Suspended site cannot be activated
  const blocked = planWebsiteSwap(sites, 'site-3', 1);
  assert.equal(blocked.ok, false);
  assert.match(blocked.error || '', /suspended/i);

  const summary = summarizePlanWebsiteUsage(sites, 1);
  assert.equal(summary.liveCount, 1);
  assert.equal(summary.planPausedCount, 1);
  assert.equal(summary.suspendedCount, 1);
  assert.equal(summary.atLiveLimit, true);
});
