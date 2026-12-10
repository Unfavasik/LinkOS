import { PublicNavbar } from '../components/common/PublicNavbar';
import { LinkosBrand } from '../components/common/LinkOsLogo';
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  BookOpen,
  FileText,
  Wrench,
  Lightbulb,
  Play,
  HelpCircle,
  ChevronRight,
  Crown,
  Home as HomeIcon,
} from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import {
  RESOURCE_CATEGORIES,
  POPULAR_RESOURCES,
  type ResourceChip,
} from '../data/resources';
import { loadPublishedGuides } from '../lib/guides';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { SeoHead } from '../components/common/SeoHead';
import { IosIcon, type IosIconColor } from '../components/common/IosIcon';
import { HairlineAccent } from '../components/hairline/HairlineAccent';
import { ScrollProgressBar, ScrollReveal } from '../components/landing/ScrollMotion';
import { StorageService } from '../lib/storage';
import { normalizePlanTier } from '../lib/planLimits';
import useSWR from 'swr';

const CHIP_LIST: ResourceChip[] = ['All', 'Guides', 'Templates', 'Tools', 'Business Tips'];

const ICONS: Record<string, React.ElementType> = {
  book: BookOpen,
  file: FileText,
  wrench: Wrench,
  bulb: Lightbulb,
  play: Play,
  help: HelpCircle,
};

const ICON_COLORS: Record<string, IosIconColor> = {
  book: 'blue',
  file: 'purple',
  wrench: 'teal',
  bulb: 'orange',
  play: 'red',
  help: 'green',
};

export const ResourcesPage: React.FC = () => {
  const [chip, setChip] = useState<ResourceChip>('All');
  const [query, setQuery] = useState('');

  const { data: guides } = useSWR('published-guides', loadPublishedGuides, { fallbackData: [] });
  const guideCount = guides?.length ?? 0;
  const tipCount = guides?.filter((g) => g.tag === 'Business Tip').length ?? 0;

  const categories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RESOURCE_CATEGORIES.filter((c) => {
      const matchesChip = chip === 'All' || c.chips.includes(chip) || c.chips.includes('All');
      const matchesQuery =
        !q || c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q);
      return matchesChip && matchesQuery;
    }).map((c) => {
      if (c.id === 'guides' && guideCount > 0)
        return { ...c, meta: `${guideCount} article${guideCount === 1 ? '' : 's'}` };
      if (c.id === 'tips' && tipCount > 0)
        return { ...c, meta: `${tipCount} article${tipCount === 1 ? '' : 's'}` };
      return c;
    });
  }, [chip, query, guideCount, tipCount]);

  const popular = useMemo(() => {
    const q = query.trim().toLowerCase();
    return POPULAR_RESOURCES.filter((r) => !q || r.title.toLowerCase().includes(q));
  }, [query]);

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] pb-20 overflow-x-clip">
      <ScrollProgressBar />
      <SeoHead
        title="Resources — Guides, Templates & Tools | Linkos"
        description="Guides, tutorials, templates and tools to get the most out of Linkos. Everything you need in one place."
      />

      <PublicNavbar />

      {/* Light iOS hero */}
      <section className="bg-white border-b border-[#E5E5EA]">
        <div className="max-w-2xl md:max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-7">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px]">
            <Link to="/" className="text-[#007AFF] hover:underline font-medium">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" aria-hidden="true" />
            <span className="text-[#1C1C1E] font-medium">Resources</span>
          </nav>

          <div className="mt-4 flex items-center justify-between gap-6">
            <ScrollReveal direction="left" distance={44} amount={0.12} className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6B7280]">
                Guides, playbooks &amp; tools
              </span>
              <h1 className="mt-1.5 text-[28px] sm:text-[32px] leading-[1.15] font-bold tracking-[-0.02em] text-[#111827] text-balance">
                Resources to Help You Grow
              </h1>
              <p className="mt-2 text-[15px] leading-[1.45] text-[#3C3C43]">
                Guides, tutorials, templates and tools to get the most out of Linkos. Everything you need in one place.
              </p>
            </ScrollReveal>
            <ScrollReveal direction="right" distance={44} delay={0.08} amount={0.12} className="hidden sm:block w-44 shrink-0">
              <HairlineAccent
                figure="drawer"
                surface="white"
                label="Interactive resource library drawer"
                className="w-full"
              />
            </ScrollReveal>
          </div>

          {/* Search */}
          <div className="relative mt-5">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#8E8E93]" aria-hidden="true" />
            <input
              id="res-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search guides, templates, tools..."
              aria-label="Search guides, templates, tools"
              className="w-full h-12 pl-11 pr-4 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition"
            />
          </div>

          {/* Astryx segmented category filter */}
          <div className="mt-4 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <SegmentedControl
              label="Filter resources"
              size="sm"
              value={chip}
              onChange={(val) => setChip(val as ResourceChip)}
            >
              {CHIP_LIST.map((c) => (
                <SegmentedControlItem key={c} value={c} label={c} />
              ))}
            </SegmentedControl>
          </div>
        </div>
      </section>

      <main className="max-w-2xl md:max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-8">
        {/* Category cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5">
          {categories.map((c, idx) => {
            const Icon = ICONS[c.icon];
            const color = ICON_COLORS[c.icon] ?? 'blue';
            const dir = idx % 3 === 0 ? 'left' : idx % 3 === 2 ? 'right' : 'down';
            return (
              <ScrollReveal key={c.id} direction={dir} distance={36} delay={(idx % 3) * 0.05} amount={0.12} className="h-full">
                <Link
                  to={c.href}
                  className="h-full rounded-2xl border border-[#E5E5EA] bg-white p-4 flex flex-col hover:border-[#007AFF]/40 transition-colors"
                >
                  <IosIcon icon={Icon} color={color} size="feature" />
                  <h3 className="mt-3 text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E] leading-snug">{c.title}</h3>
                  <p className="mt-1 text-[13px] leading-[1.45] text-[#6B7280] flex-1">{c.description}</p>
                  <span className="mt-3 flex items-center justify-between">
                    <span className="text-[12px] font-medium text-[#007AFF]">{c.meta}</span>
                    <ChevronRight className="w-4 h-4 text-[#C7C7CC]" aria-hidden="true" />
                  </span>
                </Link>
              </ScrollReveal>
            );
          })}
        </div>

        {categories.length === 0 && (
          <ScrollReveal direction="down" distance={28} amount={0.12}>
            <div className="rounded-2xl border border-[#E5E5EA] bg-white py-10 px-4 text-center">
              <p className="text-[14px] text-[#6B7280]">No resources match your search.</p>
              <div className="mt-3 flex justify-center">
                <Button
                  variant="secondary"
                  size="sm"
                  label="Reset search"
                  onClick={() => {
                    setQuery('');
                    setChip('All');
                  }}
                />
              </div>
            </div>
          </ScrollReveal>
        )}

        {/* Plan card — show Pro Active instead of Go Pro for existing Pro subscribers */}
        {(() => {
          const isProUser = normalizePlanTier(StorageService.getActiveUser()?.plan) === 'pro';
          return (
            <ScrollReveal direction="left" distance={36} amount={0.12}>
              <Link
                to="/pricing"
                className="mt-5 rounded-2xl border border-[#E5E5EA] bg-white p-4 flex items-center gap-3.5 hover:border-[#007AFF]/40 transition-colors"
              >
                <IosIcon icon={Crown} color={isProUser ? 'green' : 'orange'} size="feature" />
                <span className="flex-1 min-w-0">
                  <span className="block text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                    {isProUser ? 'Pro Plan · Active' : 'Go Pro'}
                  </span>
                  <span className="block text-[13px] leading-[1.45] text-[#6B7280]">
                    {isProUser
                      ? 'All premium templates, guides, and Pro benefits are unlocked on your account.'
                      : 'Get access to premium templates, advanced guides and exclusive resources.'}
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0" aria-hidden="true" />
              </Link>
            </ScrollReveal>
          );
        })()}

        {/* Popular Resources */}
        <ScrollReveal direction="down" distance={32} amount={0.1} margin="0px 0px 0px 0px">
          <div className="mt-7 flex items-center justify-between">
            <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Popular Resources</h2>
            <Link to="/resources" className="text-[14px] font-medium text-[#007AFF] hover:text-[#0066D6]">
              View All
            </Link>
          </div>

          <ul className="mt-3 rounded-2xl border border-[#E5E5EA] bg-white overflow-hidden divide-y divide-[#E5E5EA]">
            {popular.map((r) => (
              <li key={r.slug}>
                <Link to={`/resources/${r.slug}`} className="px-4 py-3.5 flex items-center gap-3 hover:bg-[#F2F2F7]/60 transition-colors group">
                  <img
                    src={r.thumb}
                    alt=""
                    aria-hidden="true"
                    className="w-12 h-12 rounded-xl object-cover shrink-0 border border-[#E5E5EA]"
                  />
                  <span className="flex-1 min-w-0">
                    <span className="block text-[15px] font-semibold text-[#1C1C1E] leading-snug group-hover:text-[#007AFF] transition-colors">
                      {r.title}
                    </span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[#6B7280]">
                      <span className="font-medium text-[#3C3C43]">{r.tag}</span>
                      <span aria-hidden="true">·</span>
                      <span>{r.meta}</span>
                    </span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>

          {popular.length === 0 && (
            <p className="text-center text-[14px] text-[#6B7280] py-6">No articles match your search.</p>
          )}
        </ScrollReveal>

        <p className="mt-6 flex items-center justify-center gap-1.5 text-[12px] text-[#6B7280]">
          <HomeIcon className="w-3.5 h-3.5" aria-hidden="true" />
          <LinkosBrand tone="dark" /> — Smart Business Pages
        </p>
      </main>

      <MobileTabBar active="Resources" />
    </div>
  );
};
