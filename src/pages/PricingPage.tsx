import { PublicNavbar } from '../components/common/PublicNavbar';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import useSWR from 'swr';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight, Zap, Sparkles, RefreshCw, ShieldCheck, Gem,
  Check, X, Crown, Leaf, Rocket, Globe, CalendarClock, Ban,
  Star, Headphones, IndianRupee, CheckCircle2,
} from 'lucide-react';
import { PhoneMockup } from './AboutPage';
import { StorageService } from '../lib/storage';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { DEFAULT_PLAN_CATALOG, fetchPublicPlans } from '../lib/plans';
import { normalizePlanTier, type PlanTier } from '../lib/planLimits';
import { IosIcon, type IosIconColor } from '../components/common/IosIcon';
import { HairlineAccent, type HairlineFigureKey } from '../components/hairline/HairlineAccent';
import { ScrollProgressBar, ScrollReveal } from '../components/landing/ScrollMotion';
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
  { photo: '/images/about/team-asik.webp', name: 'Arif Khan', business: 'Brew & Bites Café', text: 'Super easy to use. Got my café page live in 10 minutes.' },
  { photo: '/images/about/team-nadia.webp', name: 'Priya Das', business: 'Glow Beauty Salon', text: 'Linkos helped us get more customers from Google.' },
  { photo: '/images/about/team-rafid.webp', name: 'Rohit Saha', business: 'Drive Auto Services', text: 'Best platform for small businesses. Worth every rupee.' },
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
  const [yearly, setYearly] = useState(false);
  const [searchParams] = useSearchParams();
  const [purchased, setPurchased] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [isSignedIn, setIsSignedIn] = useState(() => Boolean(StorageService.getActiveUser()));
  const [currentPlan, setCurrentPlan] = useState<PlanTier | null>(() => {
    const u = StorageService.getActiveUser();
    return u ? normalizePlanTier(u.plan) : null;
  });
  const [confirmCancelPlan, setConfirmCancelPlan] = useState<{ id: string; name: string } | null>(null);
  const [updatingPlan, setUpdatingPlan] = useState(false);

  const { data: plans = DEFAULT_PLAN_CATALOG } = useSWR('public-plan-catalog', fetchPublicPlans);

  useEffect(() => {
    let alive = true;
    (async () => {
      let user = StorageService.getActiveUser();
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
        setIsSignedIn(false);
        setCurrentPlan(null);
        return;
      }
      setIsSignedIn(true);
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
  }, []);

  const comparisonRows = useMemo(() => {
    const featuresFor = (plan: typeof plans[number]) => {
      const features = new Set(plan.features);
      if (features.has('Everything in Starter')) {
        plans.find((candidate) => candidate.id === 'starter')?.features.forEach((feature) => features.add(feature));
      }
      return features;
    };
    const summarizedFeatures = new Set([
      'Everything in Starter',
      '1 website',
      '1 business page',
      'Up to 5 products/services',
      'Unlimited products & services',
      'Linkos branding',
      'Remove Linkos branding',
      'Basic templates',
      'Premium templates',
    ]);
    const features = [...new Set(plans.flatMap((plan) => [...featuresFor(plan)]))]
      .filter((feature) => !summarizedFeatures.has(feature));
    return [
      { label: 'Websites', values: plans.map((plan) => limitLabel(plan.website_limit, 'website')) },
      { label: 'Products & catalogs', values: plans.map((plan) => limitLabel(plan.product_limit, 'product')) },
      { label: 'LinkOS branding', values: plans.map((plan) => featuresFor(plan).has('Remove Linkos branding') ? 'Can be removed' : featuresFor(plan).has('Linkos branding') ? 'Shown on page' : '—') },
      { label: 'Template library', values: plans.map((plan) => featuresFor(plan).has('Premium templates') ? 'Premium templates' : featuresFor(plan).has('Basic templates') ? 'Basic templates' : '—') },
      ...features.map((feature) => ({ label: feature, values: plans.map((plan) => featuresFor(plan).has(feature)) })),
    ];
  }, [plans]);

  const handleChoosePlan = async (planId: string) => {
    if (planId === 'free' || updatingPlan) return;
    setUpdatingPlan(true);
    setStatusNotice(null);
    try {
      const next = await StorageService.updateUserPlan(planId);
      setCurrentPlan(next);
      setPurchased(next);
    } finally {
      setUpdatingPlan(false);
    }
  };

  const handleConfirmCancelPlan = async () => {
    if (!confirmCancelPlan || updatingPlan) return;
    setUpdatingPlan(true);
    try {
      const cancelledName = confirmCancelPlan.name;
      const next = await StorageService.updateUserPlan('free');
      setCurrentPlan(next);
      setPurchased(null);
      setConfirmCancelPlan(null);
      setStatusNotice(`Your ${cancelledName} plan has been cancelled. Your account is now on the Free plan.`);
    } finally {
      setUpdatingPlan(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] font-sans overflow-x-clip pb-20 md:pb-0">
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
                            : 'text-[#3C3C43] hover:text-[#111827]'
                        }`}
                      >
                        <span>Monthly</span>
                        {maxMonthlyDiscount > 0 && (
                          <span
                            className={`text-[12px] font-semibold tabular-nums transition-colors duration-200 ${
                              !yearly ? 'text-white/90' : 'text-[#15803D]'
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
                            : 'text-[#3C3C43] hover:text-[#111827]'
                        }`}
                      >
                        <span>Yearly</span>
                        {maxYearlyDiscount > 0 && (
                          <span
                            className={`text-[12px] font-semibold tabular-nums transition-colors duration-200 ${
                              yearly ? 'text-white/90' : 'text-[#007AFF]'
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
        {purchased && (
          <div className="mb-6 rounded-2xl border border-[#34C759]/30 bg-white p-4 flex flex-wrap items-center gap-3" role="status">
            <IosIcon icon={Check} color="green" size="compact" />
            <p className="flex-1 min-w-[200px] text-[14px] font-semibold text-[#1C1C1E]">
              {plans.find((plan) => plan.id === purchased)?.name || purchased} plan activated — your plan benefits are now unlocked.
            </p>
            {searchParams.get('template') && (
              <Link
                to={`/templates/preview/${searchParams.get('template')}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#34C759] hover:bg-[#2DB24D] px-4 h-9 text-[13px] font-semibold text-white transition-colors"
              >
                Use Your Template <ArrowRight className="w-4 h-4 text-white" aria-hidden="true" />
              </Link>
            )}
          </div>
        )}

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

        <section className="grid sm:grid-cols-2 md:grid-cols-3 gap-5 items-stretch" aria-label="Pricing plans">
          {plans.map((p, idx) => {
            const isPro = p.id === 'pro';
            const isCurrentPlan = Boolean(isSignedIn && currentPlan === p.id);
            const activeDiscount = yearly ? p.discount_percent : p.monthly_discount_percent;
            const displayedPrice = yearly ? p.yearly_price : Math.round(p.monthly_price * (1 - p.monthly_discount_percent / 100));
            const listPrice = yearly ? p.monthly_price * 12 : p.monthly_price;
            return (
            <ScrollReveal
              key={p.id}
              direction={idx === 0 ? 'left' : idx === plans.length - 1 ? 'right' : undefined}
              delay={idx * 0.06}
              distance={44}
              className={`h-full ${isPro ? 'md:-translate-y-1.5' : ''}`}
            >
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
                      className="ios-discount-ribbon--yearly pointer-events-auto absolute top-[23px] -right-[38px] flex h-[34px] w-[156px] rotate-45 cursor-pointer flex-col items-center justify-center text-center transition-opacity focus-visible:outline-none"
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

                <div className={`h-full flex flex-col ${isPro ? 'p-6 pt-5' : 'p-5'}`}>
                  <div className="mb-3 flex min-h-6 items-center justify-between gap-2 pr-16">
                    {isCurrentPlan ? (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.11em] text-[#15803D]">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                        <span>Active Plan</span>
                        {isPro && (
                          <>
                            <span aria-hidden="true" className="text-[#15803D]/40">·</span>
                            <span className="font-semibold tracking-[0.04em] text-[#007AFF] normal-case">Most Popular</span>
                          </>
                        )}
                      </span>
                    ) : isPro ? (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.11em] text-[#007AFF]">
                        <Sparkles className="h-3.5 w-3.5 text-[#007AFF]" aria-hidden="true" />
                        <span>Most Popular</span>
                        <span aria-hidden="true" className="text-[#007AFF]/40">·</span>
                        <span className="font-semibold tracking-[0.04em] text-[#1D4ED8]/80 normal-case">Best Value</span>
                      </span>
                    ) : (
                      <span aria-hidden="true" />
                    )}
                  </div>

                  <div className="flex items-center gap-3.5">
                    <IosIcon
                      icon={PLAN_PRESENTATION[p.id as keyof typeof PLAN_PRESENTATION]?.icon || Crown}
                      color={PLAN_PRESENTATION[p.id as keyof typeof PLAN_PRESENTATION]?.iconColor || 'blue'}
                      size="feature"
                    />
                    <div className="min-w-0 pr-8">
                      <h2 className={`${isPro ? 'text-[20px] font-bold text-[#0F172A]' : 'text-[18px] font-semibold text-[#1C1C1E]'} tracking-[-0.02em] leading-tight`}>
                        {p.name}
                      </h2>
                      <p className={`mt-0.5 text-[13px] leading-snug ${isPro ? 'text-[#475569]' : 'text-[#6B7280]'}`}>
                        {p.tagline}
                      </p>
                    </div>
                  </div>

                  <div className={`mt-5 pb-4 border-b ${isPro ? 'border-[#007AFF]/15' : 'border-[#E5E5EA]/80'}`}>
                    <p className="flex items-baseline gap-1 text-[#0F172A]">
                      <IndianRupee className={`${isPro ? 'w-5 h-5' : 'w-4 h-4'} self-center text-[#0F172A]`} strokeWidth={2.4} aria-label="Rupees" />
                      <span className={`${isPro ? 'text-[34px]' : 'text-[30px]'} font-bold tracking-[-0.03em] tabular-nums leading-none`}>
                        {displayedPrice}
                      </span>
                      <span className="ml-0.5 text-[13px] font-medium text-[#6B7280]">
                        {p.id === 'free' ? '/ forever' : yearly ? '/ year' : '/ month'}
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
                    ) : isPro ? (
                      <p className="mt-1.5 text-[12px] font-medium text-[#007AFF]/85">
                        Full suite unlocked · Priority support included
                      </p>
                    ) : (
                      <p className="mt-1.5 text-[12px] text-[#8E8E93]">
                        {p.id === 'free' ? 'No credit card required' : 'Flexible billing · Cancel anytime'}
                      </p>
                    )}
                  </div>

                  <ul className="mt-4 space-y-2.5 flex-1">
                    <li className={`flex items-start gap-2.5 text-[14px] leading-[1.4] ${isPro ? 'font-medium text-[#0F172A]' : 'text-[#3C3C43]'}`}>
                      <Check className={`w-4 h-4 shrink-0 mt-0.5 ${isPro ? 'text-[#007AFF]' : 'text-[#34C759]'}`} strokeWidth={2.4} />
                      <span>{limitLabel(p.website_limit, 'website')}</span>
                    </li>
                    {p.features.map((f) => {
                      const isAnchorFeature = f.toLowerCase().includes('everything in starter');
                      return (
                        <li
                          key={f}
                          className={`flex items-start gap-2.5 text-[14px] leading-[1.4] ${
                            isAnchorFeature
                              ? 'font-semibold text-[#0F172A]'
                              : isPro
                                ? 'text-[#1E293B]'
                                : 'text-[#3C3C43]'
                          }`}
                        >
                          <Check
                            className={`w-4 h-4 shrink-0 mt-0.5 ${isAnchorFeature ? 'text-[#007AFF]' : 'text-[#34C759]'}`}
                            strokeWidth={isAnchorFeature ? 2.6 : 2.2}
                          />
                          <span>{f}</span>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="mt-6">
                    {isCurrentPlan ? (
                      p.id === 'free' ? (
                        <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl h-11 border border-[#34C759]/35 bg-[#34C759]/10 text-[14px] font-semibold text-[#15803D]">
                          <CheckCircle2 className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                          <span>Current Plan · Active</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={updatingPlan}
                          onClick={() => setConfirmCancelPlan({ id: p.id, name: p.name })}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl h-11 border border-[#FF3B30]/35 bg-[#FF3B30]/[0.07] hover:bg-[#FF3B30]/[0.14] text-[14px] font-semibold text-[#D92D20] transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <X className="w-4 h-4 text-[#D92D20]" aria-hidden="true" />
                          <span>Cancel</span>
                        </button>
                      )
                    ) : p.id === 'free' ? (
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
                          <ArrowRight className="w-4 h-4 text-[#475569] transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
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
                      {isCurrentPlan && p.id !== 'free'
                        ? 'Active on your account · Cancel anytime'
                        : isCurrentPlan
                          ? 'Active on your account · Upgrade anytime'
                          : 'Instant upgrade · Cancel anytime'}
                    </p>
                  </div>
                </div>
              </SpotlightCard>
            </ScrollReveal>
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
                  <Link
                    to="/signup"
                    className="mt-4 inline-flex items-center justify-center rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 h-9 text-[14px] font-medium text-[#1C1C1E] transition-colors"
                  >
                    Add Now
                  </Link>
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
                    <img src={t.photo} alt="" className="w-10 h-10 rounded-full object-cover" loading="lazy" />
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
