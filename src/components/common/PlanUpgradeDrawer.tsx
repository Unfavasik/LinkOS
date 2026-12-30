import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  Crown,
  IndianRupee,
  Lock,
  Rocket,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { IosIcon } from './IosIcon';
import { useActiveUser } from '../../lib/storage';
import { DEFAULT_PLAN_CATALOG } from '../../lib/plans';
import { normalizePlanTier, planDisplayName, usePlanCatalog } from '../../lib/planLimits';
import { authDrawer } from '../../lib/authDrawerStore';
import {
  computeDrawerPlanPrice,
  isPlanSufficient,
  planDrawer,
  type PaidPlanTier,
} from '../../lib/planDrawerStore';
import { iosToast } from '../../lib/iosToastStore';

const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const limitLabel = (limit: number | null, unit: string) =>
  limit === null ? `Unlimited ${unit}s` : `Up to ${limit} ${unit}${limit === 1 ? '' : 's'}`;

function useIsDesktopDrawer(): boolean {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 640px)').matches : true,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 640px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}

/**
 * Global Apple iOS frosted Plan Upgrade Drawer.
 * Opens in-place whenever a Free/Starter user taps a locked feature or hits a plan limit
 * inside the dashboard, editor, or template wizard—keeping their workflow intact.
 */
export const PlanUpgradeDrawer: React.FC = () => {
  const navigate = useNavigate();
  const state = useSyncExternalStore(planDrawer.subscribe, planDrawer.getSnapshot, planDrawer.getSnapshot);
  const { data: catalog = DEFAULT_PLAN_CATALOG } = usePlanCatalog();
  const isDesktop = useIsDesktopDrawer();
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);

  const { isOpen, payload, selectedPlan, billingCycle } = state;

  useEffect(() => {
    if (!isOpen) {
      setCheckoutNotice(null);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') planDrawer.close();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  const paidPlans = useMemo(() => {
    const starter = catalog.find((p) => p.id === 'starter') || DEFAULT_PLAN_CATALOG[1];
    const pro = catalog.find((p) => p.id === 'pro') || DEFAULT_PLAN_CATALOG[2];
    return { starter, pro };
  }, [catalog]);

  const activeUser = useActiveUser();

  const currentPlan = useMemo(() => {
    if (payload?.currentPlan) return normalizePlanTier(payload.currentPlan);
    return normalizePlanTier(activeUser?.plan);
  }, [payload?.currentPlan, activeUser?.plan]);

  const activeEntry = paidPlans[selectedPlan];
  const pricing = computeDrawerPlanPrice(activeEntry, billingCycle);
  const maxYearlyDiscount = Math.max(
    paidPlans.starter.discount_percent || 0,
    paidPlans.pro.discount_percent || 0,
  );

  const requiredPlan = payload?.requiredPlan;
  const meetsRequirement = isPlanSufficient(selectedPlan, requiredPlan);
  const isAlreadySelected = currentPlan === selectedPlan;
  const isProSelected = selectedPlan === 'pro';

  const drawerTitle =
    payload?.title ||
    (payload?.templateName
      ? `Unlock ${payload.templateName}`
      : requiredPlan === 'starter'
        ? 'Upgrade to Starter or Pro'
        : 'Upgrade to Linkos Pro');

  const drawerDescription =
    payload?.description ||
    (payload?.templateName
      ? `${payload.templateName} is a Premium template. Upgrade your plan to unlock it and publish right away.`
      : 'Unlock advanced tools, higher limits, and custom branding without leaving your workspace.');

  const eyebrowLabel = requiredPlan
    ? `${planDisplayName(requiredPlan)} Plan Feature · You are on ${planDisplayName(currentPlan)}`
    : `Your current plan: ${planDisplayName(currentPlan)}`;

  const handleUpgradeAction = () => {
    if (!activeUser) {
      planDrawer.close();
      authDrawer.open({ redirectTo: '/pricing' });
      return;
    }
    if (isAlreadySelected) {
      iosToast.info('Current Plan', `You are already on the ${activeEntry.name} plan.`);
      return;
    }
    const msg = `Secure checkout for ${activeEntry.name} (${billingCycle === 'yearly' ? 'Yearly' : 'Monthly'}) is not configured yet. Your plan was not changed.`;
    setCheckoutNotice(msg);
    iosToast.info('Checkout Pending Setup', msg);
  };

  const handleViewFullPricing = () => {
    const templateQuery = payload?.templateId ? `?template=${encodeURIComponent(payload.templateId)}` : '';
    planDrawer.close();
    navigate(`/pricing${templateQuery}`);
  };

  const drawerNode = (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[160] flex items-end sm:items-stretch sm:justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="plan-drawer-title"
          data-testid="plan-upgrade-drawer"
        >
          {/* Backdrop scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: SMOOTH_EASE }}
            onClick={() => planDrawer.close()}
            aria-hidden="true"
            className="absolute inset-0 bg-[#0B1B36]/42 backdrop-blur-[4px]"
          />

          {/* Drawer sheet — slides up on mobile, slides in from right on desktop */}
          <motion.div
            initial={isDesktop ? { x: '100%' } : { y: '100%' }}
            animate={isDesktop ? { x: 0 } : { y: 0 }}
            exit={isDesktop ? { x: '100%' } : { y: '100%' }}
            transition={{ type: 'spring', stiffness: 390, damping: 36, mass: 0.8 }}
            className="ios-modal-solid relative z-10 flex flex-col w-full sm:w-[464px] max-h-[92dvh] sm:max-h-full sm:h-full bg-[#F7F7FA]/96 dark:bg-[#141416]/96 backdrop-blur-2xl rounded-t-[28px] sm:rounded-none sm:rounded-l-[28px] border-t sm:border-t-0 sm:border-l border-[#E5E5EA] dark:border-[#2C2C2E] shadow-[0_24px_64px_rgba(11,27,54,0.28)] overflow-hidden"
          >
            {/* Mobile grabber bar */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
              <span className="w-10 h-1 rounded-full bg-[#C7C7CC] dark:bg-[#48484A]" />
            </div>

            {/* Header */}
            <div className="shrink-0 px-5 pt-3.5 sm:pt-5 pb-4 bg-white dark:bg-[#1C1C1E] border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <IosIcon
                    icon={requiredPlan === 'starter' ? Sparkles : Crown}
                    color={requiredPlan === 'starter' ? 'blue' : 'orange'}
                    size="feature"
                  />
                  <div className="min-w-0">
                    <p className="text-[12px] font-semibold text-[#007AFF] leading-snug">
                      {eyebrowLabel}
                    </p>
                    <h2
                      id="plan-drawer-title"
                      className="mt-0.5 text-[19px] sm:text-[21px] font-semibold tracking-[-0.02em] leading-[1.2] text-[#111827] dark:text-white"
                    >
                      {drawerTitle}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => planDrawer.close()}
                  aria-label="Close plan drawer"
                  className="w-9 h-9 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] flex items-center justify-center text-[#3C3C43] dark:text-[#E5E5EA] transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <p className="mt-2.5 text-[13.5px] leading-[1.5] text-[#6B7280] dark:text-[#98989D]">
                {drawerDescription}
              </p>

              {/* Highlights strip */}
              {payload?.highlights && payload.highlights.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[12px] font-medium text-[#3C3C43] dark:text-[#E5E5EA]">
                  {payload.highlights.map((item) => (
                    <span key={item} className="inline-flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-[#34C759] shrink-0" aria-hidden="true" />
                      <span>{item}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {/* Plan Selector + Billing Cycle Controls */}
              <div className="space-y-3">
                {/* Starter vs Pro Segmented Tabs */}
                <div
                  role="tablist"
                  aria-label="Select upgrade plan"
                  className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#E9E9EE] dark:bg-[#2C2C2E] border border-[#DFDFE5] dark:border-[#3A3A3C]"
                >
                  {(['starter', 'pro'] as PaidPlanTier[]).map((tier) => {
                    const entry = paidPlans[tier];
                    const priceInfo = computeDrawerPlanPrice(entry, billingCycle);
                    const active = selectedPlan === tier;
                    const isCurrent = currentPlan === tier;
                    const lockedByFeature = !isPlanSufficient(tier, requiredPlan);

                    return (
                      <button
                        key={tier}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          planDrawer.selectPlan(tier);
                          setCheckoutNotice(null);
                        }}
                        className={`relative flex flex-col items-start rounded-xl px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-white dark:bg-[#1C1C1E] text-[#111827] dark:text-white shadow-[0_2px_8px_rgba(15,23,42,0.08)]'
                            : 'text-[#4B5563] dark:text-[#98989D] hover:text-[#111827] dark:hover:text-white'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full gap-1.5">
                          <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold tracking-[-0.01em] whitespace-nowrap">
                            {tier === 'pro' ? (
                              <Crown className="w-3.5 h-3.5 text-[#FF9500]" aria-hidden="true" />
                            ) : (
                              <Rocket className="w-3.5 h-3.5 text-[#007AFF]" aria-hidden="true" />
                            )}
                            {entry.name}
                          </span>
                          {tier === 'pro' ? (
                            <span className="text-[11px] font-semibold text-[#007AFF] whitespace-nowrap">
                              Popular
                            </span>
                          ) : isCurrent ? (
                            <span className="text-[11px] font-semibold text-[#15803D] dark:text-[#34C759] whitespace-nowrap">
                              Current
                            </span>
                          ) : lockedByFeature ? (
                            <Lock className="w-3 h-3 text-[#8E8E93] shrink-0" aria-hidden="true" />
                          ) : null}
                        </div>
                        <span className="mt-0.5 text-[12px] font-semibold text-[#6B7280] dark:text-[#98989D] tabular-nums whitespace-nowrap">
                          ₹{priceInfo.displayPrice.toLocaleString('en-IN')}/mo
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Billing Cycle Toggle */}
                <div className="flex items-center justify-between gap-3 rounded-xl bg-white dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] px-3.5 py-2">
                  <span className="text-[13px] font-medium text-[#3C3C43] dark:text-[#E5E5EA]">Billing cycle</span>
                  <div
                    role="group"
                    aria-label="Billing cycle"
                    className="inline-flex items-center rounded-lg bg-[#F2F2F7] dark:bg-[#2C2C2E] p-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => planDrawer.setBillingCycle('monthly')}
                      className={`px-3 h-8 rounded-md text-[12.5px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        billingCycle === 'monthly'
                          ? 'bg-white dark:bg-[#1C1C1E] text-[#111827] dark:text-white shadow-2xs'
                          : 'text-[#6B7280] dark:text-[#98989D] hover:text-[#111827] dark:hover:text-white'
                      }`}
                    >
                      Monthly
                    </button>
                    <button
                      type="button"
                      onClick={() => planDrawer.setBillingCycle('yearly')}
                      className={`px-3 h-8 rounded-md text-[12.5px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        billingCycle === 'yearly'
                          ? 'bg-[#007AFF] text-white shadow-2xs'
                          : 'text-[#6B7280] dark:text-[#98989D] hover:text-[#111827] dark:hover:text-white'
                      }`}
                    >
                      Yearly{maxYearlyDiscount > 0 ? ` · -${maxYearlyDiscount}%` : ''}
                    </button>
                  </div>
                </div>
              </div>

              {/* Requirement Mismatch Guidance */}
              {!meetsRequirement && (
                <div
                  role="status"
                  className="rounded-xl border border-[#FF9500]/35 bg-[#FFFBF2] dark:bg-[#2A2112] px-3.5 py-2.5 flex items-center justify-between gap-2.5"
                >
                  <p className="text-[12.5px] font-medium text-[#92400E] dark:text-[#FBBF24] leading-snug">
                    This feature is included on the <strong className="font-semibold">Pro</strong> plan.
                  </p>
                  <button
                    type="button"
                    onClick={() => planDrawer.selectPlan('pro')}
                    className="shrink-0 text-[12.5px] font-semibold text-[#007AFF] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Switch to Pro
                  </button>
                </div>
              )}

              {/* Selected Plan Details Card */}
              <div
                className={`rounded-2xl border p-4 sm:p-5 bg-white dark:bg-[#1C1C1E] ${
                  isProSelected ? 'border-[#007AFF]/45 shadow-[0_8px_24px_rgba(0,122,255,0.08)]' : 'border-[#E5E5EA] dark:border-[#2C2C2E]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#111827] dark:text-white">
                      {activeEntry.name} Plan
                    </h3>
                    <p className="text-[13px] text-[#6B7280] dark:text-[#98989D] mt-0.5">{activeEntry.tagline}</p>
                  </div>
                  {pricing.discountPercent > 0 && (
                    <span className="text-[12px] font-semibold text-[#15803D] dark:text-[#34C759] tabular-nums whitespace-nowrap">
                      Save {pricing.discountPercent}%
                    </span>
                  )}
                </div>

                {/* Price */}
                <div className="mt-4 pb-3.5 border-b border-[#E5E5EA] dark:border-[#2C2C2E]">
                  <div className="flex items-baseline gap-1 text-[#0F172A] dark:text-white">
                    <IndianRupee className="w-4 h-4 self-center" strokeWidth={2.4} aria-hidden="true" />
                    <span className="text-[32px] font-semibold tracking-[-0.03em] leading-none tabular-nums">
                      {pricing.displayPrice.toLocaleString('en-IN')}
                    </span>
                    <span className="text-[13px] font-medium text-[#6B7280] dark:text-[#98989D]">
                      {pricing.periodLabel}
                    </span>
                  </div>
                  {pricing.savingsAmount > 0 ? (
                    <p className="mt-1.5 text-[12.5px] font-medium text-[#15803D] dark:text-[#34C759] tabular-nums">
                      <span className="line-through text-[#9CA3AF] mr-1.5">
                        ₹{pricing.listPrice.toLocaleString('en-IN')}
                      </span>
                      Save ₹{pricing.savingsAmount.toLocaleString('en-IN')} per year
                    </p>
                  ) : (
                    <p className="mt-1.5 text-[12px] text-[#6B7280] dark:text-[#98989D] tabular-nums">
                      {limitLabel(activeEntry.website_limit, 'website')} · {limitLabel(activeEntry.product_limit, 'product')}
                    </p>
                  )}
                </div>

                {/* Feature List */}
                <ul className="mt-3.5 space-y-2">
                  <li className="flex items-start gap-2.5 text-[13.5px] leading-[1.45] text-[#1C1C1E] dark:text-white font-medium">
                    <Check className="w-4 h-4 shrink-0 mt-0.5 text-[#34C759]" strokeWidth={2.3} aria-hidden="true" />
                    <span>
                      {limitLabel(activeEntry.website_limit, 'website')} &amp; {limitLabel(activeEntry.product_limit, 'product')}
                    </span>
                  </li>
                  {activeEntry.features.map((feat, idx) => (
                    <li
                      key={`${activeEntry.id}-drawer-feat-${idx}`}
                      className="flex items-start gap-2.5 text-[13.5px] leading-[1.45] text-[#3C3C43] dark:text-[#D1D5DB]"
                    >
                      <Check className="w-4 h-4 shrink-0 mt-0.5 text-[#34C759]" strokeWidth={2.3} aria-hidden="true" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Checkout notice (inline feedback when secure checkout is not wired) */}
              {checkoutNotice && (
                <div
                  role="status"
                  className="rounded-xl border border-[#007AFF]/25 bg-[#007AFF]/8 px-3.5 py-2.5 text-[12.5px] font-medium text-[#1C1C1E] dark:text-[#F5F5F7] leading-snug"
                >
                  {checkoutNotice}
                </div>
              )}

              {/* Trust metadata */}
              <div className="flex items-center justify-center gap-2 text-[12px] text-[#6B7280] dark:text-[#98989D] pb-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#34C759] shrink-0" aria-hidden="true" />
                <span>Instant unlock · Cancel anytime · No data lost</span>
              </div>
            </div>

            {/* Sticky Bottom CTA Footer */}
            <div className="shrink-0 bg-white dark:bg-[#1C1C1E] border-t border-[#E5E5EA] dark:border-[#2C2C2E] px-5 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-2.5">
              <button
                type="button"
                onClick={handleUpgradeAction}
                disabled={isAlreadySelected}
                className={`w-full h-12 rounded-2xl inline-flex items-center justify-center gap-2 px-4 text-[15px] font-semibold tracking-[-0.01em] text-white whitespace-nowrap transition-transform active:scale-[0.99] cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
                  isProSelected ? 'ios-pro-cta-btn' : 'ios-starter-cta-btn'
                }`}
              >
                <span>
                  {isAlreadySelected
                    ? `Current Plan (${activeEntry.name})`
                    : `Upgrade to ${activeEntry.name} · ₹${pricing.displayPrice.toLocaleString('en-IN')}${
                        billingCycle === 'yearly' ? '/yr' : '/mo'
                      }`}
                </span>
                {!isAlreadySelected && <ArrowRight className="w-4 h-4 text-white shrink-0" aria-hidden="true" />}
              </button>

              <button
                type="button"
                onClick={handleViewFullPricing}
                className="w-full h-10 rounded-xl text-[13.5px] font-semibold text-[#007AFF] hover:bg-[#007AFF]/8 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Compare all plans &amp; add-ons</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  return typeof document !== 'undefined' ? createPortal(drawerNode, document.body) : drawerNode;
};
