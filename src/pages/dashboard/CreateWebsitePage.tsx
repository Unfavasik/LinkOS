import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Eye,
  Globe,
  Heart,
  LayoutTemplate,
  Rocket,
  Search,
  X,
} from 'lucide-react';
import useSWR from 'swr';
import { TEMPLATES, TEMPLATE_CATEGORIES, type PageTemplate } from '../../data/templates';
import { fetchMyWebsites, isSlugAvailable, slugify, suggestSlugs } from '../../lib/websites';
import { StorageService } from '../../lib/storage';
import { formatAccountHandle } from '../../lib/accountUsername';
import { isProTemplate, mergeTemplate, sortTemplatesByAdminOrder, templatePromoBadge, useTemplateOverrides } from '../../lib/templateService';
import { fetchSavedTemplates, toggleSavedTemplate, type SavedTemplate } from '../../lib/savedTemplates';
import type { Profile } from '../../types';
import { TemplatePreview } from '../../components/templates/TemplatePreview';
import { ProCornerRibbon, PromoTagBadge } from '../../components/templates/TemplateBadges';
import { TemplateApplyWizard } from '../../components/templates/TemplateApplyWizard';
import { ProPaywallModal } from '../../components/templates/ProPaywallModal';
import { IosIcon } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { PlanFeatureLock } from '../../components/common/PlanUpgradeGate';
import { planDrawer } from '../../lib/planDrawerStore';
import { nextUpgradeTier, usePlanEntitlements } from '../../lib/planLimits';
import { displaySlugUrl } from '../../lib/siteConfig';
import { useSmartBack } from '../../hooks/useSmartBack';

export const CreateWebsitePage: React.FC = () => {
  const goBack = useSmartBack('/dashboard/websites');
  const [searchParams, setSearchParams] = useSearchParams();
  const autoLaunchedRef = useRef<string | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [view, setView] = useState<'all' | 'saved'>('all');
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [wizardTemplate, setWizardTemplate] = useState<PageTemplate | null>(null);
  const [paywallTemplate, setPaywallTemplate] = useState<PageTemplate | null>(null);
  const [userProfile, setUserProfile] = useState<Profile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [savedRows, setSavedRows] = useState<SavedTemplate[]>([]);
  const { data: overrides } = useTemplateOverrides();
  const { data: existingSites = [] } = useSWR('my-websites', fetchMyWebsites);
  const { entitlements } = usePlanEntitlements(
    userProfile || StorageService.getActiveUser(),
  );

  useEffect(() => {
    let alive = true;
    StorageService.getCurrentUserProfile()
      .then((p) => {
        if (alive) setUserProfile(p);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setProfileLoaded(true);
      });

    const activeUser = StorageService.getActiveUser();
    if (activeUser) {
      fetchSavedTemplates(activeUser.id)
        .then((rows) => {
          if (alive) setSavedRows(rows);
        })
        .catch(() => {});
    }

    return () => {
      alive = false;
    };
  }, []);

  const savedIds = useMemo(() => new Set(savedRows.map((row) => row.template_id)), [savedRows]);

  const handleToggleSave = async (template: PageTemplate) => {
    const user = StorageService.getActiveUser();
    if (!user) return;
    const userName =
      userProfile?.business_name ||
      formatAccountHandle({
        accountUsername: userProfile?.account_username || user.username,
        pageUsername: userProfile?.username,
        fallback: 'Linkos Member',
      });
    await toggleSavedTemplate(user.id, userName, template.id, template.name);
    setSavedRows(await fetchSavedTemplates(user.id));
  };

  const existingByTemplate = useMemo(
    () => new Map(existingSites.map((s) => [s.template_id, s])),
    [existingSites],
  );
  const atWebsiteLimit =
    entitlements.websiteLimit !== null && existingSites.length >= entitlements.websiteLimit;
  const upgradeTarget = nextUpgradeTier(entitlements.planId) || 'pro';

  const slugPreview = useMemo(() => (name.trim() ? slugify(name.trim()) : ''), [name]);
  const [slugTaken, setSlugTaken] = useState(false);
  const [checkingSlug, setCheckingSlug] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);

  useEffect(() => {
    const clean = name.trim();
    if (!clean || slugPreview.length < 4) {
      setSlugTaken(false);
      setSuggestions([]);
      setCheckingSlug(false);
      return;
    }
    let cancelled = false;
    setCheckingSlug(true);
    const timer = window.setTimeout(async () => {
      const available = await isSlugAvailable(slugPreview, {
        excludeProfileId: userProfile?.id,
      });
      if (cancelled) return;
      setSlugTaken(!available);
      if (!available) {
        const nextSuggestions = await suggestSlugs(clean, {
          excludeProfileId: userProfile?.id,
        });
        if (!cancelled) setSuggestions(nextSuggestions);
      } else {
        setSuggestions([]);
      }
      setCheckingSlug(false);
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [name, slugPreview, userProfile?.id]);

  // Same active template catalog & admin overrides as the Templates page
  const mergedTemplates = useMemo(
    () =>
      sortTemplatesByAdminOrder(
        TEMPLATES.filter((t) => overrides?.[t.id]?.is_active !== false).map((t) =>
          mergeTemplate(t, overrides?.[t.id]),
        ),
        overrides,
      ),
    [overrides],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base =
      view === 'saved'
        ? mergedTemplates.filter((t) => savedIds.has(t.id))
        : mergedTemplates;
    return base.filter((t) => {
      const matchesCategory = category === 'All' || t.category === category;
      const matchesQuery =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q));
      return matchesCategory && matchesQuery;
    });
  }, [mergedTemplates, query, category, view, savedIds]);

  const previewBusinessName = name.trim() || userProfile?.business_name || 'Your Business';
  const previewCategory = userProfile?.category || 'Business';

  const launchTemplate = (picked: PageTemplate) => {
    const alreadyUsed = existingByTemplate.has(picked.id);
    if (!alreadyUsed && atWebsiteLimit) {
      planDrawer.open({
        title: `You’ve reached your ${entitlements.planName} plan website limit`,
        description: `Your ${entitlements.planName} plan includes up to ${entitlements.websiteLimit} website${entitlements.websiteLimit === 1 ? '' : 's'}. Upgrade your plan to create more websites.`,
        currentPlan: entitlements.planId,
        requiredPlan: upgradeTarget === 'starter' ? 'starter' : 'pro',
        highlights: ['Up to 3 websites on Starter', 'Up to 5 websites on Pro', 'Instant publishing'],
        templateName: picked.name,
        templateId: picked.id,
        source: 'create-website-limit',
      });
      return;
    }
    if (!alreadyUsed && isProTemplate(picked) && !entitlements.canUsePremiumTemplates) {
      setPaywallTemplate(picked);
      return;
    }
    setError(null);
    setSelected(picked.id);
    setWizardTemplate(picked);
  };

  // Auto-open "Set up your website" wizard when redirected from template detail/preview
  useEffect(() => {
    const requestedId = searchParams.get('template');
    if (!requestedId || !profileLoaded || mergedTemplates.length === 0) return;
    if (autoLaunchedRef.current === requestedId) return;

    const picked = mergedTemplates.find((t) => t.id === requestedId);
    if (!picked) return;

    autoLaunchedRef.current = requestedId;
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('template');
    setSearchParams(nextParams, { replace: true });

    const alreadyUsed = existingByTemplate.has(picked.id);
    if (!alreadyUsed && atWebsiteLimit) {
      planDrawer.open({
        title: `You’ve reached your ${entitlements.planName} plan website limit`,
        description: `Your ${entitlements.planName} plan includes up to ${entitlements.websiteLimit} website${entitlements.websiteLimit === 1 ? '' : 's'}. Upgrade your plan to launch a website with ${picked.name}.`,
        currentPlan: entitlements.planId,
        requiredPlan: upgradeTarget === 'starter' ? 'starter' : 'pro',
        highlights: ['Up to 3 websites on Starter', 'Up to 5 websites on Pro', 'Instant publishing'],
        templateName: picked.name,
        templateId: picked.id,
        source: 'create-website-query-limit',
      });
      return;
    }
    if (!alreadyUsed && isProTemplate(picked) && !entitlements.canUsePremiumTemplates) {
      setPaywallTemplate(picked);
      return;
    }
    setError(null);
    setSelected(picked.id);
    setWizardTemplate(picked);
  }, [
    searchParams,
    setSearchParams,
    profileLoaded,
    mergedTemplates,
    existingByTemplate,
    atWebsiteLimit,
    upgradeTarget,
    entitlements.planName,
    entitlements.planId,
    entitlements.websiteLimit,
    entitlements.canUsePremiumTemplates,
  ]);

  const create = () => {
    if (!selected) return;
    const picked = mergedTemplates.find((t) => t.id === selected) ?? null;
    if (!picked) return;
    launchTemplate(picked);
  };

  const selectedTemplate = selected
    ? mergedTemplates.find((t) => t.id === selected) ?? null
    : null;

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto rounded-2xl bg-[#F2F2F7]">
      <button
        type="button"
        onClick={() => goBack()}
        className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#007AFF] hover:text-[#0066D6]"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <ScrollReveal direction="down" distance={26} amount={0.1} margin="0px 0px 0px 0px">
        <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-[#E5E5EA]">
          <div className="flex items-center gap-3.5">
            <IosIcon icon={Globe} color="teal" size="feature" />
            <div>
              <h1 className="text-[24px] sm:text-[26px] font-bold tracking-[-0.02em] leading-[1.15] text-[#111827]">
                Create New Website
              </h1>
              <p className="mt-0.5 text-[14px] text-[#6B7280] leading-[1.45]">
                {mergedTemplates.length} ready-made designs. Name your site, pick a template, and launch in one click.
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] p-1 self-start sm:self-center shrink-0">
            <button
              type="button"
              onClick={() => setView('all')}
              className={`px-3 py-1.5 rounded-lg text-[13px] font-semibold transition-colors ${
                view === 'all' ? 'bg-white text-[#1C1C1E] shadow-2xs' : 'text-[#6B7280] hover:text-[#1C1C1E]'
              }`}
            >
              All Templates
            </button>
            <button
              type="button"
              onClick={() => setView('saved')}
              className={`px-3 py-1.5 rounded-lg text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                view === 'saved' ? 'bg-white text-[#1C1C1E] shadow-2xs' : 'text-[#6B7280] hover:text-[#1C1C1E]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              Saved{savedRows.length > 0 ? ` (${savedRows.length})` : ''}
            </button>
          </div>
        </div>
      </ScrollReveal>

      {profileLoaded && atWebsiteLimit ? (
        <div className="mt-6">
          <PlanFeatureLock
            title={`You’ve reached your ${entitlements.planName} plan website limit`}
            description={`Your ${entitlements.planName} plan includes up to ${entitlements.websiteLimit} website${entitlements.websiteLimit === 1 ? '' : 's'} (${existingSites.length}/${entitlements.websiteLimit} used). Delete an existing site or upgrade to create more websites.`}
            currentPlan={entitlements.planId}
            requiredPlan={upgradeTarget}
            highlights={['Up to 3 websites on Starter', 'Up to 5 websites on Pro', 'Instant publishing']}
          />
        </div>
      ) : (
        <>
          <ScrollReveal direction="left" distance={30} delay={0.05} amount={0.1} margin="0px 0px 0px 0px">
            <div className="mt-5 rounded-2xl border border-[#E5E5EA] bg-white p-5">
              <label
                htmlFor="website-name"
                className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-[0.04em]"
              >
                Website Name
              </label>
              <input
                id="website-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. My Cafe, Anant Seat Covers, My Portfolio"
                className="mt-2 w-full h-11 rounded-xl border border-[#E5E5EA] px-3.5 text-[15px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF]"
              />
              <p className="mt-2 text-[13px] text-[#6B7280] flex flex-wrap items-center gap-x-2 gap-y-1">
                {slugPreview ? (
                  <>
                    <span>
                      Your URL will be{' '}
                      <span className="font-mono text-[#1C1C1E]">{displaySlugUrl(slugPreview)}</span>
                    </span>
                    {slugPreview.length < 4 ? (
                      <span className="text-[#FF9500] font-medium">Minimum 4 characters</span>
                    ) : checkingSlug ? (
                      <span className="text-[#8E8E93]">Checking…</span>
                    ) : !slugTaken ? (
                      <span className="inline-flex items-center gap-1 text-[#34C759] font-semibold">
                        <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                        Available
                      </span>
                    ) : null}
                  </>
                ) : (
                  <span>A unique random page address will be generated automatically — you can customize it next.</span>
                )}
              </p>
              {slugTaken && !checkingSlug && slugPreview.length >= 4 && (
                <div className="mt-3 rounded-xl border border-[#FF3B30]/30 bg-[#FF3B30]/5 p-3.5">
                  <p className="text-[13px] font-semibold text-[#FF3B30]">
                    {displaySlugUrl(slugPreview)} is already taken
                  </p>
                  <p className="mt-0.5 text-[13px] text-[#3C3C43]">Tap an available suggestion to use it:</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setName(s)}
                        className="rounded-lg border border-[#E5E5EA] bg-white px-3 py-1 font-mono text-[13px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                    {suggestions.length === 0 && (
                      <span className="text-[13px] text-[#6B7280]">Try a different name or add numbers.</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </ScrollReveal>

          {/* Search & Category Filter (matches TemplatesPage) */}
          <div className="mt-5 space-y-3">
            <div className="relative max-w-sm">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8E8E93]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search templates, styles, industries..."
                aria-label="Search templates"
                className="w-full h-10 rounded-xl border border-[#E5E5EA] bg-white pl-10 pr-8 text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/25 focus:border-[#007AFF]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-[#8E8E93] hover:text-[#1C1C1E]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 [scrollbar-width:none]">
              {['All', ...TEMPLATE_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`shrink-0 px-3.5 h-8 rounded-xl text-[13px] font-medium border transition-colors ${
                    category === cat
                      ? 'bg-[#007AFF] text-white border-[#007AFF]'
                      : 'bg-white text-[#3C3C43] border-[#E5E5EA] hover:bg-[#F2F2F7]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="mt-4 text-[13px] font-semibold text-[#FF3B30]">{error}</p>}

          {/* Live Template Grid (identical cards & live previews to TemplatesPage) */}
          {filtered.length === 0 ? (
            <div className="mt-5 py-16 text-center bg-white rounded-2xl border border-[#E5E5EA]">
              <div className="flex justify-center mb-3">
                <IosIcon icon={view === 'saved' ? Bookmark : LayoutTemplate} color="purple" size="feature" />
              </div>
              {view === 'saved' ? (
                <>
                  <p className="text-[15px] font-semibold text-[#1C1C1E]">No saved templates yet</p>
                  <p className="text-[13px] text-[#6B7280] mt-1">Tap the heart on any template to save it here.</p>
                </>
              ) : (
                <p className="text-[14px] text-[#6B7280]">No templates match "{query}". Try a different keyword.</p>
              )}
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              {filtered.map((t, idx) => {
                const isSelected = selected === t.id;
                const usedSite = existingByTemplate.get(t.id);
                const isPremiumLocked = isProTemplate(t) && !entitlements.canUsePremiumTemplates;
                return (
                  <ScrollReveal
                    key={t.id}
                    direction="down"
                    distance={28}
                    delay={(idx % 4) * 0.04}
                    amount={0.08}
                    margin="0px 0px 0px 0px"
                  >
                    <div
                      onClick={() => {
                        if (usedSite) {
                          launchTemplate(t);
                          return;
                        }
                        if (isPremiumLocked) {
                          setPaywallTemplate(t);
                          return;
                        }
                        setSelected(isSelected ? null : t.id);
                      }}
                      className={`group relative overflow-hidden rounded-2xl border-2 bg-white p-2.5 transition-all cursor-pointer ${
                        usedSite
                          ? 'border-[#FF9500]/50 hover:border-[#FF9500]'
                          : isSelected
                          ? 'border-[#007AFF] ring-2 ring-[#007AFF]/20 shadow-md'
                          : isPremiumLocked
                          ? 'border-[#E5E5EA] hover:border-[#FF9500]/60'
                          : 'border-[#E5E5EA] hover:border-[#C7C7CC]'
                      }`}
                    >
                      {isProTemplate(t) && (
                        <ProCornerRibbon size="sm" locked={isPremiumLocked} />
                      )}

                      <div className="relative">
                        <TemplatePreview
                          template={t}
                          businessName={previewBusinessName}
                          category={previewCategory}
                          className="rounded-xl border border-[#E5E5EA]"
                        />

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleToggleSave(t);
                          }}
                          aria-label={savedIds.has(t.id) ? `Remove ${t.name} from saved` : `Save ${t.name}`}
                          title={savedIds.has(t.id) ? 'Saved — tap to remove' : 'Save template'}
                          className={`absolute bottom-2 right-2 z-10 p-1.5 rounded-full backdrop-blur-md border shadow-xs transition-colors ${
                            savedIds.has(t.id)
                              ? 'bg-white border-[#FF3B30]/30 text-[#FF3B30]'
                              : 'bg-white/90 border-[#E5E5EA] text-[#6B7280] hover:text-[#FF3B30]'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${savedIds.has(t.id) ? 'fill-[#FF3B30]' : ''}`} />
                        </button>
                      </div>

                      <div className="pt-2.5 px-0.5">
                        <h3 className="text-[14px] font-semibold tracking-[-0.01em] text-[#1C1C1E] truncate">
                          {t.name}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 min-h-[22px]">
                          {templatePromoBadge(t) && (
                            <PromoTagBadge badge={templatePromoBadge(t)} size="sm" />
                          )}
                          {usedSite && (
                            <span className="inline-flex items-center gap-1 px-1.5 h-[22px] rounded-md bg-[#1C1C1E] text-white text-[10px] font-bold">
                              <Check className="w-2.5 h-2.5 text-[#34C759]" />
                              In Use
                            </span>
                          )}
                          {isSelected && !usedSite && (
                            <span className="inline-flex items-center gap-1 px-1.5 h-[22px] rounded-md bg-[#007AFF] text-white text-[10px] font-bold">
                              <Check className="w-2.5 h-2.5" />
                              Selected
                            </span>
                          )}
                          <span className="text-[11.5px] text-[#6B7280] truncate">{t.category}</span>
                        </div>
                        <div className="mt-2.5 grid grid-cols-[1fr_1.4fr] gap-2">
                          <Link
                            to={`/templates/preview/${t.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center justify-center gap-1 h-8 rounded-lg border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] text-[#1C1C1E] text-[12px] font-semibold transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#007AFF]" />
                            Preview
                          </Link>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              launchTemplate(t);
                            }}
                            className={`inline-flex items-center justify-center gap-1 h-8 rounded-lg text-[12px] font-semibold transition-colors ${
                              usedSite
                                ? 'bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1C1C1E] border border-[#D1D1D6]'
                                : isPremiumLocked
                                ? 'bg-[#FF9500] hover:bg-[#E08200] text-white'
                                : 'bg-[#007AFF] hover:bg-[#0066D6] text-white'
                            }`}
                          >
                            {usedSite ? 'Already Used' : isPremiumLocked ? 'Unlock' : 'Use Design'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          )}

          {selectedTemplate && (
            <div className="sticky bottom-20 lg:bottom-4 z-20 mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#E5E5EA] bg-white p-4 shadow-xl">
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-[#6B7280]">Selected template</p>
                <p className="text-[15px] font-bold text-[#111827] truncate">
                  {selectedTemplate.name}{' '}
                  <span className="font-normal text-[#6B7280]">· {selectedTemplate.category}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={create}
                className="ios-pro-cta-btn w-full sm:w-auto shrink-0 min-h-[44px] h-11 px-5 rounded-xl inline-flex items-center justify-center gap-2 text-[14px] font-semibold text-white whitespace-nowrap transition-transform active:scale-[0.99]"
              >
                <Rocket className="w-4 h-4 text-white shrink-0" />
                <span>Create Website</span>
                <ArrowRight className="w-4 h-4 text-white/90 shrink-0" />
              </button>
            </div>
          )}
        </>
      )}

      {wizardTemplate &&
        profileLoaded &&
        typeof document !== 'undefined' &&
        createPortal(
          <TemplateApplyWizard
            template={wizardTemplate}
            existingProfile={userProfile}
            websiteMode
            initialSlug={name.trim() ? slugPreview : undefined}
            onWebsitePublished={() => {
              // TemplateApplyWizard renders its Website Created popup with QR code,
              // Live Page link, and Dashboard button once createdSite is set.
            }}
            onClose={() => {
              setWizardTemplate(null);
              const next = new URLSearchParams(searchParams);
              next.delete('setup');
              next.delete('template');
              setSearchParams(next, { replace: true });
            }}
            onPublished={() => {
              setWizardTemplate(null);
              const next = new URLSearchParams(searchParams);
              next.delete('setup');
              next.delete('template');
              setSearchParams(next, { replace: true });
            }}
          />,
          document.body,
        )}

      {paywallTemplate && (
        <ProPaywallModal
          templateName={paywallTemplate.name}
          templateId={paywallTemplate.id}
          onClose={() => setPaywallTemplate(null)}
        />
      )}
    </div>
  );
};
