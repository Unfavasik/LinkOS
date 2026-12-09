import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ChevronRight,
  Filter,
  Globe,
  MapPin,
  MousePointerClick,
} from 'lucide-react';
import {
  GlassCapabilityVisual,
  getCapabilityIcon,
  isInteractivePreview,
} from '../ui/GlassCapabilityVisual';
import { SpotlightCard } from '../ui/inspira';
import { IosIcon } from '../common/IosIcon';
import { ScrollReveal } from './ScrollMotion';

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const SPRING_SNAPPY = { type: 'spring' as const, stiffness: 420, damping: 34 };

interface ShowcaseMode {
  figureId: string;
  title: string;
  summary: string;
  outcome: string;
  detail: string;
}

const STOREFRONT_MODES: ShowcaseMode[] = [
  {
    figureId: 'phone',
    title: 'Mobile-First Storefront Layers',
    summary: 'Native-speed tabs for menus, hours, and reviews.',
    outcome: 'Instant load on 4G mobile data',
    detail:
      'Opens cleanly over mobile data so customers browse menus, photos, and directions without pinch-zooming or waiting.',
  },
  {
    figureId: 'riffle',
    title: '50+ Industry Templates',
    summary: 'Switch café, salon, or showroom themes in one click.',
    outcome: 'Switch layouts without losing content',
    detail:
      'Move effortlessly between industry-crafted themes while keeping every item price, photo, and link completely intact.',
  },
  {
    figureId: 'exploded',
    title: 'Visual Section Editor',
    summary: 'Reorder and toggle page blocks with zero code.',
    outcome: 'Zero-code storefront control',
    detail:
      'Turn daily specials, photo galleries, reviews, and map blocks on or off in real time right from your browser.',
  },
];

const WORKSPACE_MODES: ShowcaseMode[] = [
  {
    figureId: 'plot',
    title: 'Live Traffic & QR Analytics',
    summary: 'Measure views, WhatsApp taps, and counter QR scans.',
    outcome: 'Actionable 7D & 30D conversion stats',
    detail:
      'See which dishes, services, and QR touchpoints bring the most real inquiries across 7-day and 30-day windows.',
  },
  {
    figureId: 'branches',
    title: 'Draft & Publish Control',
    summary: 'Prepare seasonal promos and push live in one tap.',
    outcome: 'Instant sync across every printed QR',
    detail:
      'Update prices or launch festive menus quietly in draft—every shared link and table QR reflects edits within a second.',
  },
  {
    figureId: 'vault',
    title: 'Managed Cloud & Security',
    summary: 'Isolated shop workspaces with always-on hosting.',
    outcome: 'Encrypted accounts & role permissions',
    detail:
      'Backed by resilient cloud infrastructure, clean team permissions, and strict per-business data isolation.',
  },
];

const COMMERCE_SUBFEATURES = [
  {
    icon: Filter,
    color: 'blue' as const,
    title: 'Smart Category Filters',
    description:
      'Help diners and salon clients narrow veg/non-veg items, treatments, or price tiers in a single tap.',
  },
  {
    icon: Globe,
    color: 'indigo' as const,
    title: 'Custom Domains & SSL',
    description:
      'Connect your own .com or .in domain with fast edge delivery and automatic HTTPS certificates.',
  },
  {
    icon: MapPin,
    color: 'green' as const,
    title: 'Local SEO & Google Maps',
    description:
      'Structured business hours, verified reviews, and one-tap directions built to rank locally.',
  },
];

const CHAPTER_ANCHORS = [
  { id: 'chapter-storefront', num: '01', label: 'Storefront Studio' },
  { id: 'chapter-commerce', num: '02', label: 'Orders & Counter QR' },
  { id: 'chapter-workspace', num: '03', label: 'Analytics & Cloud' },
];

export const TopicCapabilitiesGrid: React.FC = () => {
  const [storefrontIndex, setStorefrontIndex] = useState(0);
  const [workspaceIndex, setWorkspaceIndex] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  const activeStorefront = STOREFRONT_MODES[storefrontIndex] ?? STOREFRONT_MODES[0];
  const activeWorkspace = WORKSPACE_MODES[workspaceIndex] ?? WORKSPACE_MODES[0];

  const scrollToChapter = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({
        behavior: shouldReduceMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  };

  return (
    <section id="capabilities" className="bg-white border-y border-[#E5E5EA] overflow-x-clip">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* ══════════════════════════════════════════════════════════════════
            OPENING KEYNOTE HEADER — Confident, spacious, zero clutter
           ══════════════════════════════════════════════════════════════════ */}
        <div className="pt-16 pb-12 lg:pt-24 lg:pb-16">
          <ScrollReveal distance={28}>
            <div className="max-w-3xl">
              <p className="text-[13px] font-semibold tracking-[-0.01em] text-[#007AFF]">
                The Linkos Platform
              </p>
              <h2 className="mt-3 text-[32px] sm:text-[42px] lg:text-[48px] font-bold tracking-[-0.034em] leading-[1.06] text-[#111827] text-balance">
                Built to run your storefront, from first tap to repeat order.
              </h2>
              <p className="mt-4 text-[16px] sm:text-[17px] text-[#3C3C43] leading-[1.58] max-w-2xl text-pretty">
                Three focused systems working together—mobile storefront design, zero-commission WhatsApp commerce, and live business analytics. Try the live previews right below.
              </p>

              {/* Minimal Editorial Chapter Jump Bar */}
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-[13.5px]">
                {CHAPTER_ANCHORS.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => scrollToChapter(ch.id)}
                    className="group inline-flex items-center gap-2 font-semibold text-[#3C3C43] hover:text-[#007AFF] transition-colors"
                  >
                    <span className="font-mono text-[11.5px] text-[#007AFF] tabular-nums">
                      {ch.num}
                    </span>
                    <span>{ch.label}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#8E8E93] group-hover:text-[#007AFF] group-hover:translate-x-0.5 transition-all" />
                  </button>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </div>

        {/* ══════════════════════════════════════════════════════════════════
            CHAPTER 01 — STOREFRONT STUDIO (Editorial Left · Live Stage Right)
           ══════════════════════════════════════════════════════════════════ */}
        <div
          id="chapter-storefront"
          className="scroll-mt-24 py-14 lg:py-20 border-t border-[#1C1C1E]/8"
        >
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Editorial Story + 3 Focused Modes (Top on Mobile, Left on Desktop) */}
            <ScrollReveal distance={26} className="lg:col-span-5 order-1">
              <p className="font-mono text-[12px] font-semibold text-[#007AFF] tabular-nums">
                01 · Storefront Studio
              </p>
              <h3 className="mt-2.5 text-[26px] sm:text-[32px] font-bold tracking-[-0.028em] leading-[1.12] text-[#111827] text-balance">
                A storefront that feels native on every phone.
              </h3>
              <p className="mt-3 text-[15px] text-[#3C3C43] leading-[1.58]">
                Replace sluggish PDFs and messy links with a crisp business page structured for fast browsing, instant theme switching, and effortless block editing.
              </p>

              {/* 3 Focused Interactive Mode Selectors */}
              <div className="mt-7 ios-glass-card !rounded-[20px] p-2 space-y-1">
                {STOREFRONT_MODES.map((mode, idx) => {
                  const isActive = idx === storefrontIndex;
                  const { icon, color } = getCapabilityIcon(mode.figureId);
                  return (
                    <button
                      key={mode.figureId}
                      type="button"
                      onClick={() => setStorefrontIndex(idx)}
                      className="group relative w-full text-left rounded-[14px] px-3.5 py-3 flex items-start gap-3 transition-colors"
                    >
                      {isActive && (
                        <motion.span
                          layoutId="chapter-storefront-active"
                          transition={shouldReduceMotion ? { duration: 0.1 } : SPRING_SNAPPY}
                          className="ios-glass-row-active absolute inset-0 rounded-[14px]"
                          aria-hidden="true"
                        />
                      )}
                      <div className="relative z-10 shrink-0 mt-0.5">
                        <IosIcon icon={icon} color={color} size="compact" />
                      </div>
                      <div className="relative z-10 min-w-0 flex-1">
                        <p
                          className={`text-[14px] font-semibold tracking-[-0.012em] transition-colors ${
                            isActive
                              ? 'text-[#007AFF]'
                              : 'text-[#1C1C1E] group-hover:text-[#111827]'
                          }`}
                        >
                          {mode.title}
                        </p>
                        <p className="mt-0.5 text-[12.5px] text-[#6B7280] leading-[1.45]">
                          {mode.summary}
                        </p>
                      </div>
                      <ArrowRight
                        className={`relative z-10 w-4 h-4 mt-1 shrink-0 transition-all ${
                          isActive
                            ? 'text-[#007AFF] opacity-100 translate-x-0'
                            : 'text-[#8E8E93] opacity-0 -translate-x-1 group-hover:opacity-60 group-hover:translate-x-0'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Clean Unboxed Proof Strip */}
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] font-medium text-[#6B7280] tabular-nums">
                <span>
                  <strong className="text-[#111827] font-semibold">&lt; 1s</strong> load on 4G
                </span>
                <span aria-hidden="true" className="text-[#C7C7CC]">·</span>
                <span>
                  <strong className="text-[#111827] font-semibold">50+</strong> templates
                </span>
                <span aria-hidden="true" className="text-[#C7C7CC]">·</span>
                <span>
                  <strong className="text-[#111827] font-semibold">Zero</strong> code needed
                </span>
              </div>
            </ScrollReveal>

            {/* Interactive iOS Glass Stage (Below Story on Mobile, Right on Desktop) */}
            <ScrollReveal distance={26} delay={0.06} className="lg:col-span-7 order-2">
              <div className="ios-glass-stage-shell rounded-[28px] overflow-hidden flex flex-col">
                <div className="px-5 sm:px-6 py-3.5 border-b border-white/85 bg-white/70 flex items-center justify-between gap-3 text-[12px]">
                  <span className="font-semibold text-[#1C1C1E] truncate">
                    {activeStorefront.title}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#007AFF] shrink-0">
                    <MousePointerClick className="w-3.5 h-3.5" />
                    <span>Interactive · tap inside</span>
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeStorefront.figureId}
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: 6 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.985, y: -6 }}
                    transition={{ duration: 0.24, ease: SMOOTH_EASE }}
                  >
                    <GlassCapabilityVisual
                      figureId={activeStorefront.figureId}
                      size="stage"
                      interactive
                    />
                  </motion.div>
                </AnimatePresence>

                <div className="px-5 sm:px-6 py-4 border-t border-white/85 bg-white/82 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-[12px] font-semibold text-[#007AFF]">
                      {activeStorefront.outcome}
                    </p>
                    <p className="mt-0.5 text-[13.5px] text-[#3C3C43] leading-[1.5]">
                      {activeStorefront.detail}
                    </p>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════
            CHAPTER 02 — COMMERCE & COUNTER QR (Dual Flagship Bento)
           ══════════════════════════════════════════════════════════════════ */}
        <div
          id="chapter-commerce"
          className="scroll-mt-24 py-14 lg:py-20 border-t border-[#1C1C1E]/8"
        >
          <ScrollReveal distance={24}>
            <div className="max-w-2xl">
              <p className="font-mono text-[12px] font-semibold text-[#007AFF] tabular-nums">
                02 · Orders & Counter Reach
              </p>
              <h3 className="mt-2.5 text-[26px] sm:text-[34px] font-bold tracking-[-0.028em] leading-[1.12] text-[#111827] text-balance">
                Turn browsers and walk-in tables into direct WhatsApp orders.
              </h3>
              <p className="mt-3 text-[15px] text-[#3C3C43] leading-[1.58]">
                Keep 100% of every order. Customers build a cart from your live menu or scan a printed counter standee—no middlemen, no app downloads, and no menu reprinting.
              </p>
            </div>
          </ScrollReveal>

          {/* Dual Interactive Flagship Showcases */}
          <div className="mt-9 grid lg:grid-cols-2 gap-6 items-stretch">
            {/* Flagship A: Interactive WhatsApp Cart */}
            <ScrollReveal distance={24} className="flex">
              <SpotlightCard
                spotColor="rgba(52, 199, 89, 0.10)"
                className="ios-glass-stage-shell w-full rounded-[28px] overflow-hidden"
              >
                <div className="h-full flex flex-col">
                  <div className="px-5 sm:px-6 py-3.5 border-b border-white/85 bg-white/70 flex items-center justify-between gap-3 text-[12px]">
                    <span className="font-semibold text-[#1C1C1E]">Direct WhatsApp Cart</span>
                    <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#007AFF]">
                      <MousePointerClick className="w-3.5 h-3.5" />
                      <span>Adjust quantities</span>
                    </span>
                  </div>
                  <GlassCapabilityVisual
                    figureId="basket"
                    size="stage"
                    interactive
                    className="flex-1"
                  />
                  <div className="px-5 sm:px-6 py-5 border-t border-white/85 bg-white/84">
                    <p className="text-[12px] font-semibold text-[#248A3D]">
                      0% marketplace commission
                    </p>
                    <h4 className="mt-1 text-[19px] font-bold tracking-[-0.018em] text-[#111827]">
                      Structured orders straight to your counter
                    </h4>
                    <p className="mt-1.5 text-[13.5px] text-[#3C3C43] leading-[1.55]">
                      Customers pick dishes or packages from your live catalog and send a clean, pre-filled order message straight to WhatsApp.
                    </p>
                  </div>
                </div>
              </SpotlightCard>
            </ScrollReveal>

            {/* Flagship B: Interactive Counter QR Standee */}
            <ScrollReveal distance={24} delay={0.07} className="flex">
              <SpotlightCard
                spotColor="rgba(0, 122, 255, 0.10)"
                className="ios-glass-stage-shell w-full rounded-[28px] overflow-hidden"
              >
                <div className="h-full flex flex-col">
                  <div className="px-5 sm:px-6 py-3.5 border-b border-white/85 bg-white/70 flex items-center justify-between gap-3 text-[12px]">
                    <span className="font-semibold text-[#1C1C1E]">One Link & Counter QR</span>
                    <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#007AFF]">
                      <MousePointerClick className="w-3.5 h-3.5" />
                      <span>Tap to copy link</span>
                    </span>
                  </div>
                  <GlassCapabilityVisual
                    figureId="hub"
                    size="stage"
                    interactive
                    className="flex-1"
                  />
                  <div className="px-5 sm:px-6 py-5 border-t border-white/85 bg-white/84">
                    <p className="text-[12px] font-semibold text-[#007AFF]">
                      Print-ready PNG & table standee
                    </p>
                    <h4 className="mt-1 text-[19px] font-bold tracking-[-0.018em] text-[#111827]">
                      One permanent QR that stays always current
                    </h4>
                    <p className="mt-1.5 text-[13.5px] text-[#3C3C43] leading-[1.55]">
                      Put your branded QR on reception desks and tables—update prices or specials anytime without reprinting a single card.
                    </p>
                  </div>
                </div>
              </SpotlightCard>
            </ScrollReveal>
          </div>

          {/* Crisp 3-Column Supporting Editorial Strip (Linear/Stripe style — zero card bloat) */}
          <div className="mt-10 pt-8 border-t border-[#1C1C1E]/8 grid sm:grid-cols-3 gap-6 lg:gap-8">
            {COMMERCE_SUBFEATURES.map(({ icon, color, title, description }) => (
              <div key={title} className="flex items-start gap-3">
                <div className="mt-0.5 shrink-0">
                  <IosIcon icon={icon} color={color} size="compact" />
                </div>
                <div>
                  <h4 className="text-[14.5px] font-semibold tracking-[-0.012em] text-[#111827]">
                    {title}
                  </h4>
                  <p className="mt-1 text-[13.5px] text-[#6B7280] leading-[1.55]">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════
            CHAPTER 03 — ANALYTICS, PUBLISHING & CLOUD (Stage Left · Story Right)
           ══════════════════════════════════════════════════════════════════ */}
        <div
          id="chapter-workspace"
          className="scroll-mt-24 py-14 lg:py-20 border-t border-[#1C1C1E]/8"
        >
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Interactive iOS Glass Stage (Below Story on Mobile, Left on Desktop) */}
            <ScrollReveal distance={26} className="lg:col-span-7 order-2 lg:order-1">
              <div className="ios-glass-stage-shell rounded-[28px] overflow-hidden flex flex-col">
                <div className="px-5 sm:px-6 py-3.5 border-b border-white/85 bg-white/70 flex items-center justify-between gap-3 text-[12px]">
                  <span className="font-semibold text-[#1C1C1E] truncate">
                    {activeWorkspace.title}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11.5px] font-semibold shrink-0 ${
                      isInteractivePreview(activeWorkspace.figureId)
                        ? 'text-[#007AFF]'
                        : 'text-[#6B7280]'
                    }`}
                  >
                    {isInteractivePreview(activeWorkspace.figureId) && (
                      <MousePointerClick className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {isInteractivePreview(activeWorkspace.figureId)
                        ? 'Interactive · tap inside'
                        : 'Live iOS Glass preview'}
                    </span>
                  </span>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeWorkspace.figureId}
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: 6 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.985, y: -6 }}
                    transition={{ duration: 0.24, ease: SMOOTH_EASE }}
                  >
                    <GlassCapabilityVisual
                      figureId={activeWorkspace.figureId}
                      size="stage"
                      interactive
                    />
                  </motion.div>
                </AnimatePresence>

                <div className="px-5 sm:px-6 py-4 border-t border-white/85 bg-white/82">
                  <p className="text-[12px] font-semibold text-[#007AFF]">
                    {activeWorkspace.outcome}
                  </p>
                  <p className="mt-0.5 text-[13.5px] text-[#3C3C43] leading-[1.5]">
                    {activeWorkspace.detail}
                  </p>
                </div>
              </div>
            </ScrollReveal>

            {/* Editorial Story + 3 Focused Modes (Top on Mobile, Right on Desktop) */}
            <ScrollReveal distance={26} delay={0.06} className="lg:col-span-5 order-1 lg:order-2">
              <p className="font-mono text-[12px] font-semibold text-[#007AFF] tabular-nums">
                03 · Workspace & Cloud
              </p>
              <h3 className="mt-2.5 text-[26px] sm:text-[32px] font-bold tracking-[-0.028em] leading-[1.12] text-[#111827] text-balance">
                See what converts. Update prices from your phone.
              </h3>
              <p className="mt-3 text-[15px] text-[#3C3C43] leading-[1.58]">
                Track every storefront visit, call click, and counter QR scan in real time—backed by isolated workspaces and always-on managed hosting.
              </p>

              <div className="mt-7 ios-glass-card !rounded-[20px] p-2 space-y-1">
                {WORKSPACE_MODES.map((mode, idx) => {
                  const isActive = idx === workspaceIndex;
                  const { icon, color } = getCapabilityIcon(mode.figureId);
                  return (
                    <button
                      key={mode.figureId}
                      type="button"
                      onClick={() => setWorkspaceIndex(idx)}
                      className="group relative w-full text-left rounded-[14px] px-3.5 py-3 flex items-start gap-3 transition-colors"
                    >
                      {isActive && (
                        <motion.span
                          layoutId="chapter-workspace-active"
                          transition={shouldReduceMotion ? { duration: 0.1 } : SPRING_SNAPPY}
                          className="ios-glass-row-active absolute inset-0 rounded-[14px]"
                          aria-hidden="true"
                        />
                      )}
                      <div className="relative z-10 shrink-0 mt-0.5">
                        <IosIcon icon={icon} color={color} size="compact" />
                      </div>
                      <div className="relative z-10 min-w-0 flex-1">
                        <p
                          className={`text-[14px] font-semibold tracking-[-0.012em] transition-colors ${
                            isActive
                              ? 'text-[#007AFF]'
                              : 'text-[#1C1C1E] group-hover:text-[#111827]'
                          }`}
                        >
                          {mode.title}
                        </p>
                        <p className="mt-0.5 text-[12.5px] text-[#6B7280] leading-[1.45]">
                          {mode.summary}
                        </p>
                      </div>
                      <ArrowRight
                        className={`relative z-10 w-4 h-4 mt-1 shrink-0 transition-all ${
                          isActive
                            ? 'text-[#007AFF] opacity-100 translate-x-0'
                            : 'text-[#8E8E93] opacity-0 -translate-x-1 group-hover:opacity-60 group-hover:translate-x-0'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] font-medium text-[#6B7280] tabular-nums">
                <span>
                  <strong className="text-[#111827] font-semibold">7D / 30D</strong> live metrics
                </span>
                <span aria-hidden="true" className="text-[#C7C7CC]">·</span>
                <span>
                  <strong className="text-[#111827] font-semibold">1-tap</strong> draft to live
                </span>
                <span aria-hidden="true" className="text-[#C7C7CC]">·</span>
                <span>
                  <strong className="text-[#111827] font-semibold">99.9%</strong> managed uptime
                </span>
              </div>
            </ScrollReveal>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════
            CLOSING PLATFORM INDEX BAR — Clean path to all 33 tools on /features
           ══════════════════════════════════════════════════════════════════ */}
        <div className="pb-16 lg:pb-24 pt-2">
          <ScrollReveal distance={22}>
            <div className="ios-glass-stage-shell rounded-[24px] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-[12.5px] font-semibold text-[#007AFF]">
                  Complete Platform Directory
                </p>
                <h3 className="mt-1.5 text-[21px] sm:text-[24px] font-bold tracking-[-0.022em] text-[#111827]">
                  And 25+ more tools built for local businesses.
                </h3>
                <p className="mt-2 text-[13.5px] text-[#6B7280] leading-[1.55]">
                  Storefront Design · Catalogs &amp; Queues · Counter QR &amp; SEO · Analytics &amp; Quick Edits · Security &amp; Audit Logs
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  to="/features"
                  className="bg-[#007AFF] text-white inline-flex items-center gap-2 px-5 py-3 rounded-xl text-[14px] font-semibold transition-all whitespace-nowrap"
                >
                  Explore all 33 features
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/templates"
                  className="ios-glass-pill inline-flex items-center gap-1.5 px-4 py-3 !rounded-xl text-[14px] font-semibold text-[#1C1C1E] hover:text-[#007AFF] whitespace-nowrap"
                >
                  View templates
                </Link>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
};
