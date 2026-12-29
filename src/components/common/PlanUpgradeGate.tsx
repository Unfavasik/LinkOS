import React from 'react';
import { ArrowRight, Crown, Lock, Sparkles } from 'lucide-react';
import { IosIcon } from './IosIcon';
import type { PlanTier } from '../../types';
import { planDisplayName } from '../../lib/planLimits';
import { planDrawer, type PaidPlanTier } from '../../lib/planDrawerStore';

interface PlanLimitBannerProps {
  title: string;
  description: string;
  currentPlan: PlanTier;
  requiredPlan?: PlanTier;
  usageText?: string;
  compact?: boolean;
}

/** Inline quota or feature lock banner shown inside dashboard headers and editor cards. */
export const PlanLimitBanner: React.FC<PlanLimitBannerProps> = ({
  title,
  description,
  currentPlan,
  requiredPlan = currentPlan === 'free' ? 'starter' : 'pro',
  usageText,
  compact = false,
}) => {
  const targetLabel = planDisplayName(requiredPlan);
  const drawerTarget: PaidPlanTier = requiredPlan === 'starter' ? 'starter' : 'pro';

  const handleOpenDrawer = () => {
    planDrawer.open({
      title,
      description,
      currentPlan,
      requiredPlan: drawerTarget,
      source: 'plan-limit-banner',
    });
  };

  return (
    <div
      role="status"
      className={`rounded-[18px] border border-[#FF9500]/30 dark:border-[#FF9F0A]/25 bg-[#FFFBF2] dark:bg-[#231B0E]/85 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        compact ? 'p-3.5' : 'p-4 sm:p-5'
      }`}
    >
      <div className="flex items-start gap-3 min-w-0">
        <IosIcon icon={Lock} color="orange" size={compact ? 'compact' : 'row'} />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <p className="text-[14px] font-semibold text-[#17181c] dark:text-white">{title}</p>
            {usageText && (
              <span className="text-[12px] font-semibold text-[#B45309] dark:text-[#FBBF24] tabular-nums">
                · {usageText}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[13px] text-[#646b78] dark:text-[#a1a1aa] leading-[1.45]">{description}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={handleOpenDrawer}
        className="d21-btn-primary shrink-0 inline-flex items-center justify-center gap-1.5 px-4 h-9 rounded-xl text-white text-[13px] font-semibold whitespace-nowrap cursor-pointer"
      >
        Upgrade to {targetLabel}
        <ArrowRight className="w-3.5 h-3.5 text-white" aria-hidden="true" />
      </button>
    </div>
  );
};

interface PlanFeatureLockProps {
  title: string;
  description: string;
  requiredPlan: PlanTier;
  currentPlan: PlanTier;
  highlights?: string[];
  compact?: boolean;
}

/** Full-section or full-page lock panel when a plan does not include a capability. */
export const PlanFeatureLock: React.FC<PlanFeatureLockProps> = ({
  title,
  description,
  requiredPlan,
  currentPlan,
  highlights,
  compact = false,
}) => {
  const targetLabel = planDisplayName(requiredPlan);
  const currentLabel = planDisplayName(currentPlan);
  const drawerTarget: PaidPlanTier = requiredPlan === 'starter' ? 'starter' : 'pro';

  const handleOpenDrawer = () => {
    planDrawer.open({
      title,
      description,
      currentPlan,
      requiredPlan: drawerTarget,
      highlights,
      source: 'plan-feature-lock',
    });
  };

  return (
    <div
      className={`d21-settings-card rounded-[20px] bg-white dark:bg-[#141416] text-center ${
        compact ? 'p-5' : 'p-7 sm:p-10'
      }`}
    >
      <div className="flex justify-center">
        <IosIcon
          icon={requiredPlan === 'pro' ? Crown : Sparkles}
          color={requiredPlan === 'pro' ? 'orange' : 'blue'}
          size={compact ? 'row' : 'feature'}
        />
      </div>
      <p className="mt-3 text-[12px] font-semibold text-[#007AFF] dark:text-[#4EA4FF]">
        {targetLabel} Plan Feature · You are on {currentLabel}
      </p>
      <h2
        className={`d21-display mt-1 font-bold tracking-[-0.025em] text-[#17181c] dark:text-white ${
          compact ? 'text-[17px]' : 'text-[22px] sm:text-[24px]'
        }`}
      >
        {title}
      </h2>
      <p className="mt-1.5 text-[14px] text-[#646b78] dark:text-[#a1a1aa] max-w-md mx-auto leading-[1.5]">
        {description}
      </p>

      {highlights && highlights.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[13px] text-[#3C3C43] dark:text-[#d4d4d8]">
          {highlights.map((item, idx) => (
            <span key={item} className="inline-flex items-center gap-1.5">
              {idx > 0 && <span aria-hidden="true" className="text-[#9aa1ad] dark:text-[#52525b]">·</span>}
              <span>{item}</span>
            </span>
          ))}
        </div>
      )}

      <div className="mt-5 flex justify-center">
        <button
          type="button"
          onClick={handleOpenDrawer}
          className="d21-btn-primary inline-flex items-center justify-center gap-2 px-5 h-10 rounded-xl text-white text-[14px] font-semibold whitespace-nowrap cursor-pointer"
        >
          <Lock className="w-4 h-4 text-white" aria-hidden="true" />
          Unlock with {targetLabel}
          <ArrowRight className="w-4 h-4 text-white" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
