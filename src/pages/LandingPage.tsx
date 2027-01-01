import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronRight,
  Crown,
  Loader2,
} from 'lucide-react';
import { PublicNavbar } from '../components/common/PublicNavbar';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { SeoHead } from '../components/common/SeoHead';
import { LinkosSymbol } from '../components/common/LinkosSymbol';
import {
  InteractiveStorefrontPhone,
  type ShowcasePresetId,
} from '../components/landing/InteractiveStorefrontPhone';
import {
  KEYNOTE_EASE,
  KeynoteReveal,
  SpotlightSurface,
} from '../components/landing/MotionPrimitives';
import {
  useTemplateOverrides,
  sortTemplatesByAdminOrder,
  isProTemplate,
  templatePromoBadge,
} from '../lib/templateService';
import { getTemplateById } from '../data/templates';
import { TopicCapabilitiesGrid } from '../components/landing/TopicCapabilitiesGrid';
import {
  ScrollProgressBar,
  ScrollToTopButton,
} from '../components/landing/ScrollMotion';
import { Footer } from '../components/ui/footer-section';
import { Marquee } from '../components/ui/inspira';
import { useActiveUser } from '../lib/storage';
import { getAppHost, displaySlugUrl } from '../lib/siteConfig';
import { sanitizeAccountUsernameInput } from '../lib/accountUsername';
import { useAccountUsernameAvailability } from '../hooks/useAccountUsernameAvailability';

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
    description:
      'Photo menu with item pricing, daily specials, WhatsApp ordering, and table QR standee support.',
    img: '/images/cafe/cover.webp',
    detailTo: '/templates/detail/cafe-pro',
    highlights: 'Menu · WhatsApp Orders · Gallery',
  },
  {
    id: 'autocare-pro',
    title: 'AutoCare Service Centre',
    categoryLabel: 'Auto & Services',
    filter: 'services',
    description:
      'Structured service packages, transparent pricing, Google Maps routing, and verified customer reviews.',
    img: '/images/cards/car.webp',
    detailTo: '/templates/detail/autocare-pro',
    highlights: 'Packages · Directions · Reviews',
  },
  {
    id: 'godi-royal',
    title: 'Rofik Godi Centre',
    categoryLabel: 'Retail & Showroom',
    filter: 'retail',
    description:
      'High-contrast catalog showcase built for retail showrooms, custom fittings, and direct inquiries.',
    img: '/images/cards/retail.webp',
    detailTo: '/templates/detail/godi-royal',
    highlights: 'Product Grid · Quotes · Hours',
  },
  {
    id: 'salon-pro',
    title: 'Royal Cuts Salon & Studio',
    categoryLabel: 'Salon & Grooming',
    filter: 'services',
    description:
      'Live chair queue, real-time turn numbers, service booking with photo upload, and stylist gallery.',
    img: '/images/salon/cover.jpg',
    detailTo: '/templates/detail/salon-pro',
    highlights: 'Live Queue · Booking · Services',
  },
];

const METRICS = [
  {
    value: '10,400+',
    label: 'Active storefronts',
    context: '50+ local categories',
  },
  {
    value: '1.2M+',
    label: 'Monthly visits',
    context: 'Links, search & QR scans',
  },
  {
    value: '3.4×',
    label: 'Faster inquiries',
    context: 'vs static PDF menus',
  },
  {
    value: '< 5 min',
    label: 'To go live',
    context: 'Phone or desktop editor',
  },
];

const STEPS = [
  {
    n: '01',
    title: 'Pick your layout',
    description:
      'Start from a ready storefront tailored for cafés, salons, auto workshops, clinics, or retail showrooms.',
  },
  {
    n: '02',
    title: 'Add items & WhatsApp',
    description:
      'Swap in photos, prices, opening hours, and your Google Maps pin directly from your phone.',
  },
  {
    n: '03',
    title: 'Share one permanent link',
    description:
      'Put your Linkos URL on Instagram, Google Business Profile, and your counter QR standee.',
  },
];

const STORIES = [
  {
    outcome: '+68% WhatsApp orders',
    quote:
      'We replaced our blurry PDF menu with a Linkos café page and table QR standees. Customers send exact item orders straight to our counter.',
    name: 'Arif Khan',
    role: 'Owner, Urban Brew Café',
    featured: true,
  },
  {
    outcome: '2.4× more bookings',
    quote:
      'Clients check haircut and bridal packages before messaging—we spend half the time answering basic price questions.',
    name: 'Priya Das',
    role: 'Founder, Glow Beauty Studio',
    featured: false,
  },
  {
    outcome: '140+ weekly QR scans',
    quote:
      'Setup took ten minutes. Drivers scan our sticker, see transparent pricing, and book a weekend wash in two taps.',
    name: 'Rohit Saha',
    role: 'Manager, DriveHub Auto Care',
    featured: false,
  },
];

const QUICK_HANDLES: { handle: string; preset: ShowcasePresetId }[] = [
  { handle: 'urbanbrew', preset: 'cafe' },
  { handle: 'glowstudio', preset: 'salon' },
  { handle: 'drivehub', preset: 'auto' },
];

const HANDLE_TO_PRESET: Record<string, ShowcasePresetId> = {
  urbanbrew: 'cafe',
  glowstudio: 'salon',
  drivehub: 'auto',
  kalacraft: 'retail',
};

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
  const reducedMotion = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);
  const [handleInput, setHandleInput] = useState('');
  const [heroPreset, setHeroPreset] = useState<ShowcasePresetId>('cafe');
  const [templateFilter, setTemplateFilter] = useState<TemplateFilter>('all');
  const handleAvailability = useAccountUsernameAvailability(handleInput, {
    enabled: !activeUser,
  });
  const cleanHandle = handleAvailability.normalizedUsername;

  // Scroll-linked Apple keynote parallax depth on studio backdrop + Titanium iPhone
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const bgY = useTransform(heroScroll, [0, 1], ['0%', '10%']);
  const bgScale = useTransform(heroScroll, [0, 1], [1, 1.05]);
  const phoneY = useTransform(heroScroll, [0, 1], [0, -28]);

  // Magic continuity: matching sample handles sync live with the hero iPhone preview
  useEffect(() => {
    const matched = HANDLE_TO_PRESET[cleanHandle];
    if (matched) {
      setHeroPreset(matched);
    }
  }, [cleanHandle]);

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
      FEATURED_TEMPLATES.filter((t) => templateOverrides?.[t.id]?.is_active !== false).map(
        (t) => {
          const o = templateOverrides?.[t.id];
          const base = getTemplateById(t.id);
          const mergedTags = Array.isArray(o?.tags) ? o.tags : (base?.tags ?? []);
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
        },
      ),
      templateOverrides,
    );
    if (templateFilter === 'all') return merged;
    return merged.filter((t) => t.filter === templateFilter);
  }, [templateFilter, templateOverrides]);

  const featuredStory = STORIES[0];
  const secondaryStories = STORIES.slice(1);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-white dark:bg-[#000000] pb-20 md:pb-0">
        <SeoHead
          title="Linkos — One Fast Business Page for Menus, WhatsApp Orders & QR"
          description="Build a mobile-first business page in under 5 minutes. Share menus, services, WhatsApp orders, maps, and counter QR codes from one clean link."
        />

        <PublicNavbar />
        <ScrollProgressBar />

        <main className="lk-keynote overflow-x-clip">
          {/* ── 1. FULL-BLEED STUDIO KEYNOTE HERO ── */}
          <section ref={heroRef} className="lk-kn-hero lk-kn-hairline-b">
            <motion.div
              aria-hidden="true"
              style={reducedMotion ? undefined : { y: bgY, scale: bgScale }}
              className="absolute inset-0 will-change-transform"
            >
              <img
                src="/images/home/hero-light.webp"
                alt=""
                aria-hidden="true"
                className="lk-kn-hero-photo lk-kn-hero-photo--light"
              />
              <img
                src="/images/home/hero-dark.webp"
                alt=""
                aria-hidden="true"
                className="lk-kn-hero-photo lk-kn-hero-photo--dark"
              />
            </motion.div>
            <div className="lk-kn-hero-ambient" aria-hidden="true" />
            <div className="lk-kn-hero-scrim" aria-hidden="true" />

            <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
              <div className="grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
                {/* Left Monumental Typography + Spotlight Claim Bar */}
                <div className="lg:col-span-7">
                  <motion.h1
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.56, ease: KEYNOTE_EASE }}
                    className="lk-kn-h1 text-[42px] sm:text-[56px] lg:text-[68px] text-balance max-w-[14ch]"
                  >
                    One link.{' '}
                    <span className="lk-kn-muted">Your whole business.</span>
                  </motion.h1>

                  <motion.p
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.56, delay: 0.08, ease: KEYNOTE_EASE }}
                    className="lk-kn-sub mt-5 text-[17px] sm:text-[19px] leading-[1.5] max-w-[44ch] text-pretty"
                  >
                    A fast mobile storefront for live menus, direct WhatsApp orders, Google Maps, and printable counter QR standees.
                  </motion.p>

                  {/* Handle Claim Instrument (guests only) */}
                  {!activeUser && (
                    <motion.form
                      onSubmit={handleClaimSubmit}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.56, delay: 0.16, ease: KEYNOTE_EASE }}
                      className="mt-8 max-w-xl"
                    >
                      <div className="lk-kn-claim flex flex-col sm:flex-row gap-2 p-2">
                        <label
                          htmlFor="hero-handle"
                          className="flex-1 min-w-0 overflow-hidden flex items-center pl-3 pr-2 min-h-[46px] cursor-text"
                        >
                          <span className="text-[13.5px] font-mono lk-kn-muted select-none shrink-0 max-w-[56%] truncate">
                            {getAppHost()}/
                          </span>
                          <input
                            id="hero-handle"
                            type="text"
                            value={handleInput}
                            onChange={(e) =>
                              setHandleInput(sanitizeAccountUsernameInput(e.target.value))
                            }
                            placeholder="yourshop"
                            autoComplete="off"
                            spellCheck={false}
                            maxLength={30}
                            className="flex-1 min-w-0 bg-transparent py-2 text-[15.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#86868B] focus:outline-none"
                          />
                        </label>
                        <button
                          type="submit"
                          disabled={
                            Boolean(handleInput.trim()) &&
                            handleAvailability.status !== 'available'
                          }
                          className="lk-kn-pill-primary h-[46px] px-6 text-[14.5px] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <span>Claim free link</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>

                      {/* Availability Feedback + Persistent Live Demo Switchers */}
                      <div className="mt-3 space-y-2 text-[13px]">
                        <div className="min-h-[20px]" aria-live="polite">
                          <AnimatePresence mode="wait">
                            {handleAvailability.status === 'checking' ? (
                              <motion.span
                                key="checking"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.14 }}
                                className="inline-flex items-center gap-1.5 lk-kn-muted"
                              >
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0071E3]" aria-hidden="true" />
                                Checking {displaySlugUrl(cleanHandle)}...
                              </motion.span>
                            ) : handleAvailability.status === 'available' ? (
                              <motion.span
                                key="available"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.14 }}
                                className="inline-flex items-center gap-1.5 text-[#15803D] dark:text-[#30D158] font-medium"
                              >
                                <Check className="w-4 h-4" aria-hidden="true" />
                                {displaySlugUrl(cleanHandle)} is available
                              </motion.span>
                            ) : handleAvailability.status === 'taken' ? (
                              <motion.span
                                key="taken"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.14 }}
                                className="inline-flex items-center gap-1.5 text-[#B91C1C] dark:text-[#FF6961] font-medium"
                              >
                                <AlertCircle className="w-4 h-4" aria-hidden="true" />
                                {displaySlugUrl(cleanHandle)} is taken — try another name
                              </motion.span>
                            ) : handleAvailability.status === 'invalid' ||
                              handleAvailability.status === 'error' ? (
                              <motion.span
                                key={handleAvailability.status}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.14 }}
                                className="inline-flex items-center gap-1.5 text-[#B91C1C] dark:text-[#FF6961] font-medium"
                              >
                                <AlertCircle className="w-4 h-4" aria-hidden="true" />
                                {handleAvailability.message || 'Could not check username'}
                              </motion.span>
                            ) : null}
                          </AnimatePresence>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 lk-kn-muted">
                          <span>Try live:</span>
                          {QUICK_HANDLES.map((sample, idx) => (
                            <React.Fragment key={sample.handle}>
                              <button
                                type="button"
                                onClick={() => {
                                  setHandleInput(sample.handle);
                                  setHeroPreset(sample.preset);
                                }}
                                className={`font-mono text-[12px] underline underline-offset-2 transition-colors cursor-pointer ${
                                  cleanHandle === sample.handle
                                    ? 'text-[#0071E3] dark:text-[#2997FF] decoration-[#0071E3]/60 dark:decoration-[#2997FF]/60 font-medium'
                                    : 'text-[#1D1D1F] dark:text-[#E5E5EA] hover:text-[#0071E3] dark:hover:text-[#2997FF] decoration-black/20 dark:decoration-white/25'
                                }`}
                              >
                                {sample.handle}
                              </button>
                              {idx < QUICK_HANDLES.length - 1 && (
                                <span aria-hidden="true">·</span>
                              )}
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    </motion.form>
                  )}

                  {/* Clean Secondary Keynote Links */}
                  <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.56, delay: 0.24, ease: KEYNOTE_EASE }}
                    className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-[14.5px]"
                  >
                    <Link
                      to="/templates"
                      className="group inline-flex items-center gap-1 font-medium text-[#0066CC] dark:text-[#2997FF] hover:underline"
                    >
                      <span>Explore templates</span>
                      <ChevronRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/pricing"
                      className="group inline-flex items-center gap-1 font-medium lk-kn-sub hover:opacity-80 transition-opacity"
                    >
                      <span>Free forever plan</span>
                      <ChevronRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                    </Link>
                  </motion.div>
                </div>

                {/* Right Upright Titanium iPhone 16 Pro with subtle counter-depth parallax */}
                <motion.div
                  initial={{ opacity: 0, y: 28, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.68, delay: 0.14, ease: KEYNOTE_EASE }}
                  style={reducedMotion ? undefined : { y: phoneY }}
                  className="lg:col-span-5 flex justify-center lg:justify-end will-change-transform"
                >
                  <InteractiveStorefrontPhone
                    selectedPresetId={heroPreset}
                    onPresetChange={setHeroPreset}
                  />
                </motion.div>
              </div>
            </div>
          </section>

          {/* ── 2. ARCHITECTURAL PROOF RAIL ── */}
          <section className="lk-kn-band lk-kn-hairline-b">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 lg:py-12 grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-0 lg:divide-x lg:divide-black/[0.08] dark:lg:divide-white/[0.1]">
              {METRICS.map((m, idx) => (
                <KeynoteReveal
                  key={m.label}
                  delay={idx * 0.06}
                  distance={14}
                  className={
                    idx === 0
                      ? 'lg:pr-8'
                      : idx === METRICS.length - 1
                        ? 'lg:pl-8'
                        : 'lg:px-8'
                  }
                >
                  <p className="lk-kn-h2 text-[34px] sm:text-[42px] leading-none tabular-nums">
                    {m.value}
                  </p>
                  <p className="mt-2.5 text-[14px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {m.label}
                  </p>
                  <p className="mt-0.5 text-[12.5px] lk-kn-muted">{m.context}</p>
                </KeynoteReveal>
              ))}
            </div>

            <div className="lk-kn-hairline-t py-3.5 overflow-hidden">
              <Marquee duration={42} gap="3rem">
                {LIVE_SHOPS_MARQUEE.map((shop) => (
                  <div
                    key={shop.handle}
                    className="inline-flex items-center gap-2 text-[13px] whitespace-nowrap shrink-0"
                  >
                    <span className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {shop.name}
                    </span>
                    <span aria-hidden="true" className="lk-kn-muted">
                      ·
                    </span>
                    <span className="lk-kn-muted">{shop.category}</span>
                    <span className="font-mono text-[12px] text-[#0066CC] dark:text-[#2997FF]">
                      {displaySlugUrl(shop.handle)}
                    </span>
                  </div>
                ))}
              </Marquee>
            </div>
          </section>

          {/* ── 3. ASYMMETRIC EDITORIAL TEMPLATES BENTO ── */}
          <section className="lk-kn-band-alt overflow-x-clip">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 lg:py-28">
              <KeynoteReveal>
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                  <div className="max-w-2xl">
                    <h2 className="lk-kn-h2 text-[34px] sm:text-[46px] text-balance">
                      Designed for every{' '}
                      <span className="lk-kn-muted">kind of shop.</span>
                    </h2>
                    <p className="mt-3 text-[16px] lk-kn-sub max-w-lg leading-[1.5]">
                      Start with a layout built around your industry—menus, packages, bookings, and maps ready from day one.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div
                      role="tablist"
                      aria-label="Filter featured templates by category"
                      className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.04] dark:bg-white/[0.06] p-1 max-w-full overflow-x-auto no-scrollbar"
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
                            className={`relative px-3.5 py-1.5 text-[12.5px] rounded-full whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                              isActive
                                ? 'text-[#1D1D1F] dark:text-white font-medium'
                                : 'lk-kn-muted hover:text-[#1D1D1F] dark:hover:text-white font-medium'
                            }`}
                          >
                            {isActive && (
                              <motion.span
                                layoutId="tpl-filter-pill"
                                transition={
                                  reducedMotion
                                    ? { duration: 0.1 }
                                    : { duration: 0.26, ease: KEYNOTE_EASE }
                                }
                                className="absolute inset-0 rounded-full bg-white dark:bg-[#2C2C2E] shadow-[0_1px_3px_rgba(0,0,0,0.12)]"
                                aria-hidden="true"
                              />
                            )}
                            <span className="relative z-10">{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <Link
                      to="/templates"
                      className="group inline-flex items-center gap-1 text-[14px] font-medium text-[#0066CC] dark:text-[#2997FF] hover:underline whitespace-nowrap"
                    >
                      <span>All templates</span>
                      <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </KeynoteReveal>

              <AnimatePresence mode="wait">
                <motion.div
                  key={templateFilter}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.26, ease: KEYNOTE_EASE }}
                  className="mt-10 grid md:grid-cols-12 gap-5"
                >
                  {visibleTemplates.map((tpl, idx) => {
                    const isWide =
                      visibleTemplates.length >= 4
                        ? idx === 0 || idx === 3
                        : visibleTemplates.length === 1;
                    const colSpan =
                      visibleTemplates.length === 1
                        ? 'md:col-span-12'
                        : isWide
                          ? 'md:col-span-7'
                          : 'md:col-span-5';

                    return (
                      <SpotlightSurface
                        key={tpl.id}
                        variant="light"
                        className={`rounded-[24px] ${colSpan} flex`}
                      >
                        <Link
                          to={tpl.detailTo}
                          className={`lk-kn-tpl-card group w-full ${
                            isWide
                              ? 'min-h-[340px] sm:min-h-[390px] flex flex-col justify-end'
                              : 'flex flex-col'
                          }`}
                        >
                          {isWide ? (
                            <>
                              <img
                                src={tpl.img}
                                alt={`${tpl.title} template preview`}
                                referrerPolicy="no-referrer"
                                className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                              />
                              <div className="lk-kn-tpl-scrim absolute inset-0" aria-hidden="true" />

                              {(tpl.isPro || tpl.promoBadge) && (
                                <div className="absolute top-4 left-4 z-10 flex items-center gap-1.5">
                                  {tpl.isPro && (
                                    <span className="lk-kn-photo-badge inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium leading-none">
                                      <Crown className="w-3 h-3 text-[#FFD60A]" aria-hidden="true" />
                                      Pro
                                    </span>
                                  )}
                                  {tpl.promoBadge && (
                                    <span className="lk-kn-photo-badge inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium leading-none">
                                      {tpl.promoBadge}
                                    </span>
                                  )}
                                </div>
                              )}

                              <div className="relative z-10 p-6 sm:p-8 text-white">
                                <p className="text-[12.5px] font-medium text-white/80">
                                  {tpl.categoryLabel} · {tpl.highlights}
                                </p>
                                <div className="mt-1.5 flex items-end justify-between gap-4">
                                  <div className="min-w-0">
                                    <h3 className="lk-kn-h3 text-[24px] sm:text-[28px] text-white">
                                      {tpl.title}
                                    </h3>
                                    <p className="mt-1.5 text-[14px] text-white/80 leading-[1.45] max-w-md line-clamp-2">
                                      {tpl.description}
                                    </p>
                                  </div>
                                  <span className="shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white transition-transform duration-200 group-hover:translate-x-1">
                                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                                  </span>
                                </div>
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="relative h-[220px] sm:h-[236px] bg-[#E5E5EA] dark:bg-[#1C1C1F] overflow-hidden">
                                <img
                                  src={tpl.img}
                                  alt={`${tpl.title} template preview`}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                                />
                                {(tpl.isPro || tpl.promoBadge) && (
                                  <div className="absolute top-3.5 left-3.5 z-10 flex items-center gap-1.5">
                                    {tpl.isPro && (
                                      <span className="lk-kn-photo-badge inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium leading-none">
                                        <Crown className="w-3 h-3 text-[#FFD60A]" aria-hidden="true" />
                                        Pro
                                      </span>
                                    )}
                                    {tpl.promoBadge && (
                                      <span className="lk-kn-photo-badge inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium leading-none">
                                        {tpl.promoBadge}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                              <div className="p-5 sm:p-6 flex flex-col justify-between flex-1">
                                <div>
                                  <p className="text-[12px] lk-kn-muted">{tpl.categoryLabel}</p>
                                  <h3 className="lk-kn-h3 mt-1 text-[20px] text-[#1D1D1F] dark:text-[#F5F5F7]">
                                    {tpl.title}
                                  </h3>
                                  <p className="mt-1.5 text-[13.5px] lk-kn-sub leading-[1.45] line-clamp-2">
                                    {tpl.description}
                                  </p>
                                </div>
                                <span className="mt-4 inline-flex items-center gap-1 text-[13.5px] font-medium text-[#0066CC] dark:text-[#2997FF]">
                                  <span>Preview</span>
                                  <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                                </span>
                              </div>
                            </>
                          )}
                        </Link>
                      </SpotlightSurface>
                    );
                  })}
                </motion.div>
              </AnimatePresence>
            </div>
          </section>

          {/* ── 4. SIGNATURE ALWAYS-DARK OBSIDIAN PLATFORM STAGE ── */}
          <TopicCapabilitiesGrid />

          {/* ── 5. OPEN-RAIL 3-STEP TIMELINE ── */}
          <section id="how-it-works" className="lk-kn-band scroll-mt-16">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 lg:py-28">
              <KeynoteReveal>
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <h2 className="lk-kn-h2 text-[34px] sm:text-[44px] max-w-xl text-balance">
                    From idea to live link in three steps.
                  </h2>
                  <Link
                    to="/signup"
                    className="group inline-flex items-center gap-1 text-[14.5px] font-medium text-[#0066CC] dark:text-[#2997FF] hover:underline whitespace-nowrap"
                  >
                    <span>Start free</span>
                    <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>
                </div>
              </KeynoteReveal>

              <div className="mt-12 grid md:grid-cols-3 gap-10 lg:gap-12">
                {STEPS.map((step, idx) => (
                  <KeynoteReveal
                    key={step.n}
                    delay={idx * 0.08}
                    distance={18}
                    className="lk-kn-hairline-t pt-6"
                  >
                    <span className="font-mono text-[42px] font-normal tracking-[-0.04em] leading-none lk-kn-muted tabular-nums">
                      {step.n}
                    </span>
                    <h3 className="lk-kn-h3 mt-5 text-[20px] text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-[14.5px] lk-kn-sub leading-[1.55]">
                      {step.description}
                    </p>
                  </KeynoteReveal>
                ))}
              </div>
            </div>
          </section>

          {/* ── 6. MAGAZINE PULL-QUOTE CUSTOMER STORIES ── */}
          <section className="lk-kn-band-alt lk-kn-hairline-t">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 lg:py-28">
              <KeynoteReveal>
                <h2 className="lk-kn-h2 text-[34px] sm:text-[44px] max-w-xl text-balance">
                  Real results from{' '}
                  <span className="lk-kn-muted">local owners.</span>
                </h2>
              </KeynoteReveal>

              <div className="mt-10 grid lg:grid-cols-12 gap-5 items-stretch">
                {/* Featured Wide Obsidian Pull Quote */}
                <KeynoteReveal className="lg:col-span-7 flex">
                  <SpotlightSurface
                    variant="dark"
                    className="lk-kn-story lk-kn-story--featured w-full p-8 sm:p-10 flex flex-col justify-between min-h-[300px]"
                  >
                    <p className="text-[13px] font-medium text-[#30D158] tabular-nums">
                      {featuredStory.outcome}
                    </p>
                    <blockquote className="mt-6 text-[22px] sm:text-[26px] font-medium tracking-[-0.02em] leading-[1.35] text-white text-pretty">
                      “{featuredStory.quote}”
                    </blockquote>
                    <figcaption className="mt-8 pt-6 border-t border-white/[0.1] flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[14.5px] font-medium text-white">
                          {featuredStory.name}
                        </p>
                        <p className="text-[13px] text-[#A1A1A6]">{featuredStory.role}</p>
                      </div>
                      <span className="text-[12px] font-mono text-[#86868B]">
                        Verified Linkos store
                      </span>
                    </figcaption>
                  </SpotlightSurface>
                </KeynoteReveal>

                {/* Two Stacked Editorial Proof Cards */}
                <div className="lg:col-span-5 flex flex-col gap-5">
                  {secondaryStories.map((story, idx) => (
                    <KeynoteReveal key={story.name} delay={0.08 + idx * 0.08} className="flex-1 flex">
                      <figure className="lk-kn-story w-full p-6 sm:p-7 flex flex-col justify-between">
                        <div>
                          <p className="text-[13px] font-medium text-[#0066CC] dark:text-[#2997FF] tabular-nums">
                            {story.outcome}
                          </p>
                          <blockquote className="mt-3 text-[15px] leading-[1.55] text-[#1D1D1F] dark:text-[#E5E5EA]">
                            “{story.quote}”
                          </blockquote>
                        </div>
                        <figcaption className="mt-5">
                          <p className="text-[13.5px] font-medium text-[#1D1D1F] dark:text-white">
                            {story.name}
                          </p>
                          <p className="text-[12.5px] lk-kn-muted">{story.role}</p>
                        </figcaption>
                      </figure>
                    </KeynoteReveal>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* ── 7. MONUMENTAL KEYNOTE FINALE ── */}
          <section className="lk-kn-band lk-kn-hairline-t">
            <KeynoteReveal className="max-w-3xl mx-auto px-4 sm:px-6 py-24 lg:py-32 text-center">
              <div className="flex justify-center">
                <LinkosSymbol size={56} withBg accentColor="#0071E3" />
              </div>
              <h2 className="lk-kn-h2 mt-7 text-[36px] sm:text-[50px] lg:text-[56px] text-balance">
                Put your shop online today.
              </h2>
              <p className="mt-4 text-[16px] sm:text-[18px] lk-kn-sub max-w-lg mx-auto leading-[1.5]">
                Start free with no credit card required. Upgrade anytime for custom domains and unlimited catalogs.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
                <Link
                  to="/signup"
                  className="lk-kn-pill-primary h-12 px-7 text-[15px] whitespace-nowrap"
                >
                  <span>Create your free page</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/pricing"
                  className="lk-kn-pill-secondary h-12 px-7 text-[15px] whitespace-nowrap"
                >
                  Compare plans
                </Link>
              </div>
            </KeynoteReveal>
          </section>
        </main>

        <Footer />

        <ScrollToTopButton />
        <MobileTabBar active="Home" />
      </div>
    </MotionConfig>
  );
};
