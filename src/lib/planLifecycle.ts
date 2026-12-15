import type { PlanTier } from '../types';
import type { PlanCatalogEntry } from './plans';

export type PlanLifecycleStatus =
  | 'active'
  | 'expiring_soon'
  | 'grace'
  | 'expired';

export type PlanBillingCycle = 'monthly' | 'yearly' | 'custom';

export interface PlanLifecycleProfileInput {
  plan?: string | null;
  plan_status?: string | null;
  plan_started_at?: string | null;
  plan_expires_at?: string | null;
  plan_grace_until?: string | null;
  previous_plan?: string | null;
  plan_billing_cycle?: string | null;
}

export interface PlanLifecycleWebsiteInput {
  id: string;
  name?: string;
  status: 'draft' | 'live';
  is_suspended?: boolean;
  plan_paused?: boolean;
  plan_paused_at?: string | null;
  plan_paused_reason?: string | null;
  was_live_before_pause?: boolean;
  updated_at?: string;
  created_at?: string;
}

export interface PlanLifecycleSnapshot {
  /** Raw stored tier on the profile row. */
  storedPlan: PlanTier;
  /** Effective tier right now (honors grace period, falls back to free if expired). */
  effectivePlan: PlanTier;
  /** Previous paid tier when expired or downgraded (e.g. 'pro' or 'starter'). */
  previousPlan: PlanTier | null;
  /** Current lifecycle state. */
  status: PlanLifecycleStatus;
  /** Billing cycle metadata when present. */
  billingCycle: PlanBillingCycle | null;
  /** ISO timestamps when present. */
  startedAt: string | null;
  expiresAt: string | null;
  graceUntil: string | null;
  /** Whole days remaining until expiry (active/expiring_soon), or null if no expiry. */
  daysUntilExpiry: number | null;
  /** Whole days remaining in the grace period when status === 'grace'. */
  graceDaysRemaining: number | null;
  /** Whole days since expiry when expired. */
  daysSinceExpiry: number | null;
  /** Whether a paid plan has expired (past grace) and is now on a lower tier. */
  isExpired: boolean;
  /** Whether currently inside the post-expiry grace window. */
  isInGracePeriod: boolean;
  /** Whether the paid plan is expiring within the warning threshold. */
  isExpiringSoon: boolean;
  /** Recommended tier to renew or restore full access. */
  renewalTargetPlan: 'starter' | 'pro';
}

export interface WebsiteReconciliationResult {
  /** Websites allowed to stay live under the effective plan's quota. */
  liveIds: string[];
  /** Websites that must be auto-paused because they exceed the plan limit. */
  pausedIds: string[];
  /** Websites that were previously plan-paused and can be restored to live now. */
  restoredIds: string[];
  /** Total live websites allowed by the plan (null = unlimited). */
  liveLimit: number | null;
}

export const PLAN_GRACE_PERIOD_DAYS = 3;
export const PLAN_EXPIRY_WARNING_DAYS = 7;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function normalizeLifecycleTier(raw?: string | null): PlanTier {
  const clean = (raw || '').trim().toLowerCase();
  if (clean === 'pro' || clean === 'business' || clean === 'enterprise') return 'pro';
  if (clean === 'starter' || clean === 'plus') return 'starter';
  return 'free';
}

export function normalizeBillingCycle(raw?: string | null): PlanBillingCycle | null {
  const clean = (raw || '').trim().toLowerCase();
  if (clean === 'monthly' || clean === 'yearly' || clean === 'custom') return clean;
  return null;
}

function parseIsoMs(iso?: string | null): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Resolve effective plan, expiry status, and grace countdown purely from
 * profile subscription timestamps and the current clock.
 */
export function evaluatePlanLifecycle(
  profile: PlanLifecycleProfileInput | null | undefined,
  nowMs: number = Date.now(),
): PlanLifecycleSnapshot {
  const storedPlan = normalizeLifecycleTier(profile?.plan);
  const rawPrev = profile?.previous_plan ? normalizeLifecycleTier(profile.previous_plan) : null;
  const previousPaid = rawPrev && rawPrev !== 'free' ? rawPrev : null;
  const billingCycle = normalizeBillingCycle(profile?.plan_billing_cycle);

  const startedAt = profile?.plan_started_at ?? null;
  const expiresAt = profile?.plan_expires_at ?? null;
  const expiresMs = parseIsoMs(expiresAt);

  // If no explicit grace timestamp is stored on a timed paid plan, default to +3 days.
  const explicitGraceMs = parseIsoMs(profile?.plan_grace_until);
  const derivedGraceMs =
    explicitGraceMs !== null
      ? explicitGraceMs
      : expiresMs !== null
        ? expiresMs + PLAN_GRACE_PERIOD_DAYS * MS_PER_DAY
        : null;
  const graceUntil =
    profile?.plan_grace_until ??
    (derivedGraceMs !== null ? new Date(derivedGraceMs).toISOString() : null);

  // Case 1: Stored plan is Free (either always free or already downgraded after expiry)
  if (storedPlan === 'free') {
    const markedExpired =
      (profile?.plan_status || '').toLowerCase() === 'expired' ||
      (profile?.plan_status || '').toLowerCase() === 'downgraded';
    const hasPastExpiry = expiresMs !== null && nowMs >= (derivedGraceMs ?? expiresMs);
    const isExpired = Boolean((markedExpired || hasPastExpiry) && previousPaid);
    const daysSinceExpiry =
      isExpired && expiresMs !== null
        ? Math.max(0, Math.floor((nowMs - expiresMs) / MS_PER_DAY))
        : null;

    return {
      storedPlan: 'free',
      effectivePlan: 'free',
      previousPlan: previousPaid,
      status: isExpired ? 'expired' : 'active',
      billingCycle,
      startedAt,
      expiresAt,
      graceUntil,
      daysUntilExpiry: null,
      graceDaysRemaining: null,
      daysSinceExpiry,
      isExpired,
      isInGracePeriod: false,
      isExpiringSoon: false,
      renewalTargetPlan: previousPaid === 'pro' ? 'pro' : previousPaid === 'starter' ? 'starter' : 'starter',
    };
  }

  // Case 2: Stored plan is Paid (Starter or Pro) with NO expiry date (lifetime / manual)
  if (expiresMs === null) {
    return {
      storedPlan,
      effectivePlan: storedPlan,
      previousPlan: previousPaid,
      status: 'active',
      billingCycle,
      startedAt,
      expiresAt: null,
      graceUntil: null,
      daysUntilExpiry: null,
      graceDaysRemaining: null,
      daysSinceExpiry: null,
      isExpired: false,
      isInGracePeriod: false,
      isExpiringSoon: false,
      renewalTargetPlan: storedPlan,
    };
  }

  // Case 3: Active paid plan before expiry
  if (nowMs < expiresMs) {
    const daysUntilExpiry = Math.max(1, Math.ceil((expiresMs - nowMs) / MS_PER_DAY));
    const isExpiringSoon = daysUntilExpiry <= PLAN_EXPIRY_WARNING_DAYS;
    return {
      storedPlan,
      effectivePlan: storedPlan,
      previousPlan: previousPaid,
      status: isExpiringSoon ? 'expiring_soon' : 'active',
      billingCycle,
      startedAt,
      expiresAt,
      graceUntil,
      daysUntilExpiry,
      graceDaysRemaining: null,
      daysSinceExpiry: null,
      isExpired: false,
      isInGracePeriod: false,
      isExpiringSoon,
      renewalTargetPlan: storedPlan,
    };
  }

  // Case 4: Inside post-expiry grace window -> keep paid access active while warning user
  const effectiveGraceMs = derivedGraceMs ?? expiresMs;
  if (nowMs < effectiveGraceMs) {
    const graceDaysRemaining = Math.max(1, Math.ceil((effectiveGraceMs - nowMs) / MS_PER_DAY));
    return {
      storedPlan,
      effectivePlan: storedPlan,
      previousPlan: storedPlan,
      status: 'grace',
      billingCycle,
      startedAt,
      expiresAt,
      graceUntil,
      daysUntilExpiry: 0,
      graceDaysRemaining,
      daysSinceExpiry: Math.max(0, Math.floor((nowMs - expiresMs) / MS_PER_DAY)),
      isExpired: false,
      isInGracePeriod: true,
      isExpiringSoon: false,
      renewalTargetPlan: storedPlan,
    };
  }

  // Case 5: Past grace window -> effectively expired to Free immediately (even before DB sync runs)
  const daysSinceExpiry = Math.max(0, Math.floor((nowMs - expiresMs) / MS_PER_DAY));
  return {
    storedPlan,
    effectivePlan: 'free',
    previousPlan: storedPlan,
    status: 'expired',
    billingCycle,
    startedAt,
    expiresAt,
    graceUntil,
    daysUntilExpiry: 0,
    graceDaysRemaining: 0,
    daysSinceExpiry,
    isExpired: true,
    isInGracePeriod: false,
    isExpiringSoon: false,
    renewalTargetPlan: storedPlan,
  };
}

/** Resolve website limit for a tier using a provided catalog (with safe defaults). */
export function resolveWebsiteLimitForTier(
  tier: PlanTier,
  catalog?: PlanCatalogEntry[],
): number | null {
  const entry = catalog?.find((p) => p.id === tier);
  if (entry) return entry.website_limit ?? null;
  if (tier === 'free') return 1;
  if (tier === 'starter') return 3;
  return 5;
}

/**
 * Determine which websites remain live vs must be auto-paused vs should be
 * restored when moving to a plan with `liveLimit` websites.
 * Priority keeps the most recently updated live sites active so the user's
 * primary storefront stays online uninterrupted.
 */
export function reconcileWebsitesForPlan<T extends PlanLifecycleWebsiteInput>(
  websites: T[],
  liveLimit: number | null,
): WebsiteReconciliationResult {
  const eligible = websites.filter((w) => !w.is_suspended);
  const sortRecent = (a: T, b: T) => {
    const aMs = parseIsoMs(a.updated_at || a.created_at) ?? 0;
    const bMs = parseIsoMs(b.updated_at || b.created_at) ?? 0;
    if (bMs !== aMs) return bMs - aMs;
    return a.id.localeCompare(b.id);
  };

  const currentlyLive = eligible
    .filter((w) => w.status === 'live' && !w.plan_paused)
    .sort(sortRecent);
  const pausedRecoverable = eligible
    .filter((w) => w.plan_paused && (w.was_live_before_pause ?? true))
    .sort(sortRecent);

  // Unlimited plan: keep all live + restore all plan-paused sites
  if (liveLimit === null) {
    return {
      liveIds: [...currentlyLive.map((w) => w.id), ...pausedRecoverable.map((w) => w.id)],
      pausedIds: [],
      restoredIds: pausedRecoverable.map((w) => w.id),
      liveLimit: null,
    };
  }

  const cap = Math.max(0, liveLimit);

  // Over limit: keep top `cap` live sites, pause the rest
  if (currentlyLive.length > cap) {
    const keepLive = currentlyLive.slice(0, cap).map((w) => w.id);
    const newlyPaused = currentlyLive.slice(cap).map((w) => w.id);
    const alreadyPaused = eligible.filter((w) => w.plan_paused).map((w) => w.id);
    return {
      liveIds: keepLive,
      pausedIds: [...newlyPaused, ...alreadyPaused],
      restoredIds: [],
      liveLimit: cap,
    };
  }

  // Under or at limit: keep all currently live, restore paused sites up to remaining slots
  const freeSlots = Math.max(0, cap - currentlyLive.length);
  const toRestore = pausedRecoverable.slice(0, freeSlots).map((w) => w.id);
  const stillPaused = eligible
    .filter((w) => w.plan_paused && !toRestore.includes(w.id))
    .map((w) => w.id);

  return {
    liveIds: [...currentlyLive.map((w) => w.id), ...toRestore],
    pausedIds: stillPaused,
    restoredIds: toRestore,
    liveLimit: cap,
  };
}

/**
 * Pure simulation of swapping which website occupies an active live slot
 * (for example, a downgraded Free user picking which 1 of their 5 websites is live).
 */
export function planWebsiteSwap<T extends PlanLifecycleWebsiteInput>(
  websites: T[],
  targetWebsiteId: string,
  liveLimit: number | null,
): {
  ok: boolean;
  error?: string;
  activatedId?: string;
  pausedIds: string[];
} {
  const target = websites.find((w) => w.id === targetWebsiteId);
  if (!target) {
    return { ok: false, error: 'Website not found.', pausedIds: [] };
  }
  if (target.is_suspended) {
    return {
      ok: false,
      error: 'Suspended websites cannot be activated.',
      pausedIds: [],
    };
  }
  if (target.status === 'live' && !target.plan_paused) {
    return { ok: true, activatedId: target.id, pausedIds: [] };
  }

  if (liveLimit === null) {
    return { ok: true, activatedId: target.id, pausedIds: [] };
  }

  const cap = Math.max(0, liveLimit);
  if (cap === 0) {
    return {
      ok: false,
      error: 'Your current plan does not allow live websites.',
      pausedIds: [],
    };
  }

  const otherLive = websites
    .filter((w) => w.id !== target.id && !w.is_suspended && w.status === 'live' && !w.plan_paused)
    .sort((a, b) => {
      // Pause the oldest updated live site first when making room
      const aMs = parseIsoMs(a.updated_at || a.created_at) ?? 0;
      const bMs = parseIsoMs(b.updated_at || b.created_at) ?? 0;
      if (aMs !== bMs) return aMs - bMs;
      return a.id.localeCompare(b.id);
    });

  const overflowCount = Math.max(0, otherLive.length + 1 - cap);
  const pausedIds = otherLive.slice(0, overflowCount).map((w) => w.id);

  return {
    ok: true,
    activatedId: target.id,
    pausedIds,
  };
}

/** Count websites that are effectively paused due to plan limits (distinct from admin suspension). */
export function summarizePlanWebsiteUsage<T extends PlanLifecycleWebsiteInput>(
  websites: T[],
  liveLimit: number | null,
): {
  totalCount: number;
  liveCount: number;
  draftCount: number;
  planPausedCount: number;
  suspendedCount: number;
  excessLiveCount: number;
  atLiveLimit: boolean;
  isOverTotalLimit: boolean;
} {
  let liveCount = 0;
  let draftCount = 0;
  let planPausedCount = 0;
  let suspendedCount = 0;

  for (const site of websites) {
    if (site.is_suspended) {
      suspendedCount += 1;
    } else if (site.plan_paused) {
      planPausedCount += 1;
    } else if (site.status === 'live') {
      liveCount += 1;
    } else {
      draftCount += 1;
    }
  }

  const excessLiveCount =
    liveLimit !== null ? Math.max(0, liveCount - liveLimit) : 0;
  const atLiveLimit = liveLimit !== null && liveCount >= liveLimit;
  const isOverTotalLimit =
    liveLimit !== null && websites.length - suspendedCount > liveLimit;

  return {
    totalCount: websites.length,
    liveCount,
    draftCount,
    planPausedCount,
    suspendedCount,
    excessLiveCount,
    atLiveLimit,
    isOverTotalLimit,
  };
}

/** Format an ISO expiry date cleanly for UI display (e.g. "Dec 18, 2026"). */
export function formatPlanDate(iso?: string | null): string {
  const ms = parseIsoMs(iso);
  if (ms === null) return 'No expiry';
  return new Date(ms).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** Concise human-readable status sentence for Settings & Admin tables. */
export function formatPlanStatusSummary(snapshot: PlanLifecycleSnapshot): string {
  if (snapshot.status === 'grace') {
    const days = snapshot.graceDaysRemaining ?? 1;
    return `Grace period · ${days} day${days === 1 ? '' : 's'} left to renew`;
  }
  if (snapshot.status === 'expired') {
    const prev = snapshot.previousPlan === 'pro' ? 'Pro' : 'Starter';
    return `${prev} plan expired · Downgraded to Free`;
  }
  if (snapshot.status === 'expiring_soon') {
    const days = snapshot.daysUntilExpiry ?? 1;
    return `Expires in ${days} day${days === 1 ? '' : 's'} (${formatPlanDate(snapshot.expiresAt)})`;
  }
  if (snapshot.effectivePlan === 'free') {
    return 'Free forever · No expiry';
  }
  if (snapshot.expiresAt) {
    return `Active until ${formatPlanDate(snapshot.expiresAt)}`;
  }
  return 'Active · Unlimited duration';
}
