import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronRight,
  LayoutTemplate,
  Loader2,
  Play,
  QrCode,
  ShoppingBag,
  Star,
} from 'lucide-react';
import { PublicNavbar } from '../components/common/PublicNavbar';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { SeoHead } from '../components/common/SeoHead';
import { IosIcon, type IosIconColor } from '../components/common/IosIcon';
import { InteractiveStorefrontPhone } from '../components/landing/InteractiveStorefrontPhone';
import { useTemplateOverrides, sortTemplatesByAdminOrder, isProTemplate, templatePromoBadge } from '../lib/templateService';
import { ProCornerRibbon, PromoTagBadge } from '../components/templates/TemplateBadges';
import { getTemplateById } from '../data/templates';
import { TopicCapabilitiesGrid } from '../components/landing/TopicCapabilitiesGrid';
import {
  ScrollProgressBar,
  ScrollReveal,
  ScrollToTopButton,
} from '../components/landing/ScrollMotion';
import { ScrollCountUp } from '../components/ui/scroll-count-up';
import { Footer } from '../components/ui/footer-section';
import {
  BorderBeam,
  Card3D,
  FlipWords,
  Marquee,
  SpotlightCard,
} from '../components/ui/inspira';
import { useActiveUser } from '../lib/storage';
import { getAppHost, displaySlugUrl } from '../lib/siteConfig';
import { sanitizeAccountUsernameInput } from '../lib/accountUsername';
import { useAccountUsernameAvailability } from '../hooks/useAccountUsernameAvailability';

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

type TemplateFilter = 'all' | 'food' | 'services' | 'retail';

interface FeaturedTemplate {
  id: string;
  title: string;
  categoryLabel: string;
  filter: Exclude<TemplateFilter, 'all'>;
  description: string;
  img: string;
  detailTo: string;
  highlights: string;
}

const FEATURED_TEMPLATES: FeaturedTemplate[] = [
  {
    id: 'cafe-pro',
    title: 'Urban Brew Café',
    categoryLabel: 'Food & Café',
    filter: 'food',
    description: 'Photo menu with item pricing, daily specials, WhatsApp ordering, and table QR standee support.',
    img: '/images/cafe/cover.webp',
    detailTo: '/templates/detail/cafe-pro',
    highlights: 'Menu · WhatsApp Orders · Gallery',
  },
  {
    id: 'autocare-pro',
    title: 'AutoCare Service Centre',
    categoryLabel: 'Auto & Services',
    filter: 'services',
    description: 'Structured service packages, transparent pricing, Google Maps routing, and verified customer reviews.',
    img: '/images/cards/car.webp',
    detailTo: '/templates/detail/autocare-pro',
    highlights: 'Packages · Directions · Reviews',
  },
  {
    id: 'godi-royal',
    title: 'Rofik Godi Centre',
    categoryLabel: 'Retail & Showroom',
    filter: 'retail',
    description: 'High-contrast catalog showcase built for retail showrooms, custom fittings, and direct inquiries.',
    img: '/images/cards/retail.webp',
    detailTo: '/templates/detail/godi-royal',
    highlights: 'Product Grid · Custom Quotes · Hours',
  },
  {
    id: 'salon-pro',
    title: 'Royal Cuts Salon & Studio',
    categoryLabel: 'Salon & Grooming',
    filter: 'services',
    description: 'Live chair queue, real-time turn numbers, service booking with photo upload, and stylist gallery.',
    img: '/images/salon/cover.jpg',
    detailTo: '/templates/detail/salon-pro',
    highlights: 'Live Queue · Chair Booking · Services',
  },
];

interface MetricItem {
  to: number;
  decimals?: number;
  useGrouping?: boolean;
  prefix?: string;
  suffix?: string;
  duration?: number;
  label: string;
  contextPrefix?: string;
  contextCount?: number;
  contextCountSuffix?: string;
  context: string;
}

const METRICS: MetricItem[] = [
  {
    to: 10400,
    useGrouping: true,
    suffix: '+',
    duration: 2.1,
    label: 'Active local storefronts',
    contextPrefix: 'Across ',
    contextCount: 50,
    contextCountSuffix: '+',
    context: ' business categories',
  },
  {
    to: 1.2,
    decimals: 1,
    useGrouping: false,
    suffix: 'M+',
    duration: 1.85,
    label: 'Monthly customer visits',
    context: 'From links, search, and QR scans',
  },
  {
    to: 3.4,
    decimals: 1,
    useGrouping: false,
    suffix: '×',
    duration: 1.8,
    label: 'Faster WhatsApp leads',
    context: 'Compared to static PDF menus',
  },
  {
    to: 5,
    useGrouping: false,
    prefix: '< ',
    suffix: ' min',
    duration: 1.5,
    label: 'Time to publish live',
    context: 'Edit directly from phone or desktop',
  },
];

const STEPS: {
  n: string;
  icon: React.ElementType;
  color: IosIconColor;
  title: string;
  description: string;
}[] = [
  {
    n: '01',
    icon: LayoutTemplate,
    color: 'blue',
    title: 'Pick an industry template',
    description: 'Choose a layout crafted for cafés, salons, auto workshops, clinics, or retail shops.',
  },
  {
    n: '02',
    icon: ShoppingBag,
    color: 'green',
    title: 'Add your catalog & WhatsApp',
    description: 'Swap in your items, photos, pricing, store hours, and Google Maps link with zero code.',
  },
  {
    n: '03',
    icon: QrCode,
    color: 'indigo',
    title: 'Publish & share everywhere',
    description: 'Put your Linkos URL in Instagram, Google Business Profile, and on your counter QR standee.',
  },
];

const STORIES = [
  {
    outcome: '+68% WhatsApp orders in 30 days',
    quote: 'We replaced our blurry PDF menu with a Linkos café page and table QR codes. Customers now send exact item orders straight to our counter.',
    name: 'Arif Khan',
    role: 'Owner, Urban Brew Café',
    initials: 'AK',
    tone: 'bg-[#007AFF]/12 text-[#007AFF]',
  },
  {
    outcome: '2.4× more bookings from Google Maps',
    quote: 'Clients check our haircut and bridal packages on their phone before messaging. We spend half the time answering basic price questions.',
    name: 'Priya Das',
    role: 'Founder, Glow Beauty Studio',
    initials: 'PD',
    tone: 'bg-[#34C759]/12 text-[#15803D]',
  },
  {
    outcome: '140+ counter QR scans every week',
    quote: 'Setting up our detailing packages took ten minutes. Drivers scan our sticker, see full prices, and book a weekend wash in two taps.',
    name: 'Rohit Saha',
    role: 'Manager, DriveHub Auto Care',
    initials: 'RS',
    tone: 'bg-[#5856D6]/12 text-[#5856D6]',
  },
];

const QUICK_HANDLES = ['urbanbrew', 'glowstudio', 'drivehub'];

const HERO_FLIP_WORDS = [
  'entire business.',
  'local café.',
  'beauty salon.',
  'auto workshop.',
  'retail showroom.',
];

const LIVE_SHOPS_MARQUEE = [
  { name: 'Urban Brew Café', category: 'Café & Bakery', handle: 'urbanbrew' },
  { name: 'Glow Beauty Studio', category: 'Salon & Wellness', handle: 'glowstudio' },
  { name: 'DriveHub Auto Care', category: 'Detailing & Service', handle: 'drivehub' },
  { name: 'Kala Craft House', category: 'Boutique & Gifts', handle: 'kalacraft' },
  { name: 'Rofik Godi Centre', category: 'Retail Showroom', handle: 'rofikgodi' },
  { name: 'CarePlus Dental', category: 'Local Clinic', handle: 'careplus' },
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const activeUser = useActiveUser();
  const [handleInput, setHandleInput] = useState('');
  const [templateFilter, setTemplateFilter] = useState<TemplateFilter>('all');
  const handleAvailability = useAccountUsernameAvailability(handleInput, { enabled: !activeUser });
  const cleanHandle = handleAvailability.normalizedUsername;

  const handleClaimSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (handleInput.trim() && handleAvailability.status !== 'available') return;
    if (cleanHandle) {
      navigate(`/signup?username=${encodeURIComponent(cleanHandle)}`);
      return;
    }
    navigate('/signup');
  };

  const { data: templateOverrides } = useTemplateOverrides();

  const visibleTemplates = useMemo(() => {
    const merged = sortTemplatesByAdminOrder(
      FEATURED_TEMPLATES
        .filter((t) => templateOverrides?.[t.id]?.is_active !== false)
        .map((t) => {
          const o = templateOverrides?.[t.id];
          const base = getTemplateById(t.id);
          const mergedTags = Array.isArray(o?.tags) ? o.tags : base?.tags ?? [];
          const pro = isProTemplate({ is_pro: o?.is_pro ?? base?.is_pro, tags: mergedTags });
          const promo = templatePromoBadge({ tags: mergedTags });
          return {
            ...t,
            title: o?.name || t.title,
            description: o?.description || t.description,
            img: o?.cover_url || t.img,
            popularity: o?.popularity ?? 100,
            isPro: pro,
            promoBadge: promo,
          };
        }),
      templateOverrides,
    );
    if (templateFilter === 'all') return merged;
    return merged.filter((t) => t.filter === templateFilter);
  }, [templateFilter, templateOverrides]);

  const featuredLead = visibleTemplates[0];
  const featuredRest = visibleTemplates.slice(1);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F7F7FA] text-[#1C1C1E] font-sans pb-20 md:pb-0">
        <SeoHead
          title="Linkos — One Fast Business Page for Menus, WhatsApp Orders & QR"
          description="Build a mobile-first business page in under 5 minutes. Share menus, services, WhatsApp orders, maps, and counter QR codes from one clean link."
        />

        <PublicNavbar />
        <ScrollProgressBar />

        <main className="overflow-x-clip">
          {/* ── 1. HERO SECTION ── */}
          <section className="bg-white border-b border-[#E5E5EA] overflow-x-clip">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-12 lg:pt-14 lg:pb-16">
              <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                {/* Left Proposition + Interactive Handle Claimer */}
                <div className="lg:col-span-7">
                  <motion.p
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.42, ease: SMOOTH_EASE }}
                    className="text-[13px] font-medium text-[#6B7280] flex flex-wrap items-center gap-x-2 gap-y-1"
                  >
                    <span className="text-[#111827] font-semibold tabular-nums">
                      <ScrollCountUp to={10400} from={0} useGrouping suffix="+" duration={2.0} delay={0.15} /> local businesses
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Live in under 5 minutes</span>
                    <span aria-hidden="true">·</span>
                    <span>No coding needed</span>
                  </motion.p>

                  <motion.h1
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.48, delay: 0.06, ease: SMOOTH_EASE }}
                    className="mt-4 text-[36px] sm:text-[46px] lg:text-[54px] font-bold leading-[1.08] tracking-[-0.03em] text-[#111827] text-balance max-w-xl"
                  >
                    One fast link for your{' '}
                    <FlipWords words={HERO_FLIP_WORDS} duration={2800} className="text-[#007AFF]" />
                  </motion.h1>

                  <motion.p
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.48, delay: 0.12, ease: SMOOTH_EASE }}
                    className="mt-4 text-[16px] sm:text-[17px] text-[#3C3C43] leading-[1.55] max-w-xl text-pretty"
                  >
                    Turn your café, salon, workshop, or retail store into a mobile-first storefront with live menus, direct WhatsApp orders, Google Maps directions, and printable QR standees.
                  </motion.p>

                  {/* Interactive Handle Claim Bar with Inspira BorderBeam (guests only) */}
                  {!activeUser && (
                    <motion.form
                      onSubmit={handleClaimSubmit}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.48, delay: 0.18, ease: SMOOTH_EASE }}
                      className="mt-7 max-w-xl"
                    >
                      <div className="relative flex flex-col sm:flex-row gap-2.5 p-1.5 rounded-2xl border border-[#d8dde6] dark:border-white/[0.12] bg-white dark:bg-[#141416] shadow-[0_0_0_1px_rgba(16,21,36,0.04),0_2px_6px_rgba(17,27,51,0.05)] dark:shadow-none focus-within:border-[#2b8cf2] focus-within:ring-2 focus-within:ring-[#2b8cf2]/20 transition-colors">
                        <BorderBeam duration={8} />
                        <label htmlFor="hero-handle" className="relative z-10 flex-1 min-w-0 overflow-hidden flex items-center pl-3 pr-2 min-h-[46px] cursor-text">
                          <span className="text-[13px] font-mono font-medium text-[#6B7280] dark:text-[#8E8E93] select-none shrink-0 max-w-[60%] truncate">
                            {getAppHost()}/
                          </span>
                          <input
                            id="hero-handle"
                            type="text"
                            value={handleInput}
                            onChange={(e) => setHandleInput(sanitizeAccountUsernameInput(e.target.value))}
                            placeholder="yourbusiness"
                            autoComplete="off"
                            spellCheck={false}
                            maxLength={30}
                            className="flex-1 min-w-0 bg-transparent py-2 text-[15px] leading-normal font-medium text-[#111827] dark:text-white placeholder:text-[#9CA3AF] dark:placeholder:text-[#71717A] focus:outline-none"
                          />
                        </label>
                        <motion.button
                          type="submit"
                          disabled={Boolean(handleInput.trim()) && handleAvailability.status !== 'available'}
                          whileHover={{ y: -1 }}
                          whileTap={{ scale: 0.98 }}
                          transition={{ duration: 0.16, ease: SMOOTH_EASE }}
                          className="inspira-shimmer-btn relative z-10 inline-flex items-center justify-center gap-2 px-6 h-[46px] rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[14px] font-semibold transition-colors whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Claim Free Link
                          <ArrowRight className="w-4 h-4 text-white" />
                        </motion.button>
                      </div>

                      {/* Live availability readout or quick try suggestions */}
                      <div className="mt-2.5 min-h-[22px] flex flex-wrap items-center justify-between gap-2 text-[13px]">
                        <AnimatePresence mode="wait">
                          {handleAvailability.status === 'checking' ? (
                            <motion.span
                              key="checking"
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: 0.18 }}
                              className="inline-flex items-center gap-1.5 text-[#6B7280]"
                            >
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#007AFF]" />
                              Checking {displaySlugUrl(cleanHandle)}...
                            </motion.span>
                          ) : handleAvailability.status === 'available' ? (
                            <motion.span
                              key="available"
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: 0.18 }}
                              className="inline-flex items-center gap-1.5 text-[#248A3D] font-medium"
                            >
                              <Check className="w-4 h-4" />
                              {displaySlugUrl(cleanHandle)} is available to claim
                            </motion.span>
                          ) : handleAvailability.status === 'taken' ? (
                            <motion.span
                              key="taken"
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: 0.18 }}
                              className="inline-flex items-center gap-1.5 text-[#FF3B30] font-medium"
                            >
                              <AlertCircle className="w-4 h-4" />
                              {displaySlugUrl(cleanHandle)} is already taken — try another name
                            </motion.span>
                          ) : handleAvailability.status === 'invalid' || handleAvailability.status === 'error' ? (
                            <motion.span
                              key={handleAvailability.status}
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: 0.18 }}
                              className="inline-flex items-center gap-1.5 text-[#FF3B30] font-medium"
                            >
                              <AlertCircle className="w-4 h-4" />
                              {handleAvailability.message || 'Could not check this username. Try again.'}
                            </motion.span>
                          ) : (
                            <motion.div
                              key="idle"
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: 0.18 }}
                              className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[#6B7280]"
                            >
                              <span>Try:</span>
                              {QUICK_HANDLES.map((sample, idx) => (
                                <React.Fragment key={sample}>
                                  <button
                                    type="button"
                                    onClick={() => setHandleInput(sample)}
                                    className="font-mono text-[12px] text-[#1C1C1E] hover:text-[#007AFF] underline decoration-[#D1D1D6] underline-offset-2 transition-colors"
                                  >
                                    {sample}
                                  </button>
                                  {idx < QUICK_HANDLES.length - 1 && <span aria-hidden="true">·</span>}
                                </React.Fragment>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.form>
                  )}

                  {/* Clean Secondary Navigation Actions */}
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.24, ease: SMOOTH_EASE }}
                    className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-[14px]"
                  >
                    <Link
                      to="/templates"
                      className="inline-flex items-center gap-1.5 font-semibold text-[#111827] hover:text-[#007AFF] transition-colors"
                    >
                      Explore 50+ templates
                      <ChevronRight className="w-4 h-4 text-[#007AFF]" />
                    </Link>
                    <a
                      href="#how-it-works"
                      className="inline-flex items-center gap-1.5 font-medium text-[#3C3C43] hover:text-[#111827] transition-colors"
                    >
                      <Play className="w-3.5 h-3.5 fill-current text-[#007AFF]" />
                      See how it works
                    </a>
                    <Link
                      to="/pricing"
                      className="font-medium text-[#6B7280] hover:text-[#111827] transition-colors"
                    >
                      Free forever plan
                    </Link>
                  </motion.div>
                </div>

                {/* Right Interactive Multi-Industry Live Storefront Preview with 3D ContainerScroll */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.56, delay: 0.14, ease: SMOOTH_EASE }}
                  className="lg:col-span-5 flex justify-center lg:justify-end"
                >
                  <div className="w-full flex justify-center lg:justify-end">
                    <InteractiveStorefrontPhone />
                  </div>
                </motion.div>
              </div>
            </div>

            {/* ── 2. EDITORIAL METRICS PROOF STRIP ── */}
            <div className="border-t border-[#E5E5EA] bg-[#FAFAFC]">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-[#E5E5EA]">
                {METRICS.map((m, idx) => (
                  <ScrollReveal
                    key={m.label}
                    delay={idx * 0.06}
                    distance={16}
                    amount={0.25}
                    margin="0px 0px -20px 0px"
                    className={idx === 0 ? 'lg:pr-6' : idx === METRICS.length - 1 ? 'lg:pl-6' : 'lg:px-6'}
                  >
                    <p className="text-[26px] sm:text-[30px] font-bold tracking-[-0.025em] text-[#111827] leading-none tabular-nums">
                      <ScrollCountUp
                        from={0}
                        to={m.to}
                        decimals={m.decimals ?? 0}
                        useGrouping={m.useGrouping ?? true}
                        prefix={m.prefix}
                        suffix={m.suffix}
                        duration={m.duration ?? 1.9}
                        delay={0.22 + idx * 0.1}
                        amount={0.45}
                      />
                    </p>
                    <p className="mt-2 text-[14px] font-semibold text-[#1C1C1E]">{m.label}</p>
                    <p className="mt-0.5 text-[13px] text-[#6B7280]">
                      {m.contextPrefix}
                      {typeof m.contextCount === 'number' && (
                        <ScrollCountUp
                          from={0}
                          to={m.contextCount}
                          useGrouping={false}
                          suffix={m.contextCountSuffix}
                          duration={1.7}
                          delay={0.28 + idx * 0.1}
                          amount={0.45}
                          className="font-medium text-[#3C3C43]"
                        />
                      )}
                      {m.context}
                    </p>
                  </ScrollReveal>
                ))}
              </div>
            </div>

            {/* ── LIVE LOCAL STOREFRONTS MARQUEE STRIP ── */}
            <div className="border-t border-[#E5E5EA] bg-white py-3.5">
              <div className="max-w-6xl mx-auto px-4 sm:px-6">
                <Marquee duration={38} gap="2.5rem">
                  {LIVE_SHOPS_MARQUEE.map((shop) => (
                    <div
                      key={shop.handle}
                      className="inline-flex items-center gap-2.5 text-[13px] whitespace-nowrap shrink-0"
                    >
                      <span className="font-semibold text-[#111827]">{shop.name}</span>
                      <span aria-hidden="true" className="text-[#C7C7CC]">·</span>
                      <span className="text-[#6B7280]">{shop.category}</span>
                      <span aria-hidden="true" className="text-[#C7C7CC]">/</span>
                      <span className="font-mono text-[12px] text-[#007AFF]">{displaySlugUrl(shop.handle)}</span>
                    </div>
                  ))}
                </Marquee>
              </div>
            </div>
          </section>

          {/* ── 3. FEATURED TEMPLATES SHOWCASE ── */}
          <section className="overflow-x-clip">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-20">
              <ScrollReveal distance={20}>
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
                  <div className="max-w-xl">
                    <p className="text-[12.5px] font-semibold tracking-tight text-[#007AFF]">
                      Industry Templates · Ready in Minutes
                    </p>
                    <h2 className="mt-1.5 text-[28px] sm:text-[36px] font-bold tracking-[-0.028em] leading-[1.12] text-[#111827] text-balance">
                      Start with a layout built for your industry
                    </h2>
                    <p className="mt-2.5 text-[15px] text-[#6B7280] leading-[1.55]">
                      Every template comes pre-structured with menus, pricing blocks, WhatsApp CTAs, and Google Maps embeds.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div
                      role="tablist"
                      aria-label="Filter featured templates by category"
                      className="ios-glass-segmented inline-flex items-center gap-1 max-w-full overflow-x-auto no-scrollbar"
                    >
                      {(
                        [
                          { value: 'all', label: 'All' },
                          { value: 'food', label: 'Food & Café' },
                          { value: 'services', label: 'Services' },
                          { value: 'retail', label: 'Retail' },
                        ] as const
                      ).map((tab) => {
                        const isActive = templateFilter === tab.value;
                        return (
                          <button
                            key={tab.value}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => setTemplateFilter(tab.value)}
                            className={`px-3.5 py-1.5 text-[13px] rounded-[10px] whitespace-nowrap shrink-0 transition-[background-color,color,box-shadow] duration-150 cursor-pointer ${
                              isActive
                                ? 'ios-glass-thumb text-[#111827] dark:text-white font-semibold'
                                : 'text-[#6B7280] dark:text-[#8E8E93] hover:text-[#111827] dark:hover:text-white font-medium'
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>

                    <Link
                      to="/templates"
                      className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#007AFF] hover:text-[#0066D6] whitespace-nowrap transition-colors"
                    >
                      All templates
                      <ChevronRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </ScrollReveal>

              <AnimatePresence mode="wait">
                <motion.div
                  key={templateFilter}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: SMOOTH_EASE }}
                  className="mt-8 grid lg:grid-cols-12 gap-5 items-stretch"
                >
                {featuredLead && (
                  <ScrollReveal
                    direction="left"
                    distance={60}
                    className={featuredRest.length > 0 ? 'lg:col-span-7 flex' : 'lg:col-span-12 flex'}
                  >
                    <Card3D maxTilt={3.5} className="w-full flex">
                      <Link
                        to={featuredLead.detailTo}
                        className={`relative group w-full rounded-2xl border border-[#E5E5EA] bg-white overflow-hidden hover:border-[#C7C7CC] hover:shadow-[0_14px_30px_-14px_rgba(17,24,39,0.14)] transition-[border-color,box-shadow] flex flex-col ${
                          featuredRest.length > 0 ? '' : 'lg:grid lg:grid-cols-12'
                        }`}
                      >
                        {featuredLead.isPro && <ProCornerRibbon />}
                        <div
                          className={`relative bg-[#F2F2F7] overflow-hidden ${
                            featuredRest.length > 0 ? 'aspect-[16/10]' : 'lg:col-span-7 min-h-[260px]'
                          }`}
                        >
                          <img
                            src={featuredLead.img}
                            alt={`${featuredLead.title} template preview`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          {featuredLead.promoBadge && (
                            <div className="absolute top-3 left-3 z-10 pointer-events-none">
                              <PromoTagBadge badge={featuredLead.promoBadge} />
                            </div>
                          )}
                        </div>
                        <div
                          className={`p-6 flex flex-col justify-between flex-1 ${
                            featuredRest.length > 0 ? '' : 'lg:col-span-5'
                          }`}
                        >
                          <div>
                            <p className="text-[13px] font-medium text-[#6B7280]">
                              {featuredLead.categoryLabel} · {featuredLead.highlights}
                            </p>
                            <h3 className="mt-1.5 text-[22px] font-bold tracking-[-0.02em] text-[#111827] group-hover:text-[#007AFF] transition-colors">
                              {featuredLead.title}
                            </h3>
                            <p className="mt-2 text-[14px] text-[#3C3C43] leading-[1.5]">
                              {featuredLead.description}
                            </p>
                          </div>
                          <span className="mt-5 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#007AFF]">
                            Preview template
                            <ArrowRight className="w-4 h-4" />
                          </span>
                        </div>
                      </Link>
                    </Card3D>
                  </ScrollReveal>
                )}

                {featuredRest.length > 0 && (
                  <div className="lg:col-span-5 flex flex-col gap-5">
                    {featuredRest.map((tpl, idx) => (
                      <ScrollReveal
                        key={tpl.id}
                        direction="right"
                        delay={(idx + 1) * 0.07}
                        distance={56}
                        className="flex-1 flex"
                      >
                        <motion.div
                          whileHover={{ y: -3 }}
                          transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                          className="w-full flex"
                        >
                          <Link
                            to={tpl.detailTo}
                            className="relative group w-full rounded-2xl border border-[#E5E5EA] bg-white overflow-hidden hover:border-[#C7C7CC] hover:shadow-[0_12px_28px_-14px_rgba(17,24,39,0.14)] transition-[border-color,box-shadow] grid grid-cols-[120px_minmax(0,1fr)] sm:grid-cols-[150px_minmax(0,1fr)]"
                          >
                            {tpl.isPro && <ProCornerRibbon size="sm" />}
                            <div className="relative bg-[#F2F2F7] overflow-hidden">
                              <img
                                src={tpl.img}
                                alt={`${tpl.title} template preview`}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              {tpl.promoBadge && (
                                <div className="absolute top-2 left-2 z-10 pointer-events-none">
                                  <PromoTagBadge badge={tpl.promoBadge} size="sm" />
                                </div>
                              )}
                            </div>
                            <div className="p-4 flex flex-col justify-between min-w-0">
                              <div>
                                <p className="text-[12px] font-medium text-[#6B7280] truncate">
                                  {tpl.categoryLabel} · {tpl.highlights}
                                </p>
                                <h3 className="mt-1 text-[16px] font-semibold tracking-[-0.01em] text-[#111827] group-hover:text-[#007AFF] transition-colors truncate">
                                  {tpl.title}
                                </h3>
                                <p className="mt-1 text-[13px] text-[#6B7280] leading-[1.45] line-clamp-2">
                                  {tpl.description}
                                </p>
                              </div>
                              <span className="mt-2.5 inline-flex items-center gap-1 text-[13px] font-semibold text-[#007AFF]">
                                Preview <ChevronRight className="w-3.5 h-3.5" />
                              </span>
                            </div>
                          </Link>
                        </motion.div>
                      </ScrollReveal>
                    ))}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
            </div>
          </section>

          {/* ── 4. ALL 33 CAPABILITIES ORGANIZED BY TOPIC (AUTO-PLAY LOOP, ZERO DEV CONTROLS) ── */}
          <TopicCapabilitiesGrid />

          {/* ── 5. HOW IT WORKS IN 3 STEPS ── */}
          <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-16 scroll-mt-16">
            <ScrollReveal distance={20}>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="max-w-xl">
                  <h2 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] leading-[1.14] text-[#111827] text-balance">
                    Go live in three straightforward steps
                  </h2>
                  <p className="mt-2 text-[15px] text-[#6B7280] leading-[1.5]">
                    No designer or developer required. Launch from your phone in the time it takes to brew coffee.
                  </p>
                </div>
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#007AFF] hover:text-[#0066D6] whitespace-nowrap transition-colors"
                >
                  Start building free
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </ScrollReveal>

            <div className="mt-7 grid md:grid-cols-3 gap-5">
              {STEPS.map((step, idx) => (
                <ScrollReveal
                  key={step.n}
                  direction={idx === 0 ? 'left' : idx === 2 ? 'right' : undefined}
                  delay={idx * 0.08}
                  distance={48}
                  className="h-full"
                >
                  <SpotlightCard className="h-full rounded-2xl border border-[#E5E5EA] bg-white hover:border-[#C7C7CC] transition-colors">
                    <motion.div
                      whileHover={{ y: -2 }}
                      transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                      className="h-full p-6"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <IosIcon icon={step.icon} color={step.color} size="row" />
                        <span className="font-mono text-[12px] font-semibold text-[#8E8E93] tabular-nums">
                          {step.n}
                        </span>
                      </div>
                      <h3 className="mt-4 text-[18px] font-semibold tracking-[-0.015em] text-[#111827]">
                        {step.title}
                      </h3>
                      <p className="mt-2 text-[14px] text-[#3C3C43] leading-[1.55] text-pretty">
                        {step.description}
                      </p>
                    </motion.div>
                  </SpotlightCard>
                </ScrollReveal>
              ))}
            </div>
          </section>

          {/* ── 6. REAL MERCHANT STORIES ── */}
          <section className="bg-white border-y border-[#E5E5EA]">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-16">
              <ScrollReveal distance={20}>
                <div className="max-w-xl">
                  <h2 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] leading-[1.14] text-[#111827] text-balance">
                    Trusted by neighborhood shops and growing teams
                  </h2>
                  <p className="mt-2 text-[15px] text-[#6B7280] leading-[1.5]">
                    Measurable results from business owners using Linkos for daily orders, bookings, and walk-in scans.
                  </p>
                </div>
              </ScrollReveal>

              <div className="mt-8 grid md:grid-cols-3 gap-5">
                {STORIES.map((story, idx) => (
                  <ScrollReveal
                    key={story.name}
                    direction={idx === 0 ? 'left' : idx === 2 ? 'right' : undefined}
                    delay={idx * 0.08}
                    distance={48}
                    className="h-full"
                  >
                    <SpotlightCard className="h-full rounded-2xl border border-[#E5E5EA] bg-[#FAFAFC] hover:border-[#C7C7CC] hover:bg-white transition-colors">
                      <motion.figure
                        whileHover={{ y: -2 }}
                        transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                        className="h-full p-6 flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E5E5EA]">
                            <p className="text-[13px] font-semibold text-[#111827] tabular-nums">
                              {story.outcome}
                            </p>
                            <div className="flex items-center gap-0.5 shrink-0" aria-label="5 out of 5 stars">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star key={s} className="w-3.5 h-3.5 fill-[#FF9500] text-[#FF9500]" />
                              ))}
                            </div>
                          </div>
                          <blockquote className="mt-4 text-[14px] text-[#3C3C43] leading-[1.55]">
                            “{story.quote}”
                          </blockquote>
                        </div>

                        <figcaption className="mt-6 flex items-center gap-3">
                          <span
                            aria-hidden="true"
                            className={`w-10 h-10 rounded-full flex items-center justify-center text-[13px] font-bold shrink-0 border border-[#E5E5EA] ${story.tone}`}
                          >
                            {story.initials}
                          </span>
                          <div className="min-w-0">
                            <p className="text-[14px] font-semibold text-[#111827] truncate">{story.name}</p>
                            <p className="text-[12px] text-[#6B7280] truncate">{story.role}</p>
                          </div>
                        </figcaption>
                      </motion.figure>
                    </SpotlightCard>
                  </ScrollReveal>
                ))}
              </div>
            </div>
          </section>

          {/* ── 7. FOCUSED CONVERSION BANNER ── */}
          <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-16">
            <ScrollReveal distance={44} amount={0.14} margin="0px 0px -10px 0px">
              <div className="relative rounded-3xl border border-[#E5E5EA] bg-white p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8 overflow-hidden">
                <BorderBeam duration={10} />
                <ScrollReveal direction="left" distance={48} amount={0.14} margin="0px 0px 0px 0px" className="relative z-10 max-w-xl">
                  <h2 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] leading-[1.12] text-[#111827] text-balance">
                    Put your business online before your next customer walks in.
                  </h2>
                  <p className="mt-3 text-[15px] text-[#3C3C43] leading-[1.5]">
                    Start on the Free forever plan with no credit card required. Upgrade anytime for custom domains and unlimited catalogs.
                  </p>
                </ScrollReveal>
                <ScrollReveal
                  direction="right"
                  distance={48}
                  delay={0.08}
                  amount={0.14}
                  margin="0px 0px 0px 0px"
                  className="relative z-10 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0"
                >
                  <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }} transition={{ duration: 0.16, ease: SMOOTH_EASE }}>
                    <Link
                      to="/signup"
                      className="inspira-shimmer-btn w-full inline-flex items-center justify-center gap-2 px-6 h-12 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[15px] font-semibold transition-colors whitespace-nowrap"
                    >
                      Create Your Free Page
                      <ArrowRight className="w-4 h-4 text-white" />
                    </Link>
                  </motion.div>
                  <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }} transition={{ duration: 0.16, ease: SMOOTH_EASE }}>
                    <Link
                      to="/pricing"
                      className="w-full inline-flex items-center justify-center px-5 h-12 rounded-xl border border-[#E5E5EA] bg-[#F7F7FA] hover:bg-[#E5E5EA]/70 text-[#1C1C1E] text-[15px] font-medium transition-colors whitespace-nowrap"
                    >
                      Compare Plans
                    </Link>
                  </motion.div>
                </ScrollReveal>
              </div>
            </ScrollReveal>
          </section>
        </main>

        <Footer />

        <ScrollToTopButton />
        <MobileTabBar active="Home" />
      </div>
    </MotionConfig>
  );
};
