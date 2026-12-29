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
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { displaySlugUrl } from '../../lib/siteConfig';
import { useSmartBack } from '../../hooks/useSmartBack';
import { triggerHaptic } from '../../lib/haptics';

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
    <div className="max-w-6xl space-y-5">
      <button
        type="button"
        onClick={() => {
          triggerHaptic('selection');
          goBack();
        }}
        className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#007AFF] dark:text-[#0A84FF] hover:opacity-80 transition-opacity cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <ScrollReveal direction="down" distance={26} amount={0.1} margin="0px 0px 0px 0px">
        <div className="d21-settings-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#141416] p-5 rounded-[20px]">
          <div className="flex items-center gap-3.5">
            <IosIcon icon={Globe} color="teal" size="feature" />
            <div>
              <h1 className="d21-display text-[24px] sm:text-[26px] font-bold tracking-[-0.025em] leading-[1.15] text-[#17181c] dark:text-white">
                Create New Website
              </h1>
              <p className="mt-0.5 text-[13.5px] text-[#646b78] dark:text-[#8e8e93] leading-[1.45]">
                {mergedTemplates.length} ready-made designs. Name your site, pick a template, and launch in one click.
              </p>
            </div>
          </div>

          <div className="self-start sm:self-center shrink-0">
            <SegmentedControl
              label="Template view"
              value={view}
              onChange={(val) => {
                triggerHaptic('selection');
                setView(val as 'all' | 'saved');
              }}
            >
              <SegmentedControlItem value="all" label="All Templates" />
              <SegmentedControlItem
                value="saved"
                label={`Saved${savedRows.length > 0 ? ` (${savedRows.length})` : ''}`}
              />
            </SegmentedControl>
          </div>
        </div>
      </ScrollReveal>

      {profileLoaded && atWebsiteLimit ? (
        <PlanFeatureLock
          title={`You’ve reached your ${entitlements.planName} plan website limit`}
          description={`Your ${entitlements.planName} plan includes up to ${entitlements.websiteLimit} website${entitlements.websiteLimit === 1 ? '' : 's'} (${existingSites.length}/${entitlements.websiteLimit} used). Delete an existing site or upgrade to create more websites.`}
          currentPlan={entitlements.planId}
          requiredPlan={upgradeTarget}
          highlights={['Up to 3 websites on Starter', 'Up to 5 websites on Pro', 'Instant publishing']}
        />
      ) : (
        <>
          <ScrollReveal direction="left" distance={30} delay={0.05} amount={0.1} margin="0px 0px 0px 0px">
            <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] p-5">
              <label
                htmlFor="website-name"
                className="text-[12.5px] font-medium text-[#646b78] dark:text-[#8e8e93]"
              >
                Website Name
              </label>
              <input
                id="website-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. My Cafe, Anant Seat Covers, My Portfolio"
                className="mt-2 w-full h-11 rounded-[12px] border border-[#e5e8ed] dark:border-white/[0.1] bg-[#f7f8fa] dark:bg-[#1c1c1e] px-3.5 text-[15px] text-[#17181c] dark:text-white placeholder:text-[#9aa1ad] dark:placeholder:text-[#636366] focus:outline-none focus:ring-2 focus:ring-[#2b8cf2]/30 focus:border-[#007AFF]"
              />
              <p className="mt-2 text-[13px] text-[#646b78] dark:text-[#8e8e93] flex flex-wrap items-center gap-x-2 gap-y-1">
                {slugPreview ? (
                  <>
                    <span>
                      Your URL will be{' '}
                      <span className="font-mono text-[#17181c] dark:text-white">{displaySlugUrl(slugPreview)}</span>
                    </span>
                    {slugPreview.length < 4 ? (
                      <span className="text-[#FF9500] font-medium">Minimum 4 characters</span>
                    ) : checkingSlug ? (
                      <span className="text-[#9aa1ad] dark:text-[#8e8e93]">Checking…</span>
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
                <div className="mt-3 rounded-[12px] border border-[#FF3B30]/30 bg-[#FF3B30]/[0.06] dark:bg-[#FF453A]/[0.12] p-3.5">
                  <p className="text-[13px] font-semibold text-[#FF3B30] dark:text-[#FF6961]">
                    {displaySlugUrl(slugPreview)} is already taken
                  </p>
                  <p className="mt-0.5 text-[13px] text-[#646b78] dark:text-[#d4d4d8]">Tap an available suggestion to use it:</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          triggerHaptic('selection');
                          setName(s);
                        }}
                        className="d21-settings-card rounded-lg bg-white dark:bg-[#1c1c1e] px-3 py-1 font-mono text-[13px] font-medium text-[#17181c] dark:text-white hover:bg-[#f7f8fa] dark:hover:bg-white/[0.1] transition-colors cursor-pointer"
                      >
                        {s}
                      </button>
                    ))}
                    {suggestions.length === 0 && (
                      <span className="text-[13px] text-[#646b78] dark:text-[#8e8e93]">Try a different name or add numbers.</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </ScrollReveal>

          {/* Search & Category Filter (matches TemplatesPage) */}
          <div className="space-y-3">
            <div className="relative max-w-sm">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#646b78] dark:text-[#8e8e93] pointer-events-none z-10" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search templates, styles, industries..."
                aria-label="Search templates"
                className="d21-settings-card w-full h-10 rounded-[13px] bg-white dark:bg-[#141416] pl-10 pr-8 text-[14px] text-[#17181c] dark:text-white placeholder:text-[#9aa1ad] dark:placeholder:text-[#636366] focus:outline-none focus:ring-2 focus:ring-[#2b8cf2]/40 transition-shadow"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-[#9aa1ad] hover:text-[#17181c] dark:hover:text-white cursor-pointer"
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
                  onClick={() => {
                    triggerHaptic('selection');
                    setCategory(cat);
                  }}
                  className={`shrink-0 px-3.5 h-8 rounded-[10px] text-[13px] font-medium transition-colors cursor-pointer ${
                    category === cat
                      ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white shadow-xs'
                      : 'd21-settings-card bg-white dark:bg-[#141416] text-[#17181c] dark:text-[#d4d4d8] hover:bg-[#f7f8fa] dark:hover:bg-white/[0.08]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-[13px] font-semibold text-[#FF3B30]">{error}</p>}

          {/* Live Template Grid (identical cards & live previews to TemplatesPage) */}
          {filtered.length === 0 ? (
            <div className="d21-settings-card py-16 text-center bg-white dark:bg-[#141416] rounded-[18px]">
              <div className="flex justify-center mb-3">
                <IosIcon icon={view === 'saved' ? Bookmark : LayoutTemplate} color="purple" size="feature" />
              </div>
              {view === 'saved' ? (
                <>
                  <p className="d21-display text-[15.5px] font-semibold text-[#17181c] dark:text-white">No saved templates yet</p>
                  <p className="text-[13px] text-[#646b78] dark:text-[#8e8e93] mt-1">Tap the heart on any template to save it here.</p>
                </>
              ) : (
                <p className="text-[14px] text-[#646b78] dark:text-[#8e8e93]">No templates match "{query}". Try a different keyword.</p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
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
                        triggerHaptic('selection');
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
                      className={`d21-settings-card group relative overflow-hidden rounded-[18px] bg-white dark:bg-[#141416] p-2.5 transition-all cursor-pointer ${
                        usedSite
                          ? 'ring-2 ring-[#FF9500]/55'
                          : isSelected
                          ? 'ring-2 ring-[#007AFF] shadow-md'
                          : 'hover:translate-y-[-1px]'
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
                          className="rounded-[12px] border border-[#e5e8ed] dark:border-white/[0.08]"
                        />

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            triggerHaptic('selection');
                            void handleToggleSave(t);
                          }}
                          aria-label={savedIds.has(t.id) ? `Remove ${t.name} from saved` : `Save ${t.name}`}
                          title={savedIds.has(t.id) ? 'Saved — tap to remove' : 'Save template'}
                          className={`absolute bottom-2 right-2 z-10 p-1.5 rounded-full backdrop-blur-md shadow-xs transition-colors cursor-pointer ${
                            savedIds.has(t.id)
                              ? 'bg-white dark:bg-[#1c1c1e] ring-1 ring-[#FF3B30]/35 text-[#FF3B30]'
                              : 'bg-white/90 dark:bg-[#1c1c1e]/90 ring-1 ring-black/[0.08] dark:ring-white/[0.15] text-[#646b78] dark:text-[#d4d4d8] hover:text-[#FF3B30]'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${savedIds.has(t.id) ? 'fill-[#FF3B30]' : ''}`} />
                        </button>
                      </div>

                      <div className="pt-2.5 px-0.5">
                        <h3 className="d21-display text-[14.5px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white truncate">
                          {t.name}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 min-h-[22px]">
                          {templatePromoBadge(t) && (
                            <PromoTagBadge badge={templatePromoBadge(t)} size="sm" />
                          )}
                          {usedSite && (
                            <span className="inline-flex items-center gap-1 px-1.5 h-[22px] rounded-md bg-[#17181c] dark:bg-white/[0.14] text-white text-[10px] font-bold">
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
                          <span className="text-[11.5px] text-[#646b78] dark:text-[#8e8e93] truncate">{t.category}</span>
                        </div>
                        <div className="mt-2.5 grid grid-cols-[1fr_1.4fr] gap-2">
                          <Link
                            to={`/templates/preview/${t.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              triggerHaptic('selection');
                            }}
                            className="inline-flex items-center justify-center gap-1 h-8 rounded-[9px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[#17181c] dark:text-[#f4f4f5] text-[12px] font-semibold transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
                            Preview
                          </Link>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              triggerHaptic('medium');
                              launchTemplate(t);
                            }}
                            className={`inline-flex items-center justify-center gap-1 h-8 rounded-[9px] text-[12px] font-semibold transition-colors cursor-pointer ${
                              usedSite
                                ? 'bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[#17181c] dark:text-[#f4f4f5]'
                                : isPremiumLocked
                                ? 'bg-[#FF9500] hover:bg-[#E08200] text-white'
                                : 'd21-btn-primary text-white'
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
            <div className="d21-settings-card ios-modal-solid sticky bottom-20 lg:bottom-4 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[18px] bg-white dark:bg-[#141416] p-4 shadow-xl">
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-[#646b78] dark:text-[#8e8e93]">Selected template</p>
                <p className="d21-display text-[15px] font-bold text-[#17181c] dark:text-white truncate">
                  {selectedTemplate.name}{' '}
                  <span className="font-normal text-[#646b78] dark:text-[#8e8e93]">· {selectedTemplate.category}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('medium');
                  create();
                }}
                className="d21-btn-primary w-full sm:w-auto shrink-0 min-h-[44px] h-11 px-5 rounded-[13px] inline-flex items-center justify-center gap-2 text-[14px] font-semibold text-white whitespace-nowrap cursor-pointer"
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
