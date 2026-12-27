import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Clock, Crown, ArrowRight, RefreshCw } from 'lucide-react';
import { IosIcon } from '../common/IosIcon';
import { planDrawer } from '../../lib/planDrawerStore';
import {
  formatPlanDate,
  type PlanLifecycleSnapshot,
} from '../../lib/planLifecycle';
import { planDisplayName, type PlanEntitlements } from '../../lib/planLimits';

interface PlanLifecycleBannerProps {
  lifecycle: PlanLifecycleSnapshot;
  entitlements: PlanEntitlements;
  liveWebsiteCount?: number;
  pausedWebsiteCount?: number;
  totalWebsiteCount?: number;
  /** Hide the "Choose Active Site" shortcut when already on My Websites. */
  hideManageSitesLink?: boolean;
  className?: string;
}

/**
 * Contextual Apple iOS banner for expiring plans, 3-day grace periods, and
 * expired/downgraded accounts with safely paused excess websites.
 */
export const PlanLifecycleBanner: React.FC<PlanLifecycleBannerProps> = ({
  lifecycle,
  entitlements,
  liveWebsiteCount = 0,
  pausedWebsiteCount = 0,
  totalWebsiteCount = 0,
  hideManageSitesLink = false,
  className = '',
}) => {
  const shouldRender =
    lifecycle.isExpired ||
    lifecycle.isInGracePeriod ||
    lifecycle.isExpiringSoon ||
    pausedWebsiteCount > 0;

  if (!shouldRender) return null;

  const targetTier = lifecycle.renewalTargetPlan;
  const targetLabel = planDisplayName(targetTier);
  const previousLabel = lifecycle.previousPlan
    ? planDisplayName(lifecycle.previousPlan)
    : targetLabel;

  const openRenewDrawer = () => {
    const title =
      pausedWebsiteCount > 0
        ? `Renew ${targetLabel} & Restore ${pausedWebsiteCount} Paused Website${pausedWebsiteCount === 1 ? '' : 's'}`
        : `Renew Your ${targetLabel} Plan`;
    const description =
      pausedWebsiteCount > 0
        ? `Nothing was deleted. Renewing ${targetLabel} automatically brings your paused websites, products, custom domains, and ${targetLabel} features back live.`
        : `Keep all your websites, custom domains, and ${targetLabel} features active without interruption.`;

    planDrawer.open({
      title,
      description,
      currentPlan: entitlements.planId,
      requiredPlan: targetTier,
      highlights: [
        pausedWebsiteCount > 0
          ? `Instantly restores ${pausedWebsiteCount} paused site${pausedWebsiteCount === 1 ? '' : 's'}`
          : 'Zero interruption to live sites',
        'All products & data preserved',
        targetTier === 'pro' ? 'Up to 5 live websites' : 'Up to 3 live websites',
      ],
      source: 'plan-lifecycle-banner',
    });
  };

  // Case 1: Expired or downgraded with paused websites
  if (lifecycle.isExpired || pausedWebsiteCount > 0) {
    const limitLabel =
      entitlements.websiteLimit !== null
        ? `${entitlements.websiteLimit} live website${entitlements.websiteLimit === 1 ? '' : 's'}`
        : 'unlimited websites';

    const title = lifecycle.isExpired
      ? `Your ${previousLabel} plan has expired`
      : `${pausedWebsiteCount} website${pausedWebsiteCount === 1 ? ' is' : 's are'} paused under your ${entitlements.planName} plan`;

    const summary =
      pausedWebsiteCount > 0
        ? `${liveWebsiteCount} of ${totalWebsiteCount} website${totalWebsiteCount === 1 ? '' : 's'} remain live (${limitLabel} on ${entitlements.planName}). ${pausedWebsiteCount} excess website${pausedWebsiteCount === 1 ? ' is' : 's are'} safely paused — nothing was deleted. Renew ${targetLabel} to restore everything instantly, or choose which site stays live.`
        : `Your account is now on the ${entitlements.planName} plan (${limitLabel}). All your previous content, products, and settings are safely preserved — renew ${targetLabel} anytime to unlock them again.`;

    return (
      <section
        data-testid="plan-lifecycle-banner"
        data-lifecycle-state="expired"
        className={`rounded-2xl border border-[#FF9500]/45 bg-[#FFFBF2] dark:bg-[#2A2112] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${className}`}
      >
        <div className="flex items-start gap-3.5 min-w-0">
          <IosIcon icon={AlertTriangle} color="orange" size="row" />
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-[#B45309] dark:text-[#FBBF24] tabular-nums">
              Plan Expired · Now on {entitlements.planName}
              {pausedWebsiteCount > 0 ? ` · ${pausedWebsiteCount} Paused` : ''}
            </p>
            <h2 className="mt-0.5 text-[16px] sm:text-[17px] font-bold tracking-[-0.01em] text-[#111827] dark:text-white">
              {title}
            </h2>
            <p className="mt-1 text-[13.5px] leading-[1.5] text-[#4B5563] dark:text-[#D1D5DB]">
              {summary}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {pausedWebsiteCount > 0 && !hideManageSitesLink && (
            <Link
              to="/dashboard/websites"
              className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl border border-[#E5E5EA] dark:border-[#3A3A3C] bg-white dark:bg-[#1C1C1E] hover:bg-[#F2F2F7] dark:hover:bg-[#2C2C2E] text-[13.5px] font-semibold text-[#1C1C1E] dark:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#007AFF]" aria-hidden="true" />
              Choose Active Site
            </Link>
          )}
          <button
            type="button"
            onClick={openRenewDrawer}
            className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-[13.5px] font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Crown className="w-4 h-4 text-white" aria-hidden="true" />
            {pausedWebsiteCount > 0 ? `Renew ${targetLabel} & Restore All` : `Renew ${targetLabel}`}
            <ArrowRight className="w-3.5 h-3.5 text-white" aria-hidden="true" />
          </button>
        </div>
      </section>
    );
  }

  // Case 2: 3-day Grace Period (still active, countdown warning)
  if (lifecycle.isInGracePeriod) {
    const days = lifecycle.graceDaysRemaining ?? 1;
    return (
      <section
        data-testid="plan-lifecycle-banner"
        data-lifecycle-state="grace"
        className={`rounded-2xl border border-[#FF9500]/40 bg-[#FFFBF2] dark:bg-[#2A2112] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${className}`}
      >
        <div className="flex items-start gap-3.5 min-w-0">
          <IosIcon icon={Clock} color="orange" size="row" />
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-[#B45309] dark:text-[#FBBF24] tabular-nums">
              Grace Period · {days} day{days === 1 ? '' : 's'} remaining
            </p>
            <h2 className="mt-0.5 text-[16px] font-bold tracking-[-0.01em] text-[#111827] dark:text-white">
              Renew {targetLabel} before {formatPlanDate(lifecycle.graceUntil)}
            </h2>
            <p className="mt-1 text-[13.5px] leading-[1.5] text-[#4B5563] dark:text-[#D1D5DB]">
              Your websites are still live during the 3-day grace window. After{' '}
              {formatPlanDate(lifecycle.graceUntil)}, your account switches to Free (1 live website) and excess sites are safely paused.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openRenewDrawer}
          className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-[13.5px] font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Renew {targetLabel}
          <ArrowRight className="w-3.5 h-3.5 text-white" aria-hidden="true" />
        </button>
      </section>
    );
  }

  // Case 3: Expiring Soon (<= 7 days left)
  const daysLeft = lifecycle.daysUntilExpiry ?? 1;
  return (
    <section
      data-testid="plan-lifecycle-banner"
      data-lifecycle-state="expiring_soon"
      className={`rounded-2xl border border-[#007AFF]/25 bg-[#F0F7FF] dark:bg-[#132238] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${className}`}
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <IosIcon icon={Clock} color="blue" size="row" />
        <div className="min-w-0">
          <p className="text-[12px] font-semibold text-[#007AFF] tabular-nums">
            Renewal Reminder · {daysLeft} day{daysLeft === 1 ? '' : 's'} left
          </p>
          <h2 className="mt-0.5 text-[16px] font-bold tracking-[-0.01em] text-[#111827] dark:text-white">
            Your {entitlements.planName} plan renews on {formatPlanDate(lifecycle.expiresAt)}
          </h2>
          <p className="mt-1 text-[13.5px] leading-[1.5] text-[#4B5563] dark:text-[#D1D5DB]">
            Renew early to keep all your websites, custom domains, and {entitlements.planName} features running without interruption.
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={openRenewDrawer}
        className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-[13.5px] font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        Renew {entitlements.planName}
        <ArrowRight className="w-3.5 h-3.5 text-white" aria-hidden="true" />
      </button>
    </section>
  );
};
