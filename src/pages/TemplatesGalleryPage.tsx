import { PublicNavbar } from '../components/common/PublicNavbar';
import { MobileTabBar } from '../components/common/MobileTabBar';
import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  Heart,
  Eye,
  ArrowRight,
  Flame,
  Crown,
  Play,
  Wand2,
  Smartphone,
  Globe,
  Rocket,
  Utensils,
  Briefcase,
  Scissors,
  Dumbbell,
  GraduationCap,
  HeartPulse,
  Palette,
  PartyPopper,
  LayoutGrid,
  ChevronDown,
} from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { TEMPLATES, PageTemplate, TemplateCategory, getTemplateById } from '../data/templates';
import { authDrawer } from '../lib/authDrawerStore';
import { useTemplateOverrides, mergeTemplate, isProTemplate, templatePromoBadge, sortTemplatesByAdminOrder } from '../lib/templateService';
import { ProCornerRibbon, PromoTagBadge } from '../components/templates/TemplateBadges';
import { ProPaywallModal } from '../components/templates/ProPaywallModal';
import { StorageService } from '../lib/storage';
import { formatAccountHandle } from '../lib/accountUsername';
import { fetchSavedTemplates, toggleSavedTemplate, type SavedTemplate } from '../lib/savedTemplates';
import { iosToast } from '../lib/iosToastStore';
import { TemplateApplyWizard } from '../components/templates/TemplateApplyWizard';
import { SeoHead } from '../components/common/SeoHead';
import { IosIcon, type IosIconColor } from '../components/common/IosIcon';
import { coverFor } from '../data/templateCovers';
import { HairlineAccent } from '../components/hairline/HairlineAccent';
import { ScrollProgressBar, ScrollReveal } from '../components/landing/ScrollMotion';
import useSWR from 'swr';
import type { Profile } from '../types';
import { hasAuthenticatedTemplateUser, templateSetupPath } from '../lib/templateAuth';
import { usePlanEntitlements } from '../lib/planLimits';
import { fetchMyWebsites } from '../lib/websites';

const CATEGORY_PILLS: { label: string; icon: React.ElementType; match: TemplateCategory | 'All' }[] = [
  { label: 'All', icon: LayoutGrid, match: 'All' },
  { label: 'Business', icon: Briefcase, match: 'Business' },
  { label: 'Food & Beverage', icon: Utensils, match: 'Food & Cafe' },
  { label: 'Beauty & Salon', icon: Scissors, match: 'Beauty & Spa' },
  { label: 'Fitness & Gym', icon: Dumbbell, match: 'Fitness' },
  { label: 'Education', icon: GraduationCap, match: 'Education' },
  { label: 'Healthcare', icon: HeartPulse, match: 'Health' },
  { label: 'Portfolio', icon: Palette, match: 'Creative' },
  { label: 'Events', icon: PartyPopper, match: 'Events' },
];

const CATEGORY_ICONS: Partial<Record<TemplateCategory, React.ElementType>> = {
  'Food & Cafe': Utensils,
  Business: Briefcase,
  'Beauty & Spa': Scissors,
  Fitness: Dumbbell,
  Education: GraduationCap,
  Health: HeartPulse,
  Creative: Palette,
  Events: PartyPopper,
};

const FEATURE_CHIPS: Array<{ icon: React.ElementType; color: IosIconColor; title: string; sub: string }> = [
  { icon: Wand2, color: 'purple', title: 'Customizable', sub: 'Edit sections visually' },
  { icon: Smartphone, color: 'blue', title: 'Mobile Ready', sub: 'Built for phone screens' },
  { icon: Globe, color: 'green', title: 'SEO Ready', sub: 'Structured for search' },
  { icon: Rocket, color: 'orange', title: 'Fast Launch', sub: 'Publish in minutes' },
];

export const TemplatesGalleryPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | TemplateCategory>('All');
  const [tierFilter, setTierFilter] = useState<'all' | 'free' | 'pro'>('all');
  const [showAllCategories, setShowAllCategories] = useState(false);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const setupId = searchParams.get('setup');
  const wizardTemplate = useMemo(
    () => (setupId ? getTemplateById(setupId) ?? null : null),
    [setupId],
  );
  const setWizardTemplate = (tpl: PageTemplate | null) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (tpl) next.set('setup', tpl.id);
      else next.delete('setup');
      return next;
    });
  };
  const [userProfile, setUserProfile] = useState<Profile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [savedRows, setSavedRows] = useState<SavedTemplate[]>([]);
  React.useEffect(() => {
    StorageService.getCurrentUserProfile()
      .then(setUserProfile)
      .catch(() => {})
      .finally(() => setProfileLoaded(true));
    const user = StorageService.getActiveUser();
    if (user) {
      fetchSavedTemplates(user.id)
        .then(setSavedRows)
        .catch(() => {});
    }
  }, []);
  const savedIds = useMemo(() => new Set(savedRows.map((row) => row.template_id)), [savedRows]);
  const [paywall, setPaywall] = useState<{ name: string; id: string } | null>(null);
  const { data: overrides } = useTemplateOverrides();
  const { data: myWebsites = [] } = useSWR('my-websites', fetchMyWebsites);
  const usedTemplateIds = useMemo(() => new Set(myWebsites.map((s) => s.template_id)), [myWebsites]);
  const { entitlements } = usePlanEntitlements(
    userProfile?.plan || StorageService.getActiveUser()?.plan
  );

  const handleToggleSave = async (t: PageTemplate) => {
    const user = StorageService.getActiveUser();
    if (!user) {
      authDrawer.open({ redirectTo: '/templates' });
      return;
    }
    const userName =
      userProfile?.business_name ||
      formatAccountHandle({
        accountUsername: userProfile?.account_username || user.username,
        pageUsername: userProfile?.username,
        fallback: 'Linkos Member',
      });
    try {
      await toggleSavedTemplate(user.id, userName, t.id, t.name);
      setSavedRows(await fetchSavedTemplates(user.id));
    } catch (err) {
      iosToast.error(
        'Could Not Save Template',
        err instanceof Error ? err.message : 'Please try again.',
      );
    }
  };

  const handleUse = async (t: PageTemplate) => {
    if (!(await hasAuthenticatedTemplateUser())) {
      authDrawer.open({ redirectTo: templateSetupPath(t.id) });
      return;
    }
    if (!usedTemplateIds.has(t.id) && isProTemplate(t) && !entitlements.canUsePremiumTemplates) {
      setPaywall({ name: t.name, id: t.id });
      return;
    }
    navigate(templateSetupPath(t.id));
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = sortTemplatesByAdminOrder(
      TEMPLATES
        .filter((t) => overrides?.[t.id]?.is_active !== false)
        .map((t) => mergeTemplate(t, overrides?.[t.id])),
      overrides,
    );
    return list.filter((t) => {
      const matchesCategory = category === 'All' || t.category === category;
      const pro = isProTemplate(t);
      const matchesTier =
        tierFilter === 'all' || (tierFilter === 'pro' ? pro : !pro);
      const matchesSearch =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q));
      return matchesCategory && matchesTier && matchesSearch;
    });
  }, [search, category, tierFilter, overrides]);

  const popular = useMemo(() => filtered.slice(0, 8), [filtered]);

  const proTemplates = useMemo(
    () => filtered.filter((t) => isProTemplate(t)),
    [filtered]
  );

  const visiblePills = showAllCategories ? CATEGORY_PILLS : CATEGORY_PILLS.slice(0, 6);
  const collage = ['/images/cafe/cover.webp', '/images/cards/office.webp', '/images/cards/portfolio.webp'];
  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setTierFilter('all');
  };

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] selection:bg-[#007AFF] selection:text-white overflow-x-clip">
      <SeoHead
        title="50+ Free Business Page Templates — Linkos"
        description="Browse 50+ full-stack business page templates. Pick a design, modify it with your content and publish your live page in minutes."
      />

      <PublicNavbar />
      <ScrollProgressBar />

      <main className="pb-28 md:pb-16">
        {/* Hero */}
        <section className="border-b border-[#E5E5EA] bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 md:py-14 md:flex md:items-center md:gap-12">
            <ScrollReveal direction="left" distance={48} className="md:max-w-xl">
              <p className="text-[13px] font-medium text-[#6B7280]">50+ business templates</p>
              <h1 className="mt-2 text-[28px] md:text-[38px] font-bold tracking-[-0.02em] leading-[1.12] text-[#111827] text-balance">
                Ready-to-Launch Websites for Every Business
              </h1>
              <p className="mt-3 text-[15px] text-[#3C3C43] leading-[1.45] max-w-md text-pretty">
                Pick a template tailored to your industry, swap in your details, and publish directly from your phone or desktop.
              </p>
              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <a
                  href="#popular"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-6 text-[15px] font-semibold text-white transition-colors"
                >
                  Browse Templates <ArrowRight className="w-4 h-4 text-white" />
                </a>
                <Link
                  to="/features"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 px-6 text-[15px] font-medium text-[#1C1C1E] transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  How It Works
                </Link>
              </div>

              {/* Feature rows */}
              <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3">
                {FEATURE_CHIPS.map(({ icon, color, title, sub }) => (
                  <div key={title} className="rounded-2xl border border-[#E5E5EA] bg-[#F9F9FB] p-3">
                    <IosIcon icon={icon} color={color} size="compact" />
                    <p className="mt-2.5 text-[13px] font-semibold leading-tight text-[#1C1C1E]">{title}</p>
                    <p className="text-[12px] text-[#6B7280] mt-0.5 leading-snug">{sub}</p>
                  </div>
                ))}
              </div>
            </ScrollReveal>

            {/* Template collage — desktop only */}
            <ScrollReveal direction="right" distance={52} delay={0.08} className="hidden md:block relative flex-1 h-[360px]">
              <div className="relative w-full h-full" aria-hidden="true">
                <div className="absolute top-6 right-40 w-64 rounded-2xl overflow-hidden border border-[#E5E5EA] bg-white -rotate-6">
                  <img src={collage[1]} alt="" className="w-full h-40 object-cover" loading="lazy" />
                </div>
                <div className="absolute top-0 right-4 w-80 rounded-2xl overflow-hidden border border-[#E5E5EA] bg-white rotate-2 z-10">
                  <img src={collage[0]} alt="" className="w-full h-52 object-cover" loading="lazy" />
                  <div className="bg-white px-4 py-3 border-t border-[#E5E5EA]">
                    <p className="text-[15px] font-semibold text-[#1C1C1E]">Modern Café</p>
                    <p className="text-[12px] text-[#6B7280]">Menu, hours, and WhatsApp ordering</p>
                  </div>
                </div>
                <div className="absolute bottom-0 right-24 w-64 rounded-2xl overflow-hidden border border-[#E5E5EA] bg-white rotate-6">
                  <img src={collage[2]} alt="" className="w-full h-36 object-cover" loading="lazy" />
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* Search + tier segmented control + category filters */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-xl">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8E8E93]" />
              <input
                id="tpl-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search templates..."
                className="w-full h-11 pl-10 pr-9 rounded-full border border-[#E5E5EA] dark:border-white/[0.10] bg-white dark:bg-[#141416] text-[14px] text-[#1C1C1E] dark:text-white placeholder:text-[#8E8E93] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF] transition-colors"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8E8E93] hover:text-[#1C1C1E] dark:hover:text-white"
                >
                  ×
                </button>
              )}
            </div>

            <div
              role="tablist"
              aria-label="Filter templates by plan tier"
              className="shrink-0 inline-flex items-center gap-1 rounded-full border border-[#E5E5EA] dark:border-white/[0.10] bg-white dark:bg-[#141416] p-1 self-start sm:self-auto"
            >
              {([
                { value: 'all', label: 'All Plans' },
                { value: 'free', label: 'Free' },
                { value: 'pro', label: 'Premium' },
              ] as const).map((item) => {
                const active = tierFilter === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTierFilter(item.value)}
                    className={`h-8 px-3.5 rounded-full text-[13px] font-semibold transition-colors whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
                      active
                        ? item.value === 'pro'
                          ? 'bg-[#FF9500] text-white shadow-2xs'
                          : 'bg-[#111827] dark:bg-white text-white dark:text-[#0A0A0A] shadow-2xs'
                        : 'text-[#6B7280] dark:text-[#8E8E93] hover:text-[#111827] dark:hover:text-white hover:bg-[#F2F2F7] dark:hover:bg-white/[0.08]'
                    }`}
                  >
                    {item.value === 'pro' && <Crown className="w-3.5 h-3.5" aria-hidden="true" />}
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {visiblePills.map(({ label, icon: Icon, match }) => {
              const active = category === match;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setCategory(match)}
                  aria-pressed={active}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[13.5px] font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#111827] dark:bg-white border-[#111827] dark:border-white text-white dark:text-[#0A0A0A]'
                      : 'bg-white dark:bg-[#141416] border-[#E5E5EA] dark:border-white/[0.09] text-[#1C1C1E] dark:text-[#A1A1AA] hover:border-[#C7C7CC] dark:hover:border-white/[0.18] dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setShowAllCategories((v) => !v)}
              aria-expanded={showAllCategories}
              className="shrink-0 inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-[13.5px] font-medium border border-[#E5E5EA] dark:border-white/[0.09] bg-white dark:bg-[#141416] text-[#3C3C43] dark:text-[#A1A1AA] hover:border-[#C7C7CC] dark:hover:border-white/[0.18] dark:hover:text-white transition-colors cursor-pointer"
            >
              {showAllCategories ? 'Less' : 'More'}
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showAllCategories ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </section>

        {/* Popular Templates */}
        <section id="popular" className="max-w-7xl mx-auto px-4 sm:px-6 mt-8 scroll-mt-20">
          <ScrollReveal distance={34}>
            <div className="flex items-end justify-between gap-4">
              <div className="flex items-center gap-3">
                <IosIcon icon={Flame} color="orange" size="row" />
                <div>
                  <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[#111827]">Popular Templates</h2>
                  <p className="text-[13px] text-[#6B7280]">Most used templates across Linkos</p>
                </div>
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="shrink-0 inline-flex items-center gap-1 text-[14px] font-semibold text-[#007AFF] hover:text-[#0066D6] transition-colors"
              >
                View All <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </ScrollReveal>

          {filtered.length === 0 ? (
            <ScrollReveal distance={34}>
              <div className="py-12 px-4 text-center rounded-2xl border border-[#E5E5EA] bg-white mt-4">
                <HairlineAccent
                  figure="riffle"
                  surface="white"
                  label="Interactive template card tray"
                  className="mx-auto max-w-[200px]"
                />
                <p className="mt-3 text-[15px] font-semibold text-[#1C1C1E]">
                  No templates match your current filters
                </p>
                <p className="mt-1 text-[13px] text-[#6B7280]">
                  Try clearing the search term or switching back to all plan tiers.
                </p>
                <div className="mt-4 flex justify-center">
                  <Button variant="secondary" size="sm" label="Reset filters" onClick={resetFilters} />
                </div>
              </div>
            </ScrollReveal>
          ) : (
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {popular.map((template, idx) => (
                <ScrollReveal
                  key={template.id}
                  direction={idx % 4 === 0 ? 'left' : idx % 4 === 3 ? 'right' : undefined}
                  delay={(idx % 4) * 0.055}
                  distance={40}
                  className="h-full"
                >
                  <TemplateCard
                    template={template}
                    badge={templatePromoBadge(template) || undefined}
                    inUse={usedTemplateIds.has(template.id)}
                    liked={savedIds.has(template.id)}
                    onToggleSave={() => void handleToggleSave(template)}
                    onUse={() => handleUse(template)}
                  />
                </ScrollReveal>
              ))}
            </div>
          )}
        </section>

        {/* Dedicated Pro / Premium Templates Section */}
        {tierFilter !== 'free' && proTemplates.length > 0 && (
          <section id="premium-templates" className="max-w-7xl mx-auto px-4 sm:px-6 mt-10 scroll-mt-20">
            <ScrollReveal distance={34}>
              <div className="flex items-end justify-between gap-4">
                <div className="flex items-center gap-3">
                  <IosIcon icon={Crown} color="orange" size="row" />
                  <div>
                    <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[#111827]">
                      Pro &amp; Premium Templates{' '}
                      <span className="text-[#6B7280] font-medium text-[14px] tabular-nums">({proTemplates.length})</span>
                    </h2>
                    <p className="text-[13px] text-[#6B7280]">
                      Included automatically with Starter &amp; Pro plans
                    </p>
                  </div>
                </div>
                {tierFilter !== 'pro' && (
                  <button
                    type="button"
                    onClick={() => setTierFilter('pro')}
                    className="shrink-0 inline-flex items-center gap-1 text-[14px] font-semibold text-[#D97706] hover:text-[#B45309] transition-colors"
                  >
                    Only Premium <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </ScrollReveal>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {proTemplates.map((template, idx) => (
                <ScrollReveal
                  key={`pro-${template.id}`}
                  direction={idx % 4 === 0 ? 'left' : idx % 4 === 3 ? 'right' : undefined}
                  delay={(idx % 4) * 0.05}
                  distance={38}
                  className="h-full"
                >
                  <TemplateCard
                    template={template}
                    badge={templatePromoBadge(template) || undefined}
                    inUse={usedTemplateIds.has(template.id)}
                    liked={savedIds.has(template.id)}
                    onToggleSave={() => void handleToggleSave(template)}
                    onUse={() => handleUse(template)}
                  />
                </ScrollReveal>
              ))}
            </div>
          </section>
        )}

        {/* All templates when searching / filtering */}
        {(search || category !== 'All' || tierFilter !== 'all') && filtered.length > 0 && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-10">
            <ScrollReveal distance={32}>
              <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[#111827]">
                All Results <span className="text-[#6B7280] font-medium text-[15px] tabular-nums">({filtered.length})</span>
              </h2>
            </ScrollReveal>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {filtered.map((template, idx) => (
                <ScrollReveal
                  key={template.id}
                  direction={idx % 4 === 0 ? 'left' : idx % 4 === 3 ? 'right' : undefined}
                  delay={(idx % 4) * 0.05}
                  distance={38}
                  className="h-full"
                >
                  <TemplateCard
                    template={template}
                    badge={templatePromoBadge(template) || undefined}
                    inUse={usedTemplateIds.has(template.id)}
                    liked={savedIds.has(template.id)}
                    onToggleSave={() => void handleToggleSave(template)}
                    onUse={() => handleUse(template)}
                  />
                </ScrollReveal>
              ))}
            </div>
          </section>
        )}

        {/* Premium template access */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-10">
          <ScrollReveal distance={36} amount={0.14} margin="0px 0px 0px 0px">
            <div className="rounded-2xl border border-[#E5E5EA] bg-white p-5 flex flex-col sm:flex-row sm:items-center gap-4">
              <IosIcon icon={Crown} color="orange" size="feature" />
              <div className="min-w-0 flex-1">
                <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Premium templates included with Starter & Pro</h3>
                <p className="text-[14px] text-[#6B7280] mt-0.5 leading-[1.45]">
                  Choose a paid plan for the complete template library and new design releases.
                </p>
              </div>
              <Link
                to="/pricing"
                className="shrink-0 inline-flex h-10 items-center justify-center gap-1.5 px-4 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[14px] font-semibold transition-colors"
              >
                View Plans <ArrowRight className="w-3.5 h-3.5 text-white" />
              </Link>
            </div>
          </ScrollReveal>
        </section>
      </main>

      <MobileTabBar active="Templates" />

      {wizardTemplate && profileLoaded && (
        <TemplateApplyWizard
          template={wizardTemplate}
          existingProfile={userProfile}
          websiteMode
          onWebsitePublished={(site) => {
            setWizardTemplate(null);
            navigate(`/dashboard/websites/${site.id}`);
          }}
          onClose={() => setWizardTemplate(null)}
          onPublished={() => setWizardTemplate(null)}
        />
      )}
      {paywall && (
        <ProPaywallModal
          templateName={paywall.name}
          templateId={paywall.id}
          onClose={() => setPaywall(null)}
        />
      )}
    </div>
  );
};

const TemplateCard: React.FC<{
  template: PageTemplate;
  badge?: string;
  inUse?: boolean;
  liked: boolean;
  onToggleSave: () => void;
  onUse: () => void;
}> = ({ template, badge, inUse, liked, onToggleSave, onUse }) => {
  const cover = template.cover_url || coverFor(template.id, template.category);
  const CategoryIcon = CATEGORY_ICONS[template.category] || LayoutGrid;

  return (
    <div className="group relative rounded-2xl border border-[#E5E5EA] dark:border-white/[0.09] bg-white dark:bg-[#141416] overflow-hidden transition-[border-color,transform] duration-200 hover:border-[#C7C7CC] dark:hover:border-white/[0.18] hover:-translate-y-0.5">
      {isProTemplate(template) && <ProCornerRibbon />}

      <div className="relative p-2 pb-0">
        <Link to={`/templates/detail/${template.id}`} className="block relative aspect-[16/10] rounded-xl bg-[#F2F2F7] dark:bg-[#1C1C1F] overflow-hidden">
          {cover ? (
            <img
              src={cover}
              alt={`${template.name} template`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full bg-[#F2F2F7] dark:bg-[#1C1C1F] flex items-center justify-center">
              <span className="text-2xl font-bold text-[#C7C7CC] dark:text-[#52525B]">{template.name.charAt(0)}</span>
            </div>
          )}
          {(badge || inUse) && (
            <div className="absolute top-2.5 left-2.5 right-20 z-10 pointer-events-none flex flex-wrap items-center gap-1.5">
              {inUse && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#1C1C1E]/90 text-white text-[10px] font-bold shadow-xs">
                  In Use
                </span>
              )}
              {badge && <PromoTagBadge badge={badge} />}
            </div>
          )}
        </Link>
        <button
          type="button"
          onClick={onToggleSave}
          aria-label={liked ? 'Remove from favorites' : 'Save to favorites'}
          aria-pressed={liked}
          className={`absolute bottom-2.5 right-4 z-10 w-8 h-8 rounded-full backdrop-blur-md border flex items-center justify-center transition-colors shadow-xs cursor-pointer ${
            liked
              ? 'bg-white border-white text-[#FF3B30]'
              : 'bg-black/45 border-white/20 text-white/95 hover:bg-black/65'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-[#FF3B30]' : ''}`} />
        </button>
      </div>
      <div className="p-3.5">
        <p className="flex items-center gap-1.5 text-[12px] font-medium text-[#6B7280] dark:text-[#8E8E93]">
          <CategoryIcon className="w-3.5 h-3.5" />
          {template.category}
        </p>
        <h3 className="mt-1 text-[15px] font-semibold tracking-[-0.015em] text-[#1C1C1E] dark:text-white truncate">{template.name}</h3>
        <p className="mt-1 text-[13px] text-[#6B7280] dark:text-[#8E8E93] leading-[1.45] line-clamp-2 min-h-[2.4em]">{template.description}</p>
        <div className="mt-3.5 grid grid-cols-2 gap-2">
          <Link
            to={`/templates/detail/${template.id}`}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#E5E5EA] dark:border-white/[0.10] bg-[#F2F2F7] dark:bg-white/[0.06] hover:bg-[#E5E5EA]/70 dark:hover:bg-white/[0.12] text-[#1C1C1E] dark:text-white text-[13px] font-medium transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            Preview
          </Link>
          <button
            type="button"
            onClick={onUse}
            className={`inline-flex h-9 items-center justify-center rounded-xl text-[13px] font-semibold transition-colors cursor-pointer ${
              inUse
                ? 'bg-[#F2F2F7] dark:bg-white/[0.06] hover:bg-[#E5E5EA] dark:hover:bg-white/[0.12] text-[#1C1C1E] dark:text-white border border-[#D1D1D6] dark:border-white/[0.12]'
                : 'bg-[#007AFF] hover:bg-[#0066D6] text-white'
            }`}
          >
            {inUse ? 'Already Used' : 'Use Template'}
          </button>
        </div>
      </div>
    </div>
  );
};
