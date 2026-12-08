import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import { HAIRLINE_CATALOG, type HairlineFigureEntry } from '../hairline/hairlineCatalog';
import { ScrollReveal } from './ScrollMotion';

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

type TopicId = 'all' | 'storefront' | 'catalog' | 'reach' | 'workspace' | 'security';

interface TopicGroup {
  id: Exclude<TopicId, 'all'>;
  number: string;
  label: string;
  title: string;
  description: string;
  items: Array<{
    figureId: string;
    title: string;
    description: string;
  }>;
}

const TOPIC_GROUPS: TopicGroup[] = [
  {
    id: 'storefront',
    number: '01',
    label: 'Storefront',
    title: 'Storefront Design & Visual Builder',
    description: 'Craft a crisp, mobile-ready business page with structured blocks and instant previews.',
    items: [
      {
        figureId: 'phone',
        title: 'Mobile-First Storefront Layers',
        description: 'Built from the ground up to load fast and feel native on every customer phone.',
      },
      {
        figureId: 'riffle',
        title: '50+ Industry Templates',
        description: 'Switch between café, salon, clinic, auto, and retail layouts without losing your content.',
      },
      {
        figureId: 'exploded',
        title: 'Visual Section Editor',
        description: 'Reorder your cover, menu, gallery, and reviews layer by layer with zero code.',
      },
      {
        figureId: 'format',
        title: 'Balanced Typography & Spacing',
        description: 'Headings, prices, and business hours align automatically across every screen width.',
      },
      {
        figureId: 'loupe',
        title: 'Pixel-Accurate Live Preview',
        description: 'Inspect every button, image crop, and price tag before publishing changes live.',
      },
      {
        figureId: 'stack',
        title: 'Modular Page Blocks',
        description: 'Stack menus, promos, location maps, and announcements in the exact order customers expect.',
      },
      {
        figureId: 'elevator',
        title: 'Smooth Section Navigation',
        description: 'Jump visitors straight to menus, hours, gallery, or reviews with clean tab navigation.',
      },
    ],
  },
  {
    id: 'catalog',
    number: '02',
    label: 'Catalog & Orders',
    title: 'Catalogs, Menus & Direct Orders',
    description: 'Turn browsers into buyers with clear pricing, visual galleries, and frictionless WhatsApp inquiries.',
    items: [
      {
        figureId: 'basket',
        title: 'Instant WhatsApp Cart & Checkout',
        description: 'Customers tap items and send a structured order summary straight to your WhatsApp.',
      },
      {
        figureId: 'turntable',
        title: 'Featured Product Showcase',
        description: 'Highlight signature dishes, hero packages, and seasonal offers right at the top.',
      },
      {
        figureId: 'rail',
        title: 'Retail & Collection Browsing',
        description: 'Organize apparel, gift hampers, and store inventory into clean scannable shelves.',
      },
      {
        figureId: 'sieve',
        title: 'Smart Menu & Category Filters',
        description: 'Let visitors narrow down services, veg/non-veg menus, or price ranges in one tap.',
      },
      {
        figureId: 'slow',
        title: 'Order Queue & Prep Pacing',
        description: 'Manage peak-hour demand smoothly with clear turnaround times and availability notes.',
      },
      {
        figureId: 'drawer',
        title: 'Organized Media & Asset Library',
        description: 'Keep product photos, menus, logos, and banners neatly filed for quick reuse.',
      },
    ],
  },
  {
    id: 'reach',
    number: '03',
    label: 'Reach & QR',
    title: 'Customer Reach, Links & Counter QR',
    description: 'Connect every online profile and walk-in counter directly to your live Linkos page.',
    items: [
      {
        figureId: 'hub',
        title: 'One Link & Counter QR Standee',
        description: 'Unite WhatsApp, phone calls, Google Maps, and printable table QR codes in one hub.',
      },
      {
        figureId: 'dish',
        title: 'Local SEO & Map Discovery',
        description: 'Structured metadata helps nearby customers find your storefront on Google Search and Maps.',
      },
      {
        figureId: 'router',
        title: 'Custom Domains & Edge Delivery',
        description: 'Connect your own .com or .in domain with automatic SSL and rapid global loading.',
      },
      {
        figureId: 'patch',
        title: 'WhatsApp, UPI & Action Routing',
        description: 'Route each button cleanly to WhatsApp chat, direct calls, UPI links, or booking forms.',
      },
      {
        figureId: 'plug',
        title: 'Zero-Setup Integrations',
        description: 'Link Instagram, Google Reviews, and payment tools without touching a single line of code.',
      },
      {
        figureId: 'relay',
        title: 'Instant Customer Notifications',
        description: 'Keep leads moving with immediate inquiry confirmations and support follow-ups.',
      },
      {
        figureId: 'settle',
        title: 'Clean Business Directory Presence',
        description: 'Present hours, services, and verified details in a format customers trust immediately.',
      },
    ],
  },
  {
    id: 'workspace',
    number: '04',
    label: 'Analytics & Editing',
    title: 'Live Analytics, Workspace & Publishing',
    description: 'Track what converts and keep your page updated from anywhere in seconds.',
    items: [
      {
        figureId: 'plot',
        title: 'Live Traffic & Click Analytics',
        description: 'Measure page views, WhatsApp taps, call clicks, and QR scans across 7d, 30d, and all-time.',
      },
      {
        figureId: 'terrain',
        title: 'Audience & Demand Insights',
        description: 'Spot your busiest days and highest-converting offerings at a glance.',
      },
      {
        figureId: 'phosphor',
        title: 'Real-Time Activity Pulse',
        description: 'Monitor live storefront impressions and incoming customer actions as they happen.',
      },
      {
        figureId: 'laptop',
        title: 'Desktop Management Workspace',
        description: 'Manage multiple websites, templates, and analytics side by side on wide screens.',
      },
      {
        figureId: 'keyboard',
        title: 'Fast Inline Content Editing',
        description: 'Update daily specials, prices, or contact numbers quickly with instant saving.',
      },
      {
        figureId: 'branches',
        title: 'Draft & Publish Control',
        description: 'Prepare seasonal promos in draft mode and switch them live whenever you are ready.',
      },
      {
        figureId: 'rebuild',
        title: 'Instant Live Updates',
        description: 'Changes go live immediately across your URL and every printed QR standee.',
      },
      {
        figureId: 'query',
        title: 'Built-In Help & Lead Support',
        description: 'Answer common customer questions and capture support tickets cleanly.',
      },
    ],
  },
  {
    id: 'security',
    number: '05',
    label: 'Security & Cloud',
    title: 'Hosting, Security & Reliability',
    description: 'Dependable cloud infrastructure and role-based access keeping every merchant account protected.',
    items: [
      {
        figureId: 'vault',
        title: 'Encrypted Accounts & Billing',
        description: 'Protected sign-in, secure credentials, and transparent subscription management.',
      },
      {
        figureId: 'padlock',
        title: 'Role-Based Access Control',
        description: 'Separate owner, team, and administrator permissions with verified access checks.',
      },
      {
        figureId: 'lockers',
        title: 'Isolated Storefront Workspaces',
        description: 'Every business account keeps its own pages, leads, and assets cleanly separated.',
      },
      {
        figureId: 'cabinet',
        title: 'Managed Cloud Infrastructure',
        description: 'Always-on hosting backed by PostgreSQL persistence with zero server maintenance.',
      },
      {
        figureId: 'terminal',
        title: 'Domain & Activity Audit Logs',
        description: 'Clear operational visibility across custom domains, publishes, and account changes.',
      },
    ],
  },
];

const CATALOG_BY_ID: Record<string, HairlineFigureEntry> = Object.fromEntries(
  HAIRLINE_CATALOG.map((entry) => [entry.id, entry])
);

export const TopicCapabilitiesGrid: React.FC = () => {
  const [activeTopic, setActiveTopic] = useState<TopicId>('all');

  const visibleGroups = useMemo(
    () => (activeTopic === 'all' ? TOPIC_GROUPS : TOPIC_GROUPS.filter((g) => g.id === activeTopic)),
    [activeTopic]
  );

  return (
    <section id="capabilities" className="bg-white border-y border-[#E5E5EA] overflow-x-clip">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-16">
        <ScrollReveal distance={44}>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="max-w-2xl">
              <h2 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] leading-[1.14] text-[#111827] text-balance">
                Everything inside Linkos, organized by topic
              </h2>
              <p className="mt-2 text-[15px] text-[#6B7280] leading-[1.5]">
                33 built-in storefront, ordering, QR, analytics, and security capabilities working together in one fast platform.
              </p>
            </div>

            <div className="overflow-x-auto pb-1 lg:pb-0 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <SegmentedControl
                label="Filter capabilities by topic"
                size="sm"
                value={activeTopic}
                onChange={(val) => setActiveTopic(val as TopicId)}
              >
                <SegmentedControlItem value="all" label="All Topics (33)" />
                {TOPIC_GROUPS.map((group) => (
                  <SegmentedControlItem key={group.id} value={group.id} label={group.label} />
                ))}
              </SegmentedControl>
            </div>
          </div>
        </ScrollReveal>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTopic}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: SMOOTH_EASE }}
            className="mt-10 space-y-12"
          >
            {visibleGroups.map((group) => (
              <div key={group.id} className="pt-8 first:pt-0 border-t first:border-t-0 border-[#E5E5EA]">
                <ScrollReveal direction="left" distance={48}>
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-6">
                    <div>
                      <h3 className="text-[20px] sm:text-[22px] font-bold tracking-[-0.02em] text-[#111827]">
                        <span className="font-mono text-[14px] font-semibold text-[#007AFF] mr-2">
                          {group.number}.
                        </span>
                        {group.title}
                      </h3>
                      <p className="mt-1 text-[14px] text-[#6B7280] leading-[1.45] max-w-2xl">
                        {group.description}
                      </p>
                    </div>
                    <span className="text-[13px] font-medium text-[#6B7280] tabular-nums shrink-0">
                      {group.items.length} capabilities
                    </span>
                  </div>
                </ScrollReveal>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {group.items.map((item, idx) => {
                    const entry = CATALOG_BY_ID[item.figureId];
                    if (!entry) return null;
                    const Figure = entry.Component;
                    const col = idx % 3;
                    const cardDirection = col === 0 ? 'left' : col === 2 ? 'right' : undefined;
                    return (
                      <ScrollReveal
                        key={item.figureId}
                        direction={cardDirection}
                        delay={col * 0.06}
                        distance={42}
                        className="h-full"
                      >
                        <motion.article
                          whileHover={{ y: -3 }}
                          transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                          className="h-full rounded-2xl border border-[#E5E5EA] bg-white overflow-hidden flex flex-col hover:border-[#C7C7CC] hover:shadow-[0_12px_28px_-14px_rgba(17,24,39,0.14)] transition-[border-color,box-shadow]"
                        >
                          <div className="px-4 pt-4 pb-2 hairline-surface-white bg-white">
                            <Figure
                              intensity={0.6}
                              play
                              theme="light"
                              label={item.title}
                              className="w-full select-none"
                            />
                          </div>
                          <div className="px-5 pt-3.5 pb-5 border-t border-[#E5E5EA] flex-1 bg-[#FAFAFC]">
                            <h4 className="text-[15px] font-semibold tracking-[-0.01em] text-[#111827]">
                              {item.title}
                            </h4>
                            <p className="mt-1 text-[13px] text-[#6B7280] leading-[1.5]">
                              {item.description}
                            </p>
                          </div>
                        </motion.article>
                      </ScrollReveal>
                    );
                  })}
                </div>
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
};
