import { PublicNavbar } from '../components/common/PublicNavbar';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Zap, Sparkles, RefreshCw, ShieldCheck, Gem,
  Check, X, XCircle, Crown, Leaf, Rocket, Globe, CalendarClock, Ban,
  Star, Headphones, IndianRupee, CheckCircle2,
} from 'lucide-react';
import { PhoneMockup } from './AboutPage';
import { StorageService, useActiveUser } from '../lib/storage';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { DEFAULT_PLAN_CATALOG } from '../lib/plans';
import { normalizePlanTier, usePlanCatalog, type PlanTier } from '../lib/planLimits';
import { planDrawer } from '../lib/planDrawerStore';
import { authDrawer } from '../lib/authDrawerStore';
import { iosToast } from '../lib/iosToastStore';
import { IosIcon, type IosIconColor } from '../components/common/IosIcon';
import { HairlineAccent, type HairlineFigureKey } from '../components/hairline/HairlineAccent';
import { ScrollProgressBar, ScrollReveal } from '../components/landing/ScrollMotion';
import { PricingReveal, RollingPrice } from '../components/landing/PricingMotion';
import { Footer } from '../components/ui/footer-section';
import { BorderBeam, SpotlightCard } from '../components/ui/inspira';

type Cell = boolean | string;

const PLAN_PRESENTATION = {
  free: { icon: Leaf, iconColor: 'green' as const },
  starter: { icon: Rocket, iconColor: 'blue' as const },
  pro: { icon: Crown, iconColor: 'orange' as const },
};

const limitLabel = (limit: number | null, unit: string) =>
  limit === null ? 'Unlimited' : `${limit} ${unit}${limit === 1 ? '' : 's'}`;

const ADD_ONS: { icon: React.ElementType; color: IosIconColor; name: string; price: number; text: string }[] = [
  { icon: Globe, color: 'teal', name: 'Custom Domain', price: 199, text: 'Use your own domain (e.g. yourbusiness.in)' },
  { icon: CalendarClock, color: 'purple', name: 'Online Booking', price: 149, text: 'Let customers book appointments directly' },
  { icon: Ban, color: 'red', name: 'Remove Linkos Branding', price: 99, text: 'A fully white-label customer experience' },
];

const GUARANTEES: { figure: HairlineFigureKey; title: string; copy: string; caption: string }[] = [
  {
    figure: 'vault',
    title: 'Encrypted billing & data',
    copy: 'No lock-in contracts, transparent invoices, and instant downgrades whenever you need.',
    caption: 'Billing protection',
  },
  {
    figure: 'hub',
    title: 'Custom domain routing',
    copy: 'Connect your own .com or .in domain with automatic SSL provisioning and fast DNS failover.',
    caption: 'SSL & DNS edge',
  },
  {
    figure: 'cabinet',
    title: 'Instant multi-store scaling',
    copy: 'Add catalogs, team seats, or new storefront locations without migrating your links or QR standees.',
    caption: 'Workspace capacity',
  },
];

const TESTIMONIALS = [
  { initials: 'AK', tone: 'bg-[#007AFF]/12 text-[#007AFF]', name: 'Arif Khan', business: 'Brew & Bites Café', text: 'Super easy to use. Got my café page live in 10 minutes.' },
  { initials: 'PD', tone: 'bg-[#34C759]/12 text-[#15803D]', name: 'Priya Das', business: 'Glow Beauty Salon', text: 'Linkos helped us get more customers from Google.' },
  { initials: 'RS', tone: 'bg-[#5856D6]/12 text-[#5856D6]', name: 'Rohit Saha', business: 'Drive Auto Services', text: 'Best platform for small businesses. Worth every rupee.' },
];

const trustBadges = [
  { icon: Sparkles, label: 'No coding needed' },
  { icon: RefreshCw, label: 'Cancel anytime' },
  { icon: ShieldCheck, label: 'Secure & reliable' },
  { icon: Gem, label: 'Trusted by 10K+ businesses' },
];

const CellValue = ({ v }: { v: Cell }) =>
  v === true ? (
    <Check className="w-4 h-4 text-[#34C759] mx-auto" aria-label="Included" />
  ) : v === false ? (
    <X className="w-4 h-4 text-[#C7C7CC] mx-auto" aria-label="Not included" />
  ) : (
    <span className="text-[13px] text-[#3C3C43]">{v}</span>
  );

export default function PricingPage() {
  const activeUser = useActiveUser();
  const [yearly, setYearly] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const isSignedIn = Boolean(activeUser);
  const [currentPlan, setCurrentPlan] = useState<PlanTier | null>(() => {
    const u = StorageService.getActiveUser();
    return u ? normalizePlanTier(u.plan) : null;
  });
  const [confirmCancelPlan, setConfirmCancelPlan] = useState<{ id: string; name: string } | null>(null);
  const updatingPlan = false;

  const { data: plans = DEFAULT_PLAN_CATALOG } = usePlanCatalog();

  useEffect(() => {
    let alive = true;
    (async () => {
      let user = activeUser ?? StorageService.getActiveUser();
      if (!user && isSupabaseConfigured && supabase) {
        try {
          const { data } = await supabase.auth.getSession();
          if (data.session?.user) {
            user = {
              id: data.session.user.id,
              email: data.session.user.email || '',
            };
            StorageService.setActiveUser(user);
          }
        } catch {
          // ignore
        }
      }
      if (!alive) return;
      if (!user) {
        setCurrentPlan(null);
        return;
      }
      setCurrentPlan(normalizePlanTier(user.plan));
      try {
        const profile = await StorageService.getCurrentUserProfile();
        if (alive && profile) {
          setCurrentPlan(normalizePlanTier(profile.plan));
        }
      } catch {
        // keep cached active plan
      }
    })();
    return () => {
      alive = false;
    };
  }, [activeUser?.id, activeUser?.plan]);

  const comparisonRows = useMemo(() => {
    const hasKeyword = (items: string[], patterns: string[]) =>
      items.some((item) => {
        const clean = item.trim().toLowerCase();
        return patterns.some((p) => clean.includes(p));
      });
    const hasExactNormalized = (items: string[], target: string) =>
      items.some((item) => item.trim().toLowerCase() === target);

    const featuresFor = (plan: typeof plans[number]) => {
      const list = [...plan.features];
      if (hasKeyword(list, ['everything in starter'])) {
        const starter = plans.find((candidate) => candidate.id === 'starter');
        if (starter) list.push(...starter.features);
      }
      return list;
    };

    const isSummarized = (feature: string) => {
      const clean = feature.trim().toLowerCase();
      return (
        clean.includes('everything in starter') ||
        clean === '1 website' ||
        clean === '1 business page' ||
        clean.includes('products/services') ||
        clean.includes('products & services') ||
        clean === 'linkos branding' ||
        clean.includes('remove linkos branding') ||
        clean.includes('remove branding') ||
        clean.includes('basic template') ||
        clean.includes('premium template')
      );
    };

    const featureMap = new Map<string, string>();
    for (const plan of plans) {
      for (const feat of featuresFor(plan)) {
        if (isSummarized(feat)) continue;
        const key = feat.trim().toLowerCase();
        if (!featureMap.has(key)) featureMap.set(key, feat);
      }
    }

    return [
      { label: 'Websites', values: plans.map((plan) => limitLabel(plan.website_limit, 'website')) },
      { label: 'Products & catalogs', values: plans.map((plan) => limitLabel(plan.product_limit, 'product')) },
      {
        label: 'LinkOS branding',
        values: plans.map((plan) => {
          const list = featuresFor(plan);
          if (
            hasKeyword(list, ['remove linkos branding', 'remove branding']) &&
            !hasExactNormalized(plan.features, 'linkos branding')
          ) {
            return 'Can be removed';
          }
          if (hasExactNormalized(list, 'linkos branding')) return 'Shown on page';
          return '—';
        }),
      },
      {
        label: 'Template library',
        values: plans.map((plan) => {
          const list = featuresFor(plan);
          if (hasKeyword(list, ['premium template'])) return 'Premium templates';
          if (hasKeyword(list, ['basic template'])) return 'Basic templates';
          return '—';
        }),
      },
      ...Array.from(featureMap.entries()).map(([key, label]) => ({
        label,
        values: plans.map((plan) =>
          featuresFor(plan).some((f) => f.trim().toLowerCase() === key),
        ),
      })),
    ];
  }, [plans]);

  const handleChoosePlan = async (planId: string) => {
    if (planId === 'free' || updatingPlan) return;
    if (!isSignedIn) {
      authDrawer.open({ redirectTo: '/pricing' });
      return;
    }
    // A browser must never grant itself a paid plan. Paid-plan changes must
    // come from a verified payment webhook/admin RPC, not localStorage or a
    // direct profiles.update() call.
    const msg = 'Secure checkout is not configured yet. Your plan was not changed.';
    setStatusNotice(msg);
    iosToast.info('Checkout Pending Setup', msg);
  };

  const handleConfirmCancelPlan = async () => {
    if (!confirmCancelPlan || updatingPlan) return;
    setStatusNotice(
      'Plan cancellation cannot be completed directly from this page yet. Please manage your subscription in Dashboard Settings or contact support at hello@linkos.app — your plan has not been changed.',
    );
    setConfirmCancelPlan(null);
  };

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] font-sans overflow-x-clip pb-28 md:pb-0">
      <PublicNavbar />
      <ScrollProgressBar />

      {/* ── Hero ── */}
      <div className="bg-white border-b border-[#E5E5EA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="relative pt-8 pb-10 md:pb-12">
            <ScrollReveal direction="left" distance={44} className="max-w-xl">
              <p className="text-[13px] font-medium text-[#6B7280]">
                Transparent pricing
              </p>
              <h1 className="mt-2 text-[28px] sm:text-[36px] md:text-[40px] font-bold tracking-[-0.02em] leading-[1.12] text-[#111827]">
                Choose a plan<br />that fits your business
              </h1>
              <p className="mt-3.5 text-[15px] text-[#3C3C43] leading-[1.45]">
                Everything you need to create a beautiful online presence.<br className="hidden sm:block" /> Start free, upgrade anytime.
              </p>
              <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
                {trustBadges.map((b) => (
                  <span key={b.label} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#3C3C43]">
                    <b.icon className="w-4 h-4 text-[#007AFF]" /> {b.label}
                  </span>
                ))}
              </div>
            </ScrollReveal>

            {/* phone preview (desktop) */}
            <ScrollReveal direction="right" distance={48} delay={0.08} className="hidden md:flex justify-end absolute top-4 right-4 pointer-events-none">
              <div className="mt-2 pointer-events-auto" aria-hidden="true">
                <PhoneMockup />
              </div>
            </ScrollReveal>

            {/* Billing period tabs */}
            {(() => {
              const maxYearlyDiscount = plans.reduce(
                (max, plan) => (plan.monthly_price > 0 ? Math.max(max, plan.discount_percent || 0) : max),
                0
              );
              const maxMonthlyDiscount = plans.reduce(
                (max, plan) => (plan.monthly_price > 0 ? Math.max(max, plan.monthly_discount_percent || 0) : max),
                0
              );
              return (
                <ScrollReveal distance={20} delay={0.08} className="mt-8 flex flex-col items-center">
                  <div
                    role="tablist"
                    aria-label="Billing period"
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowRight' || e.key === 'End') {
                        e.preventDefault();
                        setYearly(true);
                      } else if (e.key === 'ArrowLeft' || e.key === 'Home') {
                        e.preventDefault();
                        setYearly(false);
                      }
                    }}
                    className="ios-glass-pillar-rail w-full max-w-[348px] rounded-full p-1.5"
                  >
                    <div className="relative grid grid-cols-2 items-center">
                      {/* Smooth GPU-gliding glossy iOS blue active pill */}
                      <span
                        aria-hidden="true"
                        className="ios-glass-active-pill pointer-events-none absolute inset-y-0 left-0 w-1/2 rounded-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none will-change-transform"
                        style={{
                          transform: yearly ? 'translate3d(100%, 0, 0)' : 'translate3d(0%, 0, 0)',
                        }}
                      />

                      <button
                        type="button"
                        role="tab"
                        aria-selected={!yearly}
                        tabIndex={!yearly ? 0 : -1}
                        onClick={() => setYearly(false)}
                        className={`relative z-10 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[14px] font-semibold tracking-[-0.01em] whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] focus-visible:ring-offset-2 ${
                          !yearly
                            ? 'text-white'
                            : 'text-[#3C3C43] dark:text-[#A1A1AA] hover:text-[#111827] dark:hover:text-white'
                        }`}
                      >
                        <span>Monthly</span>
                        {maxMonthlyDiscount > 0 && (
                          <span
                            className={`text-[12px] font-semibold tabular-nums transition-colors duration-200 ${
                              !yearly ? 'text-white/90' : 'text-[#15803D] dark:text-[#4ADE80]'
                            }`}
                          >
                            · -{maxMonthlyDiscount}%
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        role="tab"
                        aria-selected={yearly}
                        tabIndex={yearly ? 0 : -1}
                        onClick={() => setYearly(true)}
                        className={`relative z-10 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[14px] font-semibold tracking-[-0.01em] whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] focus-visible:ring-offset-2 ${
                          yearly
                            ? 'text-white'
                            : 'text-[#3C3C43] dark:text-[#A1A1AA] hover:text-[#111827] dark:hover:text-white'
                        }`}
                      >
                        <span>Yearly</span>
                        {maxYearlyDiscount > 0 && (
                          <span
                            className={`text-[12px] font-semibold tabular-nums transition-colors duration-200 ${
                              yearly ? 'text-white/90' : 'text-[#007AFF] dark:text-[#5AC8FA]'
                            }`}
                          >
                            · Save {maxYearlyDiscount}%
                          </span>
                        )}
                      </button>
                    </div>
                  </div>

                  {maxYearlyDiscount > 0 && (
                    <p className="mt-2.5 text-center text-[12.5px] font-medium text-[#6B7280] tabular-nums">
                      {yearly
                        ? `Annual billing active · Saving up to ${maxYearlyDiscount}% on paid plans`
                        : `Flexible month-to-month · Switch to yearly to save up to ${maxYearlyDiscount}%`}
                    </p>
                  )}
                </ScrollReveal>
              );
            })()}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8">
        {/* ── Plan cards ── */}
        {statusNotice && (
          <div className="mb-6 rounded-2xl border border-[#E5E5EA] bg-white p-4 flex items-center gap-3" role="status">
            <IosIcon icon={Check} color="gray" size="compact" />
            <p className="flex-1 text-[14px] font-medium text-[#1C1C1E]">{statusNotice}</p>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              aria-label="Dismiss notice"
              className="p-1 text-[#8E8E93] hover:text-[#1C1C1E]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <section className="grid sm:grid-cols-2 md:grid-cols-3 gap-5 pt-3 items-stretch" aria-label="Pricing plans">
          {plans.map((p, idx) => {
            const isPro = p.id === 'pro';
            const isFree = p.id === 'free';
            const isCurrentPlan = Boolean(isSignedIn && currentPlan === p.id);
            const activeDiscount = yearly ? p.discount_percent : p.monthly_discount_percent;
            const displayedPrice = yearly ? p.yearly_price : Math.round(p.monthly_price * (1 - p.monthly_discount_percent / 100));
            const listPrice = yearly ? p.monthly_price * 12 : p.monthly_price;
            const cardContent = (
              <div className="relative h-full">
                {isPro && (
                  <div className="pointer-events-none absolute -top-3.5 left-1/2 z-30 -translate-x-1/2">
                    <span className="ios-plan-badge--popular inline-flex items-center justify-center h-7 px-3.5 rounded-full text-[11px] font-bold tracking-[0.02em] whitespace-nowrap">
                      Most Popular
                    </span>
                  </div>
                )}
                <SpotlightCard
                  spotColor={isPro ? 'rgba(0, 122, 255, 0.13)' : 'rgba(0, 122, 255, 0.08)'}
                  className={`h-full relative rounded-2xl transition-colors ${
                    isPro
                      ? 'ios-pro-featured-card'
                      : isCurrentPlan
                        ? 'border-2 border-[#34C759]/60 bg-white'
                        : 'border border-[#E5E5EA] bg-white hover:border-[#C7C7CC]'
                  }`}
                >
                  {isPro && (
                    <div
                      aria-hidden="true"
                      className="ios-pro-top-bar pointer-events-none absolute inset-x-0 top-0 z-10 h-[3px]"
                    />
                  )}
                  {isPro && <BorderBeam duration={7} />}
                  {activeDiscount > 0 ? (
                    <div
                      aria-label={`${activeDiscount}% discount`}
                      className="pointer-events-none absolute top-0 right-0 z-20 h-[120px] w-[120px] overflow-hidden rounded-tr-2xl"
                    >
                      <div className="ios-discount-ribbon absolute top-[25px] -right-[38px] flex h-[30px] w-[156px] rotate-45 items-center justify-center text-center">
                        <span className="text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-white tabular-nums leading-none">
                          {activeDiscount}% OFF
                        </span>
                      </div>
                    </div>
                  ) : !yearly && p.monthly_price > 0 && p.discount_percent > 0 ? (
                    <div className="pointer-events-none absolute top-0 right-0 z-20 h-[124px] w-[124px] overflow-hidden rounded-tr-2xl">
                      <button
                        type="button"
                        onClick={() => setYearly(true)}
                        aria-label={`Switch to yearly billing to save ${p.discount_percent}%`}
                        className="ios-discount-ribbon--yearly pointer-events-auto absolute top-[23px] -right-[38px] flex h-[34px] w-[156px] rotate-45 cursor-pointer flex-col items-center justify-center text-center transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                      >
                        <span className="text-[11px] font-extrabold uppercase tracking-[0.07em] text-white tabular-nums leading-none">
                          {p.discount_percent}% OFF
                        </span>
                        <span className="mt-0.5 text-[8px] font-bold uppercase tracking-[0.14em] text-white/95 leading-none">
                          On Yearly
                        </span>
                      </button>
                    </div>
                  ) : null}

                  <div className={`h-full flex flex-col ${isPro ? 'p-6 pt-7' : 'p-5'}`}>
                    {isCurrentPlan && (
                      <div className="mb-3.5 flex items-center pr-20">
                        <span className="ios-plan-badge--active inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[11px] font-semibold tracking-[-0.01em]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#34C759]" aria-hidden="true" />
                          <span>Active Plan</span>
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-3.5">
                    <IosIcon
                      icon={PLAN_PRESENTATION[p.id as keyof typeof PLAN_PRESENTATION]?.icon || Crown}
                      color={PLAN_PRESENTATION[p.id as keyof typeof PLAN_PRESENTATION]?.iconColor || 'blue'}
                      size="feature"
                    />
                    <div className="min-w-0 pr-8">
                      <h2 className={`${isPro ? 'text-[20px] font-bold text-[#0F172A] dark:text-white' : 'text-[18px] font-semibold text-[#1C1C1E] dark:text-white'} tracking-[-0.02em] leading-tight`}>
                        {p.name}
                      </h2>
                      <p className={`mt-0.5 text-[13px] leading-snug ${isPro ? 'text-[#475569] dark:text-[#A1A1AA]' : 'text-[#6B7280] dark:text-[#8E8E93]'}`}>
                        {p.tagline}
                      </p>
                    </div>
                  </div>

                  <div className={`mt-5 pb-4 border-b ${isPro ? 'border-[#007AFF]/15 dark:border-[#0A84FF]/25' : 'border-[#E5E5EA]/80 dark:border-white/[0.09]'}`}>
                    <p className="flex items-baseline gap-1 text-[#0F172A] dark:text-white">
                      <IndianRupee className={`${isPro ? 'w-5 h-5' : 'w-4 h-4'} self-center text-[#0F172A] dark:text-white`} strokeWidth={2.4} aria-label="Rupees" />
                      <span className={`${isPro ? 'text-[34px]' : 'text-[30px]'} font-bold tracking-[-0.03em] tabular-nums leading-none text-[#0F172A] dark:text-white`}>
                        {isFree ? displayedPrice.toLocaleString('en-IN') : <RollingPrice value={displayedPrice} />}
                      </span>
                      <span className="ml-0.5 text-[13px] font-medium text-[#6B7280] dark:text-[#8E8E93]">
                        {isFree ? '/ forever' : yearly ? '/ year' : '/ month'}
                      </span>
                    </p>

                    {!yearly && p.monthly_discount_percent > 0 && p.monthly_price > 0 ? (
                      <p className="mt-1.5 text-[12px] font-medium text-[#15803D] tabular-nums">
                        <span className="mr-1.5 text-[#9CA3AF] line-through">₹{listPrice}</span>
                        Save {p.monthly_discount_percent}% with monthly billing
                      </p>
                    ) : yearly && activeDiscount > 0 ? (
                      <p className="mt-1.5 text-[12px] font-medium text-[#15803D] tabular-nums">
                        <span className="mr-1.5 text-[#9CA3AF] line-through">₹{listPrice}</span>
                        Save {activeDiscount}% with yearly billing
                      </p>
                    ) : !isPro ? (
                      <p className="mt-1.5 text-[12px] text-[#8E8E93]">
                        {isFree ? 'No credit card required' : 'Flexible billing · Cancel anytime'}
                      </p>
                    ) : null}
                  </div>

                  <ul className="mt-4 space-y-2.5 flex-1">
                    <li className="flex items-start gap-2.5 text-[14px] leading-[1.45] text-[#3C3C43]">
                      <Check className="w-4 h-4 shrink-0 mt-0.5 text-[#34C759]" strokeWidth={2.2} />
                      <span>{limitLabel(p.website_limit, 'website')}</span>
                    </li>
                    {p.features.map((f, idx) => (
                      <li
                        key={`${p.id}-feat-${idx}`}
                        className="flex items-start gap-2.5 text-[14px] leading-[1.45] text-[#3C3C43]"
                      >
                        <Check className="w-4 h-4 shrink-0 mt-0.5 text-[#34C759]" strokeWidth={2.2} />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-6">
                    {isCurrentPlan ? (
                      isFree ? (
                        <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-full h-11 border border-[#34C759]/35 bg-[#34C759]/10 text-[14px] font-semibold text-[#15803D]">
                          <CheckCircle2 className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                          <span>Current Plan · Active</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={updatingPlan}
                          onClick={() => setConfirmCancelPlan({ id: p.id, name: p.name })}
                          className="ios-cancel-cta-btn inline-flex w-full items-center justify-center gap-2 rounded-full h-11 text-[14px] font-semibold text-white active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                        >
                          <XCircle className="w-4 h-4 text-white" aria-hidden="true" />
                          <span>Cancel</span>
                        </button>
                      )
                    ) : isFree ? (
                      isSignedIn ? (
                        <button
                          type="button"
                          disabled={updatingPlan}
                          onClick={() => {
                            const activeMeta = plans.find((item) => item.id === currentPlan);
                            setConfirmCancelPlan({
                              id: currentPlan || 'pro',
                              name: activeMeta?.name || 'Paid',
                            });
                          }}
                          className="ios-free-cta-btn group inline-flex w-full items-center justify-center gap-1.5 rounded-xl h-11 text-[14px] font-semibold transition-all cursor-pointer"
                        >
                          <span>Switch to Free</span>
                        </button>
                      ) : (
                        <Link
                          to="/signup"
                          className="ios-free-cta-btn group inline-flex w-full items-center justify-center gap-1.5 rounded-xl h-11 text-[14px] font-semibold transition-all"
                        >
                          <span>Get Started</span>
                          <ArrowRight className="w-4 h-4 text-[#475569] dark:text-[#E4E4E7] transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                        </Link>
                      )
                    ) : (
                      <button
                        type="button"
                        disabled={updatingPlan}
                        onClick={() => void handleChoosePlan(p.id)}
                        className={`group inline-flex w-full items-center justify-center gap-1.5 rounded-xl h-11 text-[14px] font-semibold transition-all cursor-pointer disabled:opacity-60 ${
                          isPro
                            ? 'ios-pro-cta-btn inspira-shimmer-btn text-white'
                            : 'ios-starter-cta-btn text-white'
                        }`}
                      >
                        <span>{`Start ${p.name}`}</span>
                        <ArrowRight className="w-4 h-4 text-white transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                      </button>
                    )}
                    <p className="mt-2.5 text-center text-[11.5px] font-medium text-[#64748B]">
                      {isCurrentPlan && !isFree
                        ? 'Active on your account · Cancel anytime'
                        : isCurrentPlan
                          ? 'Active on your account · Upgrade anytime'
                          : 'Instant upgrade · Cancel anytime'}
                    </p>
                  </div>
                </div>
              </SpotlightCard>
              </div>
            );

            if (isFree) {
              return (
                <div key={p.id} className="h-full">
                  {cardContent}
                </div>
              );
            }

            return (
              <PricingReveal
                key={p.id}
                delay={Math.max(0, idx - 1) * 0.12}
                className={`h-full ${isPro ? 'mt-2.5 sm:mt-0 md:-translate-y-1.5' : ''}`}
              >
                {cardContent}
              </PricingReveal>
            );
          })}
        </section>

        {/* mobile contact card */}
        <section className="mt-4 md:hidden rounded-2xl border border-[#E5E5EA] bg-white p-5">
          <div className="flex items-center gap-3">
            <IosIcon icon={Headphones} color="teal" size="feature" />
            <div className="flex-1">
              <h2 className="text-[15px] font-semibold text-[#1C1C1E]">Need something custom?</h2>
              <p className="mt-0.5 text-[13px] text-[#6B7280]">Contact our team for special pricing.</p>
            </div>
          </div>
          <a
            href="mailto:hello@linkos.app"
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] h-10 text-[14px] font-semibold text-white transition-colors"
          >
            Contact Us <ArrowRight className="w-4 h-4 text-white" />
          </a>
        </section>

        {/* ── Comparison table ── */}
        <section className="mt-12" aria-label="Compare all features">
          <ScrollReveal distance={40}>
            <h2 className="text-[26px] font-bold tracking-[-0.02em] text-[#111827]">Compare all features</h2>
            <p className="mt-1 text-[15px] text-[#6B7280]">See how every plan scales as your business grows.</p>
            <div className="mt-4 overflow-x-auto rounded-2xl border border-[#E5E5EA] bg-white">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="bg-[#F9F9FB] text-left border-b border-[#E5E5EA]">
                    <th scope="col" className="px-4 py-3 text-[13px] font-semibold text-[#6B7280]">Features</th>
                    {plans.map((p) => (
                      <th key={p.id} scope="col" className="px-4 py-3 text-center text-[14px] font-semibold text-[#1C1C1E]">{p.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5EA]">
                  {comparisonRows.map((row) => (
                    <tr key={row.label} className="hover:bg-[#F9F9FB]">
                      <th scope="row" className="px-4 py-3 text-left text-[14px] font-medium text-[#1C1C1E]">{row.label}</th>
                      {row.values.map((v, vi) => (
                        <td key={vi} className="px-4 py-3 text-center"><CellValue v={v} /></td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ScrollReveal>
        </section>

        {/* ── Add-ons ── */}
        <section className="mt-12" aria-label="Add-ons">
          <ScrollReveal distance={36}>
            <h2 className="text-[26px] font-bold tracking-[-0.02em] text-[#111827]">Optional add-ons</h2>
            <p className="mt-1 text-[15px] text-[#6B7280]">Enhance your page with dedicated capabilities anytime.</p>
          </ScrollReveal>
          <div className="mt-4 grid sm:grid-cols-3 gap-4">
            {ADD_ONS.map((a, idx) => (
              <ScrollReveal
                key={a.name}
                direction={idx === 0 ? 'left' : idx === 2 ? 'right' : undefined}
                delay={idx * 0.07}
                distance={42}
                className="h-full"
              >
                <div className="h-full rounded-2xl border border-[#E5E5EA] bg-white p-5 flex flex-col">
                  <div className="flex items-start gap-3">
                    <IosIcon icon={a.icon} color={a.color} size="feature" />
                    <div>
                      <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">{a.name}</h3>
                      <p className="mt-0.5 text-[15px] font-semibold inline-flex items-center gap-0.5 tabular-nums text-[#111827]">
                        <IndianRupee className="w-3.5 h-3.5" aria-label="Rupees" />{a.price}
                        <span className="text-[13px] font-normal text-[#6B7280]">/ month</span>
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-[14px] text-[#3C3C43] flex-1 leading-[1.45]">{a.text}</p>
                  {isSignedIn ? (
                    <button
                      type="button"
                      onClick={() => {
                        const featureKey =
                          a.name === 'Custom Domain'
                            ? 'external_domain'
                            : a.name === 'Online Booking'
                              ? 'booking_whatsapp'
                              : 'remove_branding';
                        planDrawer.openForFeature(featureKey, {
                          currentPlan: currentPlan || 'free',
                          source: 'pricing-addon',
                        });
                      }}
                      className="mt-4 inline-flex items-center justify-center rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 h-9 text-[14px] font-medium text-[#1C1C1E] transition-colors cursor-pointer"
                    >
                      Manage in Plan
                    </button>
                  ) : (
                    <Link
                      to="/signup"
                      className="mt-4 inline-flex items-center justify-center rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 h-9 text-[14px] font-medium text-[#1C1C1E] transition-colors"
                    >
                      Add Now
                    </Link>
                  )}
                </div>
              </ScrollReveal>
            ))}
          </div>
        </section>

        {/* ── Platform guarantees (interactive Hairline figures) ── */}
        <section className="mt-12" aria-label="Platform guarantees">
          <ScrollReveal distance={36}>
            <h2 className="text-[26px] font-bold tracking-[-0.02em] text-[#111827]">Built to grow with your storefront</h2>
            <p className="mt-1 text-[15px] text-[#6B7280]">Move your pointer across each system diagram to inspect how Linkos infrastructure works.</p>
          </ScrollReveal>
          <div className="mt-4 grid sm:grid-cols-3 gap-4">
            {GUARANTEES.map((g, idx) => (
              <ScrollReveal
                key={g.title}
                direction={idx === 0 ? 'left' : idx === 2 ? 'right' : undefined}
                delay={idx * 0.07}
                distance={42}
                className="h-full"
              >
                <div className="h-full rounded-2xl border border-[#E5E5EA] bg-white p-5 flex flex-col">
                  <HairlineAccent
                    figure={g.figure}
                    surface="muted"
                    caption={g.caption}
                    label={g.title}
                    className="rounded-xl border border-[#E5E5EA] p-3"
                  />
                  <h3 className="mt-4 text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">{g.title}</h3>
                  <p className="mt-1 text-[14px] text-[#6B7280] leading-[1.45]">{g.copy}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </section>

        {/* ── Testimonials ── */}
        <section className="mt-12" aria-label="Testimonials">
          <ScrollReveal distance={36}>
            <h2 className="text-[26px] font-bold tracking-[-0.02em] text-[#111827]">What business owners say</h2>
            <p className="mt-1 text-[15px] text-[#6B7280]">
              Real stories from local shops and teams running on Linkos.
            </p>
          </ScrollReveal>
          <div className="mt-4 grid sm:grid-cols-3 gap-4">
            {TESTIMONIALS.map((t, idx) => (
              <ScrollReveal
                key={t.name}
                direction={idx === 0 ? 'left' : idx === 2 ? 'right' : undefined}
                delay={idx * 0.07}
                distance={42}
                className="h-full"
              >
                <figure className="h-full rounded-2xl border border-[#E5E5EA] bg-white p-5">
                  <blockquote className="text-[14px] text-[#3C3C43] leading-[1.45]">“{t.text}”</blockquote>
                  <figcaption className="mt-4 flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-[13px] font-bold shrink-0 ${t.tone}`}
                    >
                      {t.initials}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] font-semibold text-[#1C1C1E] truncate">{t.name}</p>
                      <p className="text-[12px] text-[#6B7280] truncate">{t.business}</p>
                    </div>
                  </figcaption>
                  <div className="mt-2.5 flex gap-0.5" aria-label="5 out of 5 stars">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className="w-3.5 h-3.5 fill-[#FF9500] text-[#FF9500]" />
                    ))}
                  </div>
                </figure>
              </ScrollReveal>
            ))}
          </div>
        </section>

        {/* ── CTA banner ── */}
        <ScrollReveal distance={40} amount={0.14} margin="0px 0px 0px 0px">
          <section className="my-12 rounded-2xl border border-[#E5E5EA] bg-white p-7 sm:p-10">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="flex-1 text-center sm:text-left">
                <h2 className="text-[26px] font-bold tracking-[-0.02em] text-[#111827]">Ready to create your page?</h2>
                <p className="mt-1.5 text-[15px] text-[#3C3C43]">
                  Join thousands of businesses already growing with Linkos.
                </p>
                <p className="mt-2 inline-flex items-center gap-1.5 text-[13px] text-[#D97706] font-medium">
                  <Zap className="w-3.5 h-3.5" /> No credit card required
                </p>
              </div>
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-6 h-11 text-[15px] font-semibold text-white transition-colors shrink-0"
              >
                Create Your Free Page <ArrowRight className="w-4 h-4 text-white" />
              </Link>
            </div>
          </section>
        </ScrollReveal>
      </div>

      <Footer />
      <MobileTabBar active="Pricing" />

      {confirmCancelPlan &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Cancel ${confirmCancelPlan.name} plan`}
            className="fixed inset-0 z-[130] flex items-end sm:items-center justify-center p-0 sm:p-6 bg-[#0B1B36]/55 backdrop-blur-sm"
            onClick={() => !updatingPlan && setConfirmCancelPlan(null)}
          >
            <div
              className="ios-modal-solid w-full sm:max-w-sm bg-white border border-[#E5E5EA] rounded-t-3xl sm:rounded-2xl p-6 pb-8 sm:pb-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <IosIcon icon={Ban} color="red" size="feature" />
                <button
                  type="button"
                  onClick={() => setConfirmCancelPlan(null)}
                  aria-label="Close"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#8E8E93] hover:text-[#1C1C1E] hover:bg-[#F2F2F7]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <h2 className="mt-4 text-[18px] font-bold tracking-[-0.01em] text-[#111827]">
                Cancel {confirmCancelPlan.name} Plan?
              </h2>
              <p className="mt-1.5 text-[14px] leading-[1.5] text-[#6B7280]">
                Your account will move back to the Free plan. You can upgrade again anytime without losing your saved content.
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  disabled={updatingPlan}
                  onClick={() => void handleConfirmCancelPlan()}
                  className="w-full h-11 rounded-xl bg-[#FF3B30] hover:bg-[#E02E24] text-white text-[14px] font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {updatingPlan ? 'Cancelling...' : `Yes, Cancel ${confirmCancelPlan.name} Plan`}
                </button>
                <button
                  type="button"
                  disabled={updatingPlan}
                  onClick={() => setConfirmCancelPlan(null)}
                  className="w-full h-11 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 text-[#1C1C1E] text-[14px] font-semibold transition-colors cursor-pointer"
                >
                  Keep {confirmCancelPlan.name} Plan
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
