import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import {
  ArrowRight,
  ChevronRight,
  Filter,
  Globe,
  MapPin,
  QrCode,
} from 'lucide-react';
import {
  GlassCapabilityVisual,
  getCapabilityIcon,
} from '../ui/GlassCapabilityVisual';
import {
  KEYNOTE_EASE,
  KeynoteReveal,
  SpotlightSurface,
} from './MotionPrimitives';

interface ShowcaseMode {
  figureId: string;
  title: string;
  summary: string;
  outcome: string;
  detail: string;
}

const STUDIO_MODES: ShowcaseMode[] = [
  {
    figureId: 'phone',
    title: 'Mobile-first storefront',
    summary: 'Instant tabs for menus, hours, and reviews.',
    outcome: 'Under 1s load on 4G',
    detail:
      'Opens cleanly on mobile data so customers browse menus, photos, and directions without pinch-zooming.',
  },
  {
    figureId: 'riffle',
    title: '50+ industry templates',
    summary: 'Switch layouts without losing any content.',
    outcome: 'One-click theme switching',
    detail:
      'Move between café, salon, workshop, and showroom themes while keeping every item price and photo intact.',
  },
  {
    figureId: 'plot',
    title: 'Live traffic & QR analytics',
    summary: 'Track views, WhatsApp taps, and QR scans.',
    outcome: '7D & 30D conversion data',
    detail:
      'See which dishes, services, and table standees bring real customer inquiries every week.',
  },
  {
    figureId: 'branches',
    title: 'Draft & instant publish',
    summary: 'Stage updates safely and publish in one tap.',
    outcome: 'Always-fresh printed QR',
    detail:
      'Edit prices or add festive specials in draft—every shared link and table QR updates within a second.',
  },
];

const COMMERCE_SUBFEATURES = [
  {
    icon: Filter,
    title: 'Smart category filters',
    description:
      'Let diners and clients filter veg/non-veg dishes, services, or price tiers in one tap.',
  },
  {
    icon: Globe,
    title: 'Custom domains & SSL',
    description:
      'Connect your own .com or .in domain with global edge delivery and automatic HTTPS.',
  },
  {
    icon: MapPin,
    title: 'Local SEO & Google Maps',
    description:
      'Structured hours, reviews, and one-tap directions built to show up locally.',
  },
];

export const TopicCapabilitiesGrid: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const shouldReduceMotion = useReducedMotion();
  const standeeRef = useRef<HTMLDivElement>(null);
  const activeMode = STUDIO_MODES[activeIndex] ?? STUDIO_MODES[0];

  // Subtle hardware optical scale & parallax on the machined QR standee photo
  const { scrollYProgress: standeeScroll } = useScroll({
    target: standeeRef,
    offset: ['start end', 'end start'],
  });
  const standeeScale = useTransform(standeeScroll, [0, 0.5, 1], [1.08, 1.01, 1.06]);
  const standeeY = useTransform(standeeScroll, [0, 1], ['-4%', '4%']);

  return (
    <section
      id="capabilities"
      className="lk-kn-obsidian overflow-x-clip"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 lg:py-28">
        {/* Section Heading */}
        <KeynoteReveal>
          <div className="max-w-3xl">
            <h2 className="lk-kn-h2 text-[34px] sm:text-[46px] lg:text-[54px] text-balance">
              Built like hardware.{' '}
              <span className="text-[#86868B]">Ready for every counter.</span>
            </h2>
            <p className="mt-4 text-[16px] sm:text-[18px] text-[#A1A1A6] leading-[1.55] max-w-2xl text-pretty">
              Zero-commission WhatsApp ordering, permanent table QR standees, and real-time analytics—engineered to feel effortless from your phone.
            </p>
          </div>
        </KeynoteReveal>

        {/* Asymmetric 7 / 5 Flagship Bento */}
        <div className="mt-12 grid lg:grid-cols-12 gap-5 items-stretch">
          {/* Left 7-col: Interactive WhatsApp Cart with cursor specular sheen */}
          <KeynoteReveal className="lg:col-span-7 flex">
            <SpotlightSurface
              variant="dark"
              className="lk-kn-obsidian-card w-full flex flex-col"
            >
              <div className="relative z-10 px-6 pt-6 pb-2 flex items-start justify-between gap-4">
                <div>
                  <p className="text-[12px] font-medium text-[#30D158]">
                    0% commission ordering
                  </p>
                  <h3 className="lk-kn-h3 mt-1 text-[22px] sm:text-[26px] text-[#F5F5F7]">
                    Orders straight to WhatsApp.
                  </h3>
                  <p className="mt-1.5 text-[14px] text-[#A1A1A6] max-w-md leading-[1.5]">
                    Customers pick items from your live menu and send a structured cart message right to your counter.
                  </p>
                </div>
                <span className="hidden sm:inline-flex text-[11.5px] font-medium text-[#86868B] whitespace-nowrap pt-1">
                  Interactive
                </span>
              </div>

              <div className="relative z-10 mt-4 flex-1 flex items-center justify-center px-4 pb-6">
                <div className="w-full rounded-[20px] overflow-hidden border border-white/[0.06] bg-[#0B0B0D]">
                  <GlassCapabilityVisual
                    figureId="basket"
                    size="stage"
                    interactive
                    className="bg-transparent"
                  />
                </div>
              </div>
            </SpotlightSurface>
          </KeynoteReveal>

          {/* Right 5-col: Bespoke Machined Aluminum QR Standee with scroll optical depth */}
          <KeynoteReveal delay={0.08} className="lg:col-span-5 flex">
            <div
              ref={standeeRef}
              className="lk-kn-obsidian-card relative w-full min-h-[420px] flex flex-col justify-end overflow-hidden"
            >
              <motion.img
                src="/images/home/qr-standee.webp"
                alt="Minimalist matte black aluminum tabletop QR standee"
                style={shouldReduceMotion ? undefined : { scale: standeeScale, y: standeeY }}
                className="absolute inset-0 w-full h-full object-cover object-center will-change-transform"
              />
              <div className="lk-kn-standee-scrim absolute inset-0 pointer-events-none" />

              {/* Crisp white QR specimen badge — authentic scannable contrast */}
              <div className="relative z-10 m-6 mb-auto flex items-center justify-between">
                <span className="lk-kn-photo-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-medium">
                  <QrCode className="w-3.5 h-3.5 text-[#2997FF]" aria-hidden="true" />
                  Print-ready standee
                </span>
                <div
                  className="qr-light-surface w-11 h-11 rounded-xl bg-white p-2 shadow-lg flex items-center justify-center"
                  aria-hidden="true"
                >
                  <QrCode className="w-7 h-7 text-[#111113]" color="#111113" strokeWidth={1.75} />
                </div>
              </div>

              <div className="relative z-10 px-6 pb-6 pt-20">
                <p className="text-[12px] font-medium text-[#2997FF]">
                  One permanent link
                </p>
                <h3 className="lk-kn-h3 mt-1 text-[22px] sm:text-[24px] text-white">
                  Print once. Update forever.
                </h3>
                <p className="mt-1.5 text-[13.5px] text-[#D1D1D6] leading-[1.5]">
                  Change daily specials, prices, or store hours anytime—every table QR stays instantly current.
                </p>
              </div>
            </div>
          </KeynoteReveal>
        </div>

        {/* Interactive Studio & Analytics Stage */}
        <KeynoteReveal delay={0.04}>
          <SpotlightSurface
            variant="dark"
            id="chapter-storefront"
            className="scroll-mt-24 mt-5 lk-kn-obsidian-card"
          >
            <div className="relative z-10 grid lg:grid-cols-12 items-stretch">
              {/* Left Selector Column with shared-layout active slide */}
              <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-white/[0.08]">
                <div>
                  <p className="text-[12px] font-medium text-[#86868B]">
                    Platform studio
                  </p>
                  <h3 className="lk-kn-h3 mt-1.5 text-[24px] sm:text-[28px] text-[#F5F5F7]">
                    Every tool, one calm interface.
                  </h3>
                  <div className="mt-6 space-y-1.5" role="tablist" aria-label="Platform capabilities">
                    {STUDIO_MODES.map((mode, idx) => {
                      const isActive = idx === activeIndex;
                      const { icon: ModeIcon } = getCapabilityIcon(mode.figureId);
                      return (
                        <button
                          key={mode.figureId}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => setActiveIndex(idx)}
                          className="group relative w-full text-left rounded-2xl px-4 py-3.5 flex items-start gap-3 transition-colors cursor-pointer"
                        >
                          {isActive && (
                            <motion.span
                              layoutId="obsidian-studio-active"
                              transition={
                                shouldReduceMotion
                                  ? { duration: 0.1 }
                                  : { duration: 0.28, ease: KEYNOTE_EASE }
                              }
                              className="absolute inset-0 rounded-2xl bg-white/[0.08] border border-white/[0.12]"
                              aria-hidden="true"
                            />
                          )}
                          <ModeIcon
                            className={`relative z-10 mt-0.5 w-[18px] h-[18px] shrink-0 transition-colors ${
                              isActive ? 'text-[#2997FF]' : 'text-[#86868B]'
                            }`}
                            strokeWidth={1.6}
                            aria-hidden="true"
                          />
                          <div className="relative z-10 min-w-0 flex-1">
                            <p
                              className={`text-[14px] font-medium transition-colors ${
                                isActive ? 'text-white' : 'text-[#A1A1A6] group-hover:text-white'
                              }`}
                            >
                              {mode.title}
                            </p>
                            <p className="mt-0.5 text-[12.5px] text-[#86868B] leading-[1.4]">
                              {mode.summary}
                            </p>
                          </div>
                          <ChevronRight
                            className={`relative z-10 mt-1 w-4 h-4 shrink-0 transition-[opacity,transform] ${
                              isActive
                                ? 'text-[#2997FF] opacity-100 translate-x-0'
                                : 'text-[#86868B] opacity-0 -translate-x-1 group-hover:opacity-60 group-hover:translate-x-0'
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeMode.figureId}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: KEYNOTE_EASE }}
                    className="mt-6 pt-5 border-t border-white/[0.08]"
                  >
                    <p className="text-[12px] font-medium text-[#2997FF]">{activeMode.outcome}</p>
                    <p className="mt-1 text-[13.5px] text-[#A1A1A6] leading-[1.5]">
                      {activeMode.detail}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Right Interactive Preview Canvas */}
              <div className="lg:col-span-7 p-5 sm:p-8 flex items-center justify-center bg-[#0B0B0D]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeMode.figureId}
                    initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.985 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.99 }}
                    transition={{ duration: 0.24, ease: KEYNOTE_EASE }}
                    className="w-full rounded-2xl overflow-hidden border border-white/[0.06]"
                  >
                    <GlassCapabilityVisual
                      figureId={activeMode.figureId}
                      size="stage"
                      interactive
                    />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </SpotlightSurface>
        </KeynoteReveal>

        {/* Supporting Feature Row + Directory Link */}
        <div className="mt-12 pt-10 border-t border-white/[0.08] grid md:grid-cols-12 gap-8 items-end">
          <div className="md:col-span-8 grid sm:grid-cols-3 gap-6">
            {COMMERCE_SUBFEATURES.map(({ icon: SubIcon, title, description }, idx) => (
              <KeynoteReveal key={title} delay={idx * 0.06} distance={14}>
                <SubIcon
                  className="w-[18px] h-[18px] text-[#2997FF]"
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
                <h4 className="mt-3 text-[14px] font-medium text-white">{title}</h4>
                <p className="mt-1 text-[13px] text-[#86868B] leading-[1.5]">
                  {description}
                </p>
              </KeynoteReveal>
            ))}
          </div>

          <div className="md:col-span-4 md:text-right">
            <Link
              to="/features"
              className="group inline-flex items-center gap-1.5 text-[14px] font-medium text-[#2997FF] hover:text-[#5AC8FA] transition-colors"
            >
              <span>Explore all 33 features</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
