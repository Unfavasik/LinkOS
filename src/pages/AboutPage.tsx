import { useState } from 'react';
import { Link } from 'react-router-dom';
import useSWR from 'swr';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BadgeCheck,
  ChevronRight,
  Coffee,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Star,
} from 'lucide-react';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import { PublicNavbar } from '../components/common/PublicNavbar';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { SeoHead } from '../components/common/SeoHead';
import { LinkOsLogo } from '../components/common/LinkOsLogo';
import { HairlineAccent, type HairlineFigureKey } from '../components/hairline/HairlineAccent';
import {
  ScrollProgressBar,
  ScrollReveal,
  ScrollToTopButton,
} from '../components/landing/ScrollMotion';
import { ScrollCountUp } from '../components/ui/scroll-count-up';
import { Footer } from '../components/ui/footer-section';
import { displaySlugUrl } from '../lib/siteConfig';
import {
  DEFAULT_FOUNDER_QUOTE,
  getPublicFounderMember,
  getPublicVisibleTeamMembers,
  getTeamMemberInitials,
} from '../lib/aboutTeam';
import { fetchPublicTeamMembers } from '../lib/aboutTeamService';
import { triggerHaptic } from '../lib/haptics';

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Shared compact storefront preview mockup (also imported by PricingPage).
 */
export const PhoneMockup = () => (
  <div className="w-[172px] shrink-0 rotate-[6deg] rounded-[22px] border-[5px] border-[#1C1C1E] bg-[#0B0B0D] overflow-hidden text-white">
    <div className="flex items-center justify-between px-2.5 py-1.5">
      <LinkOsLogo size="inline" tone="light" className="h-[11px] mx-0" />
      <span className="text-[7px] text-zinc-500">9:41</span>
    </div>
    <div className="relative h-20">
      <img
        src="/images/about/cafe-cover.webp"
        alt="Urban Brew Café storefront cover"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-black/25" />
      <div className="absolute -bottom-3 left-2.5 w-9 h-9 rounded-full border-2 border-[#0B0B0D] bg-amber-900 flex items-center justify-center">
        <Coffee className="w-4 h-4 text-amber-200" />
      </div>
    </div>
    <div className="px-2.5 pt-4 pb-2">
      <p className="text-[11px] font-bold flex items-center gap-1">
        Urban Brew Café <BadgeCheck className="w-3 h-3 text-[#34C759]" />
      </p>
      <p className="text-[7px] text-zinc-400 flex items-center gap-0.5 mt-0.5">
        <MapPin className="w-2 h-2" /> Berhampore, West Bengal
      </p>
      <p className="text-[7px] text-zinc-400 mt-1 leading-snug">
        Great coffee, delicious food and a cozy ambiance. Your everyday escape.
      </p>
      <div className="mt-1.5 grid grid-cols-3 gap-1">
        <span className="rounded-md bg-[#34C759] py-1 text-center text-[7px] font-semibold flex items-center justify-center gap-0.5">
          <MessageCircle className="w-2 h-2" /> WhatsApp
        </span>
        <span className="rounded-md border border-white/15 py-1 text-center text-[7px] font-semibold flex items-center justify-center gap-0.5">
          <Phone className="w-2 h-2" /> Call
        </span>
        <span className="rounded-md border border-white/15 py-1 text-center text-[7px] font-semibold flex items-center justify-center gap-0.5">
          <Navigation className="w-2 h-2" /> Directions
        </span>
      </div>
      <div className="mt-2 flex items-center gap-2 border-b border-white/10 pb-1 text-[7px] text-zinc-400">
        <span className="text-white font-semibold border-b border-white pb-0.5">Menu</span>
        <span>About</span>
        <span>Gallery</span>
        <span>Reviews</span>
      </div>
      <div className="mt-1.5 flex items-center justify-between">
        <p className="text-[8px] font-bold">Popular Items</p>
        <p className="text-[7px] text-[#5AC8FA]">View All →</p>
      </div>
      <div className="mt-1 grid grid-cols-3 gap-1">
        {[
          { src: '/images/about/food-cappuccino.webp', name: 'Cappuccino', price: '₹120' },
          { src: '/images/about/food-burger.webp', name: 'Classic Burger', price: '₹180' },
          { src: '/images/about/food-fries.webp', name: 'French Fries', price: '₹90' },
        ].map((f) => (
          <div key={f.name} className="rounded-md overflow-hidden bg-white/5">
            <img
              src={f.src}
              alt={f.name}
              referrerPolicy="no-referrer"
              className="w-full h-9 object-cover"
            />
            <div className="p-1">
              <p className="text-[6px] font-semibold truncate">{f.name}</p>
              <p className="text-[6px] text-[#FF9500] tabular-nums">{f.price}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

type SpotlightId = 'cafe' | 'salon' | 'auto';

interface MerchantSpotlight {
  id: SpotlightId;
  tabLabel: string;
  name: string;
  category: string;
  location: string;
  since: string;
  image: string;
  outcome: string;
  quote: string;
  handle: string;
  rating: string;
  reviewCount: number;
  templateTo: string;
}

const MERCHANT_SPOTLIGHTS: Record<SpotlightId, MerchantSpotlight> = {
  cafe: {
    id: 'cafe',
    tabLabel: 'Café',
    name: 'Urban Brew Café',
    category: 'Café & Bakery',
    location: 'Berhampore, West Bengal',
    since: 'On Linkos since 2024',
    image: '/images/about/cafe-cover.webp',
    outcome: '+68% direct WhatsApp orders in 30 days',
    quote: 'Table QR standees replaced our printed menus overnight. Guests browse photos and send exact orders straight to the counter.',
    handle: 'urbanbrew',
    rating: '4.9',
    reviewCount: 184,
    templateTo: '/templates/detail/cafe-pro',
  },
  salon: {
    id: 'salon',
    tabLabel: 'Salon',
    name: 'Glow Beauty Studio',
    category: 'Salon & Skincare',
    location: 'Salt Lake, Kolkata',
    since: 'On Linkos since 2024',
    image: '/images/cards/salon.webp',
    outcome: '2.4× more bookings from Google Maps',
    quote: 'Clients review our haircut and bridal rates before messaging, saving our front desk hours every single week.',
    handle: 'glowstudio',
    rating: '4.8',
    reviewCount: 142,
    templateTo: '/templates/detail/salon-pro',
  },
  auto: {
    id: 'auto',
    tabLabel: 'Auto',
    name: 'DriveHub Auto Care',
    category: 'Detailing & Service',
    location: 'Park Circus, Kolkata',
    since: 'On Linkos since 2025',
    image: '/images/cards/car.webp',
    outcome: '140+ counter QR scans every week',
    quote: 'Drivers scan our bay sticker, compare detailing packages with transparent prices, and reserve a weekend slot in two taps.',
    handle: 'drivehub',
    rating: '4.9',
    reviewCount: 96,
    templateTo: '/templates/detail/autocare-pro',
  },
};

const ABOUT_METRICS = [
  {
    to: 10400,
    decimals: 0,
    useGrouping: true,
    suffix: '+',
    duration: 2.1,
    label: 'Active local storefronts',
    context: 'Shops, cafés, salons, and studios',
  },
  {
    to: 1.2,
    decimals: 1,
    useGrouping: false,
    suffix: 'M+',
    duration: 1.85,
    label: 'Monthly customer visits',
    context: 'Across links, search, and counter QRs',
  },
  {
    to: 4.9,
    decimals: 1,
    useGrouping: false,
    suffix: '/5',
    duration: 1.75,
    label: 'Merchant rating',
    context: 'Verified reviews from business owners',
  },
  {
    to: 50,
    decimals: 0,
    useGrouping: false,
    suffix: '+',
    duration: 1.65,
    label: 'Business categories',
    context: 'Templates tailored to real workflows',
  },
];

const PRINCIPLES = [
  {
    number: '01.',
    title: 'Zero friction from day one',
    description:
      'Pick an industry layout, drop in your items and prices, and go live from your phone in under five minutes—no agency or developer needed.',
  },
  {
    number: '02.',
    title: 'Direct customer relationships',
    description:
      'Every order, booking request, and call goes straight to your WhatsApp and phone with zero marketplace commissions sitting in the middle.',
  },
  {
    number: '03.',
    title: 'Built for everyday mobile speed',
    description:
      'Storefronts open cleanly over mobile data and table QR scans so customers see photos, prices, and directions without waiting.',
  },
  {
    number: '04.',
    title: 'Designed for physical neighborhoods',
    description:
      'Menus, store hours, Google Maps routing, verified reviews, and printable counter QR standees work together under one memorable URL.',
  },
];

interface Milestone {
  year: '2024' | '2025' | '2026';
  chapter: string;
  headline: string;
  summary: string;
  proofMetric: string;
  proofLabel: string;
  highlights: string[];
  figure: HairlineFigureKey;
  figureCaption: string;
}

const MILESTONES: Milestone[] = [
  {
    year: '2024',
    chapter: 'Foundation',
    headline: 'Started beside neighborhood cafés and workshops',
    summary:
      'We noticed local owners paying steep fees for slow websites or sending blurry PDF menus over chat. We built the first version of Linkos so any shop could launch a fast mobile page in minutes.',
    proofMetric: '250+',
    proofLabel: 'Founding local storefronts launched in the first 90 days',
    highlights: [
      'First mobile-first menu and service catalog templates',
      'Direct one-tap WhatsApp inquiry and Google Maps routing',
      'Printable counter and table QR standee generator',
    ],
    figure: 'riffle',
    figureCaption: 'First template catalog architecture',
  },
  {
    year: '2025',
    chapter: 'Community Growth',
    headline: 'Scaled past 10,400 active local businesses',
    summary:
      'Word of mouth spread from cafés to salons, auto detailing bays, clinics, and retail showrooms. Owners asked for deeper controls, so we shipped live editing, customer reviews, and visit analytics.',
    proofMetric: '1.2M+',
    proofLabel: 'Monthly customer visits driven via links and QR scans',
    highlights: [
      'Expanded to 50+ industry-specific storefront layouts',
      'Added real-time visit analytics, order logs, and contact lists',
      'Introduced instant phone-and-desktop live visual editing',
    ],
    figure: 'hub',
    figureCaption: 'Connected merchant & customer network',
  },
  {
    year: '2026',
    chapter: 'Linkos 2.4',
    headline: 'A complete operating layer for neighborhood commerce',
    summary:
      'Today independent teams run everything from one workspace—adaptive Light & Dark themes, live visual studio edits, queue booking tokens, custom domains, offline-ready alerts, and counter QR standees.',
    proofMetric: '< 5 min',
    proofLabel: 'Median time from signup to a live storefront with custom QR',
    highlights: [
      'Custom domains, multi-currency pricing, and adaptive timezone formatting',
      'Streamlined queue tokens, bookings, and zero-commission WhatsApp carts',
      'Offline-ready alert chimes, tactile mobile haptics, and System Dark Mode',
    ],
    figure: 'terrain',
    figureCaption: 'Scalable local storefront infrastructure',
  },
];

const PLATFORM_DELIVERABLES = [
  {
    index: '01.',
    kicker: 'Design & Studio',
    title: 'Storefronts tailored to your trade',
    summary:
      '50+ tested layouts for cafés, salons, clinics, garages, and showrooms—editable right from your phone with instant System, Light, and Dark appearance modes.',
  },
  {
    index: '02.',
    kicker: 'Orders & Queues',
    title: 'Direct WhatsApp carts with 0% fees',
    summary:
      'Let regulars pick menu items or service slots and send structured orders straight to your counter phone, backed by live token queues and printable QR standees.',
  },
  {
    index: '03.',
    kicker: 'Speed & Reliability',
    title: 'Built for everyday mobile networks',
    summary:
      'Lightweight storefront pages load in under a second over 4G, paired with offline-synthesized notification chimes, account security posture checks, and 2FA protection.',
  },
];

export default function AboutPage() {
  const [spotlightId, setSpotlightId] = useState<SpotlightId>('cafe');
  const [activeYear, setActiveYear] = useState<Milestone['year']>('2026');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const { data: teamData, isLoading: teamLoading } = useSWR(
    'public-about-team',
    fetchPublicTeamMembers,
    { revalidateOnFocus: true },
  );

  const visibleTeam = getPublicVisibleTeamMembers(teamData ?? []);
  const founderMember = getPublicFounderMember(visibleTeam);

  const spotlight = MERCHANT_SPOTLIGHTS[spotlightId];
  const milestone = MILESTONES.find((m) => m.year === activeYear) ?? MILESTONES[2];

  return (
    <div className="min-h-screen bg-[#f7f8fa] dark:bg-[#000000] text-[#17181c] dark:text-white font-sans pb-20 md:pb-0">
      <SeoHead
        title="About Linkos — Built for Real Local Businesses"
        description="Meet the team and story behind Linkos. We build fast, mobile-first business pages, menus, WhatsApp ordering, and QR standees for neighborhood shops."
      />

      <PublicNavbar />
      <ScrollProgressBar />

      <main className="overflow-x-clip">
        {/* ── 1. EDITORIAL HERO + INTERACTIVE MERCHANT SPOTLIGHT ── */}
        <section className="bg-white dark:bg-[#141416] border-b border-[#E5E5EA] dark:border-white/[0.08]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-12 lg:pt-8 lg:pb-16">
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-[#6B7280] dark:text-[#8E8E93]">
              <Link to="/" className="hover:text-[#111827] dark:hover:text-white transition-colors">
                Home
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC] dark:text-[#52525B]" />
              <span className="text-[#111827] dark:text-white font-medium">About</span>
            </nav>

            <div className="mt-7 grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              {/* Left Narrative Column */}
              <div className="lg:col-span-7 flex flex-col justify-center">
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease: SMOOTH_EASE }}
                  className="text-[13px] font-medium text-[#6B7280] dark:text-[#8E8E93] flex flex-wrap items-center gap-x-2 gap-y-1"
                >
                  <span className="text-[#111827] dark:text-white font-semibold">About Linkos</span>
                  <span aria-hidden="true">·</span>
                  <span>Founded 2024</span>
                  <span aria-hidden="true">·</span>
                  <span>Built for neighborhood commerce</span>
                </motion.p>

                <motion.h1
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.48, delay: 0.05, ease: SMOOTH_EASE }}
                  className="mt-4 text-[34px] sm:text-[44px] lg:text-[52px] font-bold leading-[1.06] tracking-[-0.03em] text-[#111827] dark:text-white text-balance max-w-2xl"
                >
                  Built for neighborhood shops, cafés, and local teams.
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.48, delay: 0.11, ease: SMOOTH_EASE }}
                  className="mt-5 text-[16px] sm:text-[17px] leading-[1.58] text-[#3C3C43] dark:text-[#B0B0B8] max-w-xl text-pretty"
                >
                  Every independent business deserves a fast, trustworthy home on the web—without paying agency retainers or sending customers blurry PDF menus. Linkos puts your catalog, WhatsApp orders, directions, and counter QR code behind one clean link.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.46, delay: 0.17, ease: SMOOTH_EASE }}
                  className="mt-8 flex flex-wrap items-center gap-4"
                >
                  <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }} transition={{ duration: 0.16, ease: SMOOTH_EASE }}>
                    <Link
                      to="/signup"
                      onClick={() => triggerHaptic('medium')}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-6 h-12 text-[15px] font-semibold text-white transition-colors whitespace-nowrap"
                    >
                      Create Your Free Page
                      <ArrowRight className="w-4 h-4 text-white" />
                    </Link>
                  </motion.div>

                  <Link
                    to="/templates"
                    className="inline-flex items-center gap-1.5 px-2 py-2 text-[14px] font-semibold text-[#111827] dark:text-white hover:text-[#007AFF] dark:hover:text-[#0A84FF] transition-colors whitespace-nowrap"
                  >
                    Explore 50+ templates
                    <ChevronRight className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
                  </Link>

                  <Link
                    to="/features"
                    className="inline-flex items-center gap-1.5 px-2 py-2 text-[14px] font-medium text-[#6B7280] dark:text-[#8E8E93] hover:text-[#111827] dark:hover:text-white transition-colors whitespace-nowrap"
                  >
                    Platform features
                  </Link>
                </motion.div>
              </div>

              {/* Right Interactive Merchant Spotlight Card */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.54, delay: 0.12, ease: SMOOTH_EASE }}
                className="lg:col-span-5 flex flex-col"
              >
                <div className="mb-3 flex items-center justify-between gap-3">
                  <span className="text-[12px] font-medium text-[#6B7280] dark:text-[#8E8E93]">
                    Real shops running on Linkos
                  </span>
                  <SegmentedControl
                    label="Switch featured local business story"
                    size="sm"
                    value={spotlightId}
                    onChange={(val) => {
                      triggerHaptic('selection');
                      setSpotlightId(val as SpotlightId);
                    }}
                  >
                    <SegmentedControlItem value="cafe" label="Café" />
                    <SegmentedControlItem value="salon" label="Salon" />
                    <SegmentedControlItem value="auto" label="Auto" />
                  </SegmentedControl>
                </div>

                <div className="relative flex-1 min-h-[370px] rounded-2xl border border-[#E5E5EA] dark:border-white/[0.12] overflow-hidden bg-[#111827]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={spotlight.id}
                      initial={{ opacity: 0, scale: 1.02 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.99 }}
                      transition={{ duration: 0.32, ease: SMOOTH_EASE }}
                      className="relative h-full min-h-[370px] flex flex-col justify-between"
                    >
                      <img
                        src={spotlight.image}
                        alt={`${spotlight.name} storefront`}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      {/* Measured contrast scrim for WCAG AA legibility (immune to .ios-app gradient strip) */}
                      <div
                        aria-hidden="true"
                        className="ios-glass-photo-scrim absolute inset-0"
                      />

                      {/* Top metadata row */}
                      <div className="relative p-5 flex items-center justify-between gap-2 text-[12px] text-white/90">
                        <span className="font-mono tracking-tight">{displaySlugUrl(spotlight.handle)}</span>
                        <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-[#FF9500] text-[#FF9500]" />
                          {spotlight.rating}
                          <span className="text-white/70 font-normal">({spotlight.reviewCount})</span>
                        </span>
                      </div>

                      {/* Bottom editorial story */}
                      <div className="relative p-5 sm:p-6 text-white">
                        <p className="text-[12px] font-medium text-white/80">
                          {spotlight.category} · {spotlight.location} · {spotlight.since}
                        </p>
                        <h2 className="mt-1.5 text-[22px] font-bold tracking-[-0.02em] leading-tight !text-white flex items-center gap-1.5">
                          {spotlight.name}
                          <BadgeCheck className="w-4 h-4 text-[#34C759] shrink-0" aria-label="Verified merchant" />
                        </h2>
                        <p className="mt-2.5 text-[14px] leading-[1.5] text-white/90">
                          “{spotlight.quote}”
                        </p>
                        <div className="mt-4 pt-3.5 border-t border-white/15 flex items-center justify-between gap-3">
                          <span className="text-[12px] font-semibold text-white tabular-nums">
                            {spotlight.outcome}
                          </span>
                          <Link
                            to={spotlight.templateTo}
                            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#5AC8FA] hover:text-white transition-colors whitespace-nowrap shrink-0"
                          >
                            View layout
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </motion.div>
            </div>
          </div>

          {/* ── 2. EDITORIAL METRICS PROOF STRIP (COUNTS FROM 0 ON SCROLL) ── */}
          <div className="border-t border-[#E5E5EA] dark:border-white/[0.08] bg-[#FAFAFC] dark:bg-[#0D0D0F]">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-[#E5E5EA] dark:lg:divide-white/[0.08]">
              {ABOUT_METRICS.map((m, idx) => (
                <ScrollReveal
                  key={m.label}
                  delay={idx * 0.06}
                  distance={16}
                  amount={0.25}
                  margin="0px 0px -20px 0px"
                  className={
                    idx === 0
                      ? 'lg:pr-6'
                      : idx === ABOUT_METRICS.length - 1
                        ? 'lg:pl-6'
                        : 'lg:px-6'
                  }
                >
                  <p className="text-[26px] sm:text-[30px] font-bold tracking-[-0.025em] text-[#111827] dark:text-white leading-none tabular-nums">
                    <ScrollCountUp
                      from={0}
                      to={m.to}
                      decimals={m.decimals}
                      useGrouping={m.useGrouping}
                      suffix={m.suffix}
                      duration={m.duration}
                      delay={0.22 + idx * 0.1}
                      amount={0.45}
                    />
                  </p>
                  <p className="mt-2 text-[14px] font-semibold text-[#1C1C1E] dark:text-[#F4F4F5]">{m.label}</p>
                  <p className="mt-0.5 text-[13px] text-[#6B7280] dark:text-[#8E8E93]">{m.context}</p>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── 3. WHY WE BUILT LINKOS + 4 EDITORIAL PRINCIPLES ── */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-20">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left narrative + Hairline visual */}
            <ScrollReveal direction="left" distance={44} className="lg:col-span-5">
              <p className="text-[13px] font-medium text-[#6B7280] dark:text-[#8E8E93]">Why we built Linkos</p>
              <h2 className="mt-2 text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] leading-[1.14] text-[#111827] dark:text-white text-balance">
                Simple tools that respect a shop owner&apos;s time
              </h2>
              <p className="mt-4 text-[15px] leading-[1.6] text-[#3C3C43] dark:text-[#B0B0B8] text-pretty">
                Running a local café, salon, clinic, or repair bay leaves zero extra hours for fighting website builders, hosting renewals, or broken menu links. We designed Linkos around what actually brings customers through your door: clear offerings, upfront prices, instant directions, and one-tap WhatsApp messaging.
              </p>

              <div className="mt-7 rounded-2xl border border-[#E5E5EA] dark:border-white/[0.08] bg-white dark:bg-[#141416] p-5">
                <HairlineAccent
                  figure="settle"
                  surface="white"
                  play
                  caption="Local commerce network"
                  label="Interactive isometric local commerce network"
                  className="max-w-[260px] mx-auto"
                />
              </div>
            </ScrollReveal>

            {/* Right 2x2 editorial numbered principles */}
            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-5">
              {PRINCIPLES.map((item, idx) => (
                <ScrollReveal
                  key={item.number}
                  direction={idx % 2 === 0 ? 'left' : 'right'}
                  delay={idx * 0.07}
                  distance={40}
                  className="h-full"
                >
                  <motion.div
                    whileHover={{ y: -3 }}
                    transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                    className="h-full rounded-2xl border border-[#E5E5EA] dark:border-white/[0.08] bg-white dark:bg-[#141416] p-6 hover:border-[#C7C7CC] dark:hover:border-white/[0.16] hover:shadow-[0_12px_28px_-14px_rgba(17,24,39,0.12)] transition-[border-color,box-shadow] flex flex-col justify-between"
                  >
                    <div>
                      <span className="font-mono text-[13px] font-semibold text-[#007AFF] dark:text-[#0A84FF] tabular-nums">
                        {item.number}
                      </span>
                      <h3 className="mt-3 text-[18px] font-semibold tracking-[-0.015em] text-[#111827] dark:text-white leading-snug">
                        {item.title}
                      </h3>
                      <p className="mt-2.5 text-[14px] leading-[1.58] text-[#3C3C43] dark:text-[#B0B0B8] text-pretty">
                        {item.description}
                      </p>
                    </div>
                  </motion.div>
                </ScrollReveal>
              ))}
            </div>
          </div>

          {/* What Linkos Delivers Today (2026) */}
          <div className="mt-14 pt-12 border-t border-[#E5E5EA] dark:border-white/[0.08]">
            <ScrollReveal distance={20}>
              <div className="max-w-2xl">
                <p className="text-[13px] font-medium text-[#6B7280] dark:text-[#8E8E93]">
                  Linkos 2.4 · Platform Architecture
                </p>
                <h2 className="mt-1.5 text-[24px] sm:text-[30px] font-bold tracking-[-0.025em] leading-[1.15] text-[#111827] dark:text-white text-balance">
                  Everything a growing shop runs in one place
                </h2>
              </div>
            </ScrollReveal>

            <div className="mt-8 grid md:grid-cols-3 gap-6">
              {PLATFORM_DELIVERABLES.map((block, idx) => (
                <ScrollReveal key={block.index} delay={idx * 0.07} distance={24}>
                  <div className="h-full rounded-2xl border border-[#E5E5EA] dark:border-white/[0.08] bg-white dark:bg-[#141416] p-6 flex flex-col justify-between">
                    <div>
                      <p className="text-[12px] font-medium text-[#6B7280] dark:text-[#8E8E93]">
                        <span className="font-mono font-semibold text-[#007AFF] dark:text-[#0A84FF] tabular-nums">
                          {block.index}
                        </span>{' '}
                        · {block.kicker}
                      </p>
                      <h3 className="mt-2.5 text-[18px] font-semibold tracking-[-0.015em] text-[#111827] dark:text-white">
                        {block.title}
                      </h3>
                      <p className="mt-2.5 text-[14px] leading-[1.58] text-[#3C3C43] dark:text-[#B0B0B8]">
                        {block.summary}
                      </p>
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* ── 4. INTERACTIVE JOURNEY TIMELINE (2024 → 2026) ── */}
        <section className="bg-white dark:bg-[#141416] border-y border-[#E5E5EA] dark:border-white/[0.08]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-20">
            <ScrollReveal distance={24}>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
                <div className="max-w-xl">
                  <p className="text-[13px] font-medium text-[#6B7280] dark:text-[#8E8E93]">Our Journey</p>
                  <h2 className="mt-1.5 text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] leading-[1.14] text-[#111827] dark:text-white text-balance">
                    From a single storefront link to a neighborhood platform
                  </h2>
                </div>

                {/* Interactive year selector buttons */}
                <div
                  role="tablist"
                  aria-label="Select a Linkos milestone year"
                  className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F2F2F7] dark:bg-[#1C1C1F] border border-[#E5E5EA] dark:border-white/[0.08] self-start md:self-auto"
                >
                  {MILESTONES.map((m) => {
                    const isActive = m.year === activeYear;
                    return (
                      <button
                        key={m.year}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => {
                          triggerHaptic('selection');
                          setActiveYear(m.year);
                        }}
                        className={`px-4 py-2 rounded-lg text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                          isActive
                            ? 'bg-white dark:bg-[#2C2C2E] text-[#111827] dark:text-white shadow-sm'
                            : 'text-[#6B7280] dark:text-[#8E8E93] hover:text-[#111827] dark:hover:text-white'
                        }`}
                      >
                        {m.year} · {m.chapter}
                      </button>
                    );
                  })}
                </div>
              </div>
            </ScrollReveal>

            {/* Connected Horizontal Milestone Rail */}
            <ScrollReveal distance={24} delay={0.05} className="mt-8">
              <div className="hidden md:grid grid-cols-3 gap-6 relative pb-6">
                <div
                  aria-hidden="true"
                  className="absolute top-[11px] left-3 right-3 h-px bg-[#E5E5EA] dark:bg-white/[0.1]"
                />
                {MILESTONES.map((m) => {
                  const isActive = m.year === activeYear;
                  return (
                    <button
                      key={m.year}
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        setActiveYear(m.year);
                      }}
                      className="relative text-left group focus-visible:outline-none cursor-pointer"
                    >
                      <span
                        className={`inline-block w-[22px] h-[22px] rounded-full border-2 transition-colors ${
                          isActive
                            ? 'bg-[#007AFF] border-[#007AFF] ring-4 ring-[#007AFF]/15'
                            : 'bg-white dark:bg-[#141416] border-[#C7C7CC] dark:border-white/[0.25] group-hover:border-[#007AFF]'
                        }`}
                      />
                      <p
                        className={`mt-2.5 font-mono text-[13px] font-semibold tabular-nums transition-colors ${
                          isActive ? 'text-[#007AFF] dark:text-[#0A84FF]' : 'text-[#6B7280] dark:text-[#8E8E93] group-hover:text-[#111827] dark:group-hover:text-white'
                        }`}
                      >
                        {m.year}
                      </p>
                      <p className="mt-0.5 text-[15px] font-semibold text-[#111827] dark:text-white">
                        {m.chapter}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Active Milestone Detail Surface */}
              <div className="rounded-2xl border border-[#E5E5EA] dark:border-white/[0.08] bg-[#FAFAFC] dark:bg-[#111113] p-6 sm:p-8 lg:p-10">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={milestone.year}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.26, ease: SMOOTH_EASE }}
                    className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center"
                  >
                    <div className="lg:col-span-7">
                      <p className="font-mono text-[13px] font-semibold text-[#007AFF] dark:text-[#0A84FF] tabular-nums">
                        {milestone.year} · {milestone.chapter}
                      </p>
                      <h3 className="mt-2 text-[24px] sm:text-[28px] font-bold tracking-[-0.02em] leading-[1.18] text-[#111827] dark:text-white text-balance">
                        {milestone.headline}
                      </h3>
                      <p className="mt-3 text-[15px] leading-[1.6] text-[#3C3C43] dark:text-[#B0B0B8] max-w-xl text-pretty">
                        {milestone.summary}
                      </p>

                      <ul className="mt-6 space-y-2.5 border-t border-[#E5E5EA] dark:border-white/[0.08] pt-5">
                        {milestone.highlights.map((item, i) => (
                          <li
                            key={item}
                            className="flex items-start gap-3 text-[14px] text-[#1C1C1E] dark:text-[#E4E4E7] leading-[1.5]"
                          >
                            <span className="font-mono text-[12px] font-semibold text-[#007AFF] dark:text-[#0A84FF] pt-0.5 tabular-nums shrink-0">
                              0{i + 1}.
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="lg:col-span-5 flex flex-col gap-5">
                      <div className="rounded-2xl border border-[#E5E5EA] dark:border-white/[0.08] bg-white dark:bg-[#141416] p-5">
                        <HairlineAccent
                          figure={milestone.figure}
                          surface="white"
                          play
                          caption={milestone.figureCaption}
                          label={milestone.figureCaption}
                          className="max-w-[260px] mx-auto"
                        />
                      </div>
                      <div className="px-1">
                        <p className="text-[28px] font-bold tracking-[-0.025em] text-[#111827] dark:text-white leading-none tabular-nums">
                          {milestone.proofMetric}
                        </p>
                        <p className="mt-1.5 text-[13px] text-[#6B7280] dark:text-[#8E8E93] leading-[1.45]">
                          {milestone.proofLabel}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* ── 5. THE PEOPLE BEHIND LINKOS + FOUNDER NOTE (Supabase-managed) ── */}
        {(teamLoading || visibleTeam.length > 0) && (
          <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-20">
            <ScrollReveal distance={24}>
              <div className="max-w-xl">
                <p className="text-[13px] font-medium text-[#6B7280] dark:text-[#8E8E93]">Meet the team</p>
                <h2 className="mt-1.5 text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] leading-[1.14] text-[#111827] dark:text-white text-balance">
                  The people building Linkos
                </h2>
                <p className="mt-2.5 text-[15px] leading-[1.55] text-[#6B7280] dark:text-[#8E8E93]">
                  A focused product, design, and merchant support team dedicated to keeping local storefronts fast, personal, and dependable.
                </p>
              </div>
            </ScrollReveal>

            {teamLoading && visibleTeam.length === 0 ? (
              <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-5" aria-label="Loading team">
                {[0, 1, 2, 3].map((slot) => (
                  <div
                    key={slot}
                    className="rounded-2xl border border-[#E5E5EA] dark:border-white/[0.08] bg-white dark:bg-[#141416] overflow-hidden animate-pulse"
                  >
                    <div className="aspect-[4/4.3] bg-[#ECEEF2] dark:bg-white/[0.06]" />
                    <div className="p-5 space-y-2.5">
                      <div className="h-3 w-24 rounded bg-[#ECEEF2] dark:bg-white/[0.08]" />
                      <div className="h-5 w-36 rounded bg-[#ECEEF2] dark:bg-white/[0.08]" />
                      <div className="h-3 w-full rounded bg-[#F2F2F7] dark:bg-white/[0.05]" />
                      <div className="h-3 w-4/5 rounded bg-[#F2F2F7] dark:bg-white/[0.05]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {visibleTeam.map((member, idx) => {
                  const hasWorkingPhoto = Boolean(member.image_url) && !failedImages[member.id];
                  return (
                    <ScrollReveal
                      key={member.id}
                      direction={idx === 0 ? 'left' : idx === visibleTeam.length - 1 ? 'right' : undefined}
                      delay={idx * 0.07}
                      distance={40}
                      className="h-full"
                    >
                      <motion.article
                        whileHover={{ y: -3 }}
                        transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                        className="h-full rounded-2xl border border-[#E5E5EA] dark:border-white/[0.08] bg-white dark:bg-[#141416] overflow-hidden hover:border-[#C7C7CC] dark:hover:border-white/[0.16] hover:shadow-[0_14px_30px_-14px_rgba(17,24,39,0.14)] transition-[border-color,box-shadow] flex flex-col"
                      >
                        <div className="aspect-[4/4.3] bg-[#F2F2F7] dark:bg-[#1C1C1F] overflow-hidden flex items-center justify-center">
                          {hasWorkingPhoto && member.image_url ? (
                            <img
                              src={member.image_url}
                              alt={`${member.name} — ${member.role}`}
                              referrerPolicy="no-referrer"
                              loading="lazy"
                              onError={() =>
                                setFailedImages((prev) => ({ ...prev, [member.id]: true }))
                              }
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            <div className="flex flex-col items-center justify-center text-center px-4">
                              <div className="w-20 h-20 rounded-full bg-white dark:bg-[#2C2C2E] border border-[#E5E5EA] dark:border-white/[0.1] shadow-xs flex items-center justify-center text-[24px] font-bold tracking-[-0.03em] text-[#1C1C1E] dark:text-white">
                                {getTeamMemberInitials(member.name)}
                              </div>
                              <span className="mt-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8E8E93]">
                                {member.role}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="p-5 flex-1 flex flex-col justify-between">
                          <div>
                            <p className="text-[12px] font-medium text-[#007AFF] dark:text-[#0A84FF]">{member.role}</p>
                            <h3 className="mt-1 text-[17px] font-bold tracking-[-0.015em] text-[#111827] dark:text-white">
                              {member.name}
                            </h3>
                            {member.bio && (
                              <p className="mt-2 text-[13px] leading-[1.5] text-[#3C3C43] dark:text-[#B0B0B8]">
                                {member.bio}
                              </p>
                            )}
                          </div>
                          {member.focus && (
                            <p className="mt-4 pt-3 border-t border-[#E5E5EA] dark:border-white/[0.08] text-[12px] text-[#6B7280] dark:text-[#8E8E93]">
                              {member.focus}
                            </p>
                          )}
                        </div>
                      </motion.article>
                    </ScrollReveal>
                  );
                })}
              </div>
            )}

            {/* Editorial Founder Note (hidden automatically if founder is hidden in Admin Panel) */}
            {founderMember && (
              <ScrollReveal distance={36} delay={0.06} className="mt-8">
                <figure className="rounded-3xl border border-[#E5E5EA] dark:border-white/[0.08] bg-white dark:bg-[#141416] p-7 sm:p-10 grid lg:grid-cols-12 gap-6 lg:gap-10 items-center">
                  <div className="lg:col-span-8">
                    <p className="text-[13px] font-medium text-[#6B7280] dark:text-[#8E8E93]">A note from our founder</p>
                    <blockquote className="mt-3 text-[20px] sm:text-[24px] font-semibold tracking-[-0.02em] leading-[1.35] text-[#111827] dark:text-white text-pretty">
                      “{founderMember.founder_quote || DEFAULT_FOUNDER_QUOTE}”
                    </blockquote>
                  </div>
                  <figcaption className="lg:col-span-4 flex items-center gap-4 lg:justify-end">
                    {founderMember.image_url && !failedImages[founderMember.id] ? (
                      <img
                        src={founderMember.image_url}
                        alt={founderMember.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [founderMember.id]: true }))
                        }
                        className="w-14 h-14 rounded-full object-cover object-top border border-[#E5E5EA] dark:border-white/[0.1] shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] border border-[#E5E5EA] dark:border-white/[0.1] shrink-0 flex items-center justify-center text-[16px] font-bold text-[#1C1C1E] dark:text-white">
                        {getTeamMemberInitials(founderMember.name)}
                      </div>
                    )}
                    <div>
                      <p className="text-[15px] font-bold text-[#111827] dark:text-white">{founderMember.name}</p>
                      <p className="text-[13px] text-[#6B7280] dark:text-[#8E8E93]">{founderMember.role}, Linkos</p>
                    </div>
                  </figcaption>
                </figure>
              </ScrollReveal>
            )}
          </section>
        )}

        {/* ── 6. SINGLE FOCUSED CONVERSION BANNER ── */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-14 lg:pb-16">
          <ScrollReveal distance={40} amount={0.14} margin="0px 0px -10px 0px">
            <div className="rounded-3xl border border-[#E5E5EA] dark:border-white/[0.08] bg-white dark:bg-[#141416] p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8 overflow-hidden">
              <div className="max-w-xl">
                <h2 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] leading-[1.12] text-[#111827] dark:text-white text-balance">
                  Put your business online before your next customer walks in.
                </h2>
                <p className="mt-3 text-[15px] text-[#3C3C43] dark:text-[#B0B0B8] leading-[1.55]">
                  Start on the Free forever plan with zero credit card required. Publish your catalog, WhatsApp order link, and printable QR code in minutes.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }} transition={{ duration: 0.16, ease: SMOOTH_EASE }}>
                  <Link
                    to="/signup"
                    onClick={() => triggerHaptic('medium')}
                    className="w-full inline-flex items-center justify-center gap-2 px-6 h-12 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[15px] font-semibold transition-colors whitespace-nowrap"
                  >
                    Create Your Free Page
                    <ArrowRight className="w-4 h-4 text-white" />
                  </Link>
                </motion.div>
                <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }} transition={{ duration: 0.16, ease: SMOOTH_EASE }}>
                  <Link
                    to="/help/contact"
                    className="w-full inline-flex items-center justify-center px-5 h-12 rounded-xl border border-[#E5E5EA] dark:border-white/[0.12] bg-[#F7F7FA] dark:bg-white/[0.06] hover:bg-[#E5E5EA]/70 dark:hover:bg-white/[0.1] text-[#1C1C1E] dark:text-white text-[15px] font-medium transition-colors whitespace-nowrap"
                  >
                    Talk to Our Team
                  </Link>
                </motion.div>
              </div>
            </div>
          </ScrollReveal>
        </section>
      </main>

      <Footer />

      <ScrollToTopButton />
      <MobileTabBar active="" />
    </div>
  );
}
