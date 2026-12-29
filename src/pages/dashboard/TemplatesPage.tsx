import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useOutletContext, Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  LayoutTemplate,
  X,
  Check,
  Crown,
  Sparkles,
  Type,
  Shapes,
  Palette,
  Eye,
  Rocket,
  Heart,
  Bookmark,
  ArrowRight,
} from 'lucide-react';
import { Profile } from '../../types';
import { StorageService } from '../../lib/storage';
import { formatAccountHandle } from '../../lib/accountUsername';
import { TEMPLATES, TEMPLATE_CATEGORIES, PageTemplate, TemplateCategory, getTemplateById } from '../../data/templates';
import { TemplatePreview } from '../../components/templates/TemplatePreview';
import { ProCornerRibbon, PromoTagBadge } from '../../components/templates/TemplateBadges';
import { TemplateApplyWizard } from '../../components/templates/TemplateApplyWizard';
import { ProPaywallModal } from '../../components/templates/ProPaywallModal';
import { THEME_PALETTES, FONT_STACKS } from '../../lib/theme';
import { fetchSavedTemplates, toggleSavedTemplate, type SavedTemplate } from '../../lib/savedTemplates';
import { IosIcon } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { useTemplateOverrides, mergeTemplate, isProTemplate, templatePromoBadge, sortTemplatesByAdminOrder } from '../../lib/templateService';
import { usePlanEntitlements, nextUpgradeTier } from '../../lib/planLimits';
import { PlanLimitBanner } from '../../components/common/PlanUpgradeGate';
import { planDrawer } from '../../lib/planDrawerStore';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { fetchMyWebsites } from '../../lib/websites';
import { iosToast } from '../../lib/iosToastStore';
import { triggerHaptic } from '../../lib/haptics';
import useSWR from 'swr';

export const TemplatesPage: React.FC = () => {
  const { profile } = useOutletContext<{ profile: Profile | null }>();
  const navigate = useNavigate();
  const { entitlements } = usePlanEntitlements(profile || StorageService.getActiveUser());
  const { data: overrides } = useTemplateOverrides();
  const { data: myWebsites = [] } = useSWR('my-websites', fetchMyWebsites);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | TemplateCategory>('All');
  const [paywall, setPaywall] = useState<{ name: string; id: string } | null>(null);
  const [savedRows, setSavedRows] = useState<SavedTemplate[]>([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const view = searchParams.get('view') === 'saved' ? 'saved' : 'all';
  const previewId = searchParams.get('preview');
  const setupId = searchParams.get('setup');
  const selected = useMemo(
    () => (previewId ? getTemplateById(previewId) ?? null : null),
    [previewId],
  );
  const wizardTemplate = useMemo(
    () => (setupId ? getTemplateById(setupId) ?? null : null),
    [setupId],
  );
  const setSelected = (tpl: PageTemplate | null) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (tpl) next.set('preview', tpl.id);
      else next.delete('preview');
      return next;
    });
  };
  const setWizardTemplate = (tpl: PageTemplate | null) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (tpl) {
        next.set('setup', tpl.id);
        next.delete('preview');
      } else {
        next.delete('setup');
      }
      return next;
    });
  };

  const existingByTemplate = useMemo(
    () => new Map(myWebsites.map((s) => [s.template_id, s])),
    [myWebsites],
  );
  const atWebsiteLimit =
    entitlements.websiteLimit !== null && myWebsites.length >= entitlements.websiteLimit;

  const currentTemplate = getTemplateById(profile?.template_id);

  useEffect(() => {
    let cancelled = false;
    const user = StorageService.getActiveUser();
    if (!user) return;
    fetchSavedTemplates(user.id).then((rows) => {
      if (!cancelled) setSavedRows(rows);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selected) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selected]);

  const savedIds = useMemo(() => new Set(savedRows.map((row) => row.template_id)), [savedRows]);

  const handleToggleSave = async (template: PageTemplate) => {
    const user = StorageService.getActiveUser();
    if (!user) return;
    const userName =
      profile?.business_name ||
      formatAccountHandle({
        accountUsername: profile?.account_username || user.username,
        pageUsername: profile?.username,
        fallback: 'Linkos Member',
      });
    try {
      await toggleSavedTemplate(user.id, userName, template.id, template.name);
      setSavedRows(await fetchSavedTemplates(user.id));
    } catch (err) {
      iosToast.error(
        'Could Not Update Saved',
        err instanceof Error ? err.message : 'Please try again.',
      );
    }
  };

  const mergedTemplates = useMemo(
    () =>
      sortTemplatesByAdminOrder(
        TEMPLATES.filter((t) => overrides?.[t.id]?.is_active !== false).map((t) =>
          mergeTemplate(t, overrides?.[t.id])
        ),
        overrides,
      ),
    [overrides]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base =
      view === 'saved'
        ? mergedTemplates.filter((t) => savedIds.has(t.id))
        : mergedTemplates;
    return base.filter((t) => {
      const matchesCategory = category === 'All' || t.category === category;
      const matchesSearch =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q));
      return matchesCategory && matchesSearch;
    });
  }, [search, category, view, savedIds, mergedTemplates]);

  const handleLaunchTemplate = (tpl: PageTemplate) => {
    const alreadyUsed = existingByTemplate.has(tpl.id);
    if (alreadyUsed) {
      setWizardTemplate(tpl);
      setSelected(null);
      return;
    }
    if (isProTemplate(tpl) && !entitlements.canUsePremiumTemplates) {
      setSelected(null);
      setPaywall({ name: tpl.name, id: tpl.id });
      return;
    }
    if (atWebsiteLimit) {
      setSelected(null);
      const nextTier = nextUpgradeTier(entitlements.planId) || 'pro';
      planDrawer.open({
        title: `Website limit reached (${myWebsites.length}/${entitlements.websiteLimit})`,
        description: `Your ${entitlements.planName} plan includes up to ${entitlements.websiteLimit} ${
          entitlements.websiteLimit === 1 ? 'website' : 'websites'
        }. Upgrade your plan to launch a new website with ${tpl.name}.`,
        currentPlan: entitlements.planId,
        requiredPlan: nextTier === 'starter' ? 'starter' : 'pro',
        highlights: ['Up to 3 websites on Starter', 'Up to 5 websites on Pro', 'All Premium Templates'],
        templateName: tpl.name,
        templateId: tpl.id,
        source: 'dashboard-templates-limit',
      });
      return;
    }
    setWizardTemplate(tpl);
    setSelected(null);
  };

  const businessName = profile?.business_name || 'Your Business';
  const pageCategory = profile?.category || 'Business';

  return (
    <div className="max-w-6xl space-y-5">
      {atWebsiteLimit && (
        <PlanLimitBanner
          title={`Website limit reached (${myWebsites.length}/${entitlements.websiteLimit})`}
          description={`Your ${entitlements.planName} plan includes up to ${entitlements.websiteLimit} ${
            entitlements.websiteLimit === 1 ? 'website' : 'websites'
          }. Upgrade your plan or delete an existing website to launch a new template.`}
          currentPlan={entitlements.planId}
          requiredPlan={nextUpgradeTier(entitlements.planId) || 'pro'}
          usageText={`${myWebsites.length} / ${entitlements.websiteLimit} used`}
        />
      )}
      {/* Page heading */}
      <ScrollReveal direction="down" distance={28} amount={0.1}>
        <div className="d21-settings-card flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#141416] p-5 rounded-[20px]">
          <div className="flex items-center gap-3.5">
            <IosIcon icon={LayoutTemplate} color="purple" size="feature" />
            <div>
              <h1 className="d21-display text-[24px] sm:text-[26px] font-bold tracking-[-0.025em] leading-[1.15] text-[#17181c] dark:text-white">
                Templates
              </h1>
              <p className="text-[13.5px] text-[#646b78] dark:text-[#8e8e93] mt-0.5 leading-[1.45]">
                {mergedTemplates.length} ready-made designs. Pick one, add your details, and launch in one click.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center">
            <SegmentedControl
              label="Template catalog filter"
              value={view}
              onChange={(val) => {
                triggerHaptic('selection');
                setSearchParams(val === 'saved' ? { view: 'saved' } : {});
              }}
            >
              <SegmentedControlItem value="all" label="All Templates" />
              <SegmentedControlItem
                value="saved"
                label={`Saved${savedRows.length > 0 ? ` (${savedRows.length})` : ''}`}
              />
            </SegmentedControl>
            {currentTemplate && (
              <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[#34C759]">
                <Check className="w-4 h-4" />
                Current: {currentTemplate.name}
              </span>
            )}
          </div>
        </div>
      </ScrollReveal>

      {/* Search + category filter */}
      <div className="space-y-3">
        <div className="relative max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#646b78] dark:text-[#8e8e93] pointer-events-none z-10" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates, styles, industries..."
            aria-label="Search templates"
            className="d21-settings-card w-full pl-10 pr-8 h-10 rounded-[13px] bg-white dark:bg-[#141416] text-[14px] text-[#17181c] dark:text-white placeholder:text-[#9aa1ad] dark:placeholder:text-[#636366] focus:outline-none focus:ring-2 focus:ring-[#2b8cf2]/40 transition-shadow"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-[#9aa1ad] hover:text-[#17181c] dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 [scrollbar-width:none]">
          {(['All', ...TEMPLATE_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                triggerHaptic('selection');
                setCategory(cat as 'All' | TemplateCategory);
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

      {/* Template grid */}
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
            <p className="text-[14px] text-[#646b78] dark:text-[#8e8e93]">No templates match "{search}". Try a different keyword.</p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((template, idx) => {
            const isCurrent = profile?.template_id === template.id;
            const usedSite = existingByTemplate.get(template.id);
            return (
              <ScrollReveal
                key={template.id}
                direction="down"
                distance={28}
                delay={(idx % 4) * 0.04}
                amount={0.08}
                margin="0px 0px 0px 0px"
              >
                <div
                  className={`d21-settings-card group relative overflow-hidden rounded-[18px] bg-white dark:bg-[#141416] p-2.5 transition-all ${
                    usedSite
                      ? 'ring-1 ring-[#FF9500]/55'
                      : isCurrent
                      ? 'ring-2 ring-[#34C759]/60'
                      : 'hover:translate-y-[-1px]'
                  }`}
                >
                  {isProTemplate(template) && (
                    <ProCornerRibbon
                      size="sm"
                      locked={!entitlements.canUsePremiumTemplates}
                    />
                  )}

                  <div className="relative">
                    <TemplatePreview
                      template={template}
                      businessName={businessName}
                      category={pageCategory}
                      className="rounded-[12px] border border-[#e5e8ed] dark:border-white/[0.08]"
                    />

                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        void handleToggleSave(template);
                      }}
                      aria-label={savedIds.has(template.id) ? `Remove ${template.name} from saved` : `Save ${template.name}`}
                      title={savedIds.has(template.id) ? 'Saved — tap to remove' : 'Save template'}
                      className={`absolute bottom-2 right-2 z-10 p-1.5 rounded-full backdrop-blur-md shadow-xs transition-colors cursor-pointer ${
                        savedIds.has(template.id)
                          ? 'bg-white dark:bg-[#1c1c1e] ring-1 ring-[#FF3B30]/35 text-[#FF3B30]'
                          : 'bg-white/90 dark:bg-[#1c1c1e]/90 ring-1 ring-black/[0.08] dark:ring-white/[0.15] text-[#646b78] dark:text-[#d4d4d8] hover:text-[#FF3B30]'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${savedIds.has(template.id) ? 'fill-[#FF3B30]' : ''}`} />
                    </button>
                  </div>

                  <div className="pt-2.5 px-0.5">
                    <h3 className="d21-display text-[14.5px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white truncate">
                      {template.name}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 min-h-[22px]">
                      {templatePromoBadge(template) && (
                        <PromoTagBadge badge={templatePromoBadge(template)} size="sm" />
                      )}
                      {usedSite ? (
                        <span className="inline-flex items-center gap-1 px-1.5 h-[22px] rounded-md bg-[#17181c] dark:bg-white/[0.14] text-white text-[10px] font-bold">
                          <Check className="w-2.5 h-2.5 text-[#34C759]" />
                          In Use
                        </span>
                      ) : isCurrent ? (
                        <span className="inline-flex items-center gap-1 px-1.5 h-[22px] rounded-md bg-[#34C759] text-white text-[10px] font-bold">
                          <Check className="w-2.5 h-2.5" />
                          Live
                        </span>
                      ) : null}
                      <span className="text-[11.5px] text-[#646b78] dark:text-[#8e8e93] truncate">{template.category}</span>
                    </div>
                    {view === 'saved' &&
                      (() => {
                        const row = savedRows.find((r) => r.template_id === template.id);
                        return row ? (
                          <p className="text-[12px] text-[#FF3B30] font-medium mt-0.5 truncate">
                            Saved by {row.user_name}
                          </p>
                        ) : null;
                      })()}
                    <div className="mt-2.5 grid grid-cols-[1fr_1.4fr] gap-2">
                      <Link
                        to={`/templates/preview/${template.id}`}
                        onClick={() => triggerHaptic('selection')}
                        className="inline-flex items-center justify-center gap-1 h-8 rounded-[9px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[#17181c] dark:text-[#f4f4f5] text-[12px] font-semibold transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
                        Preview
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('selection');
                          setSelected(template);
                        }}
                        className={`inline-flex items-center justify-center gap-1 h-8 rounded-[9px] text-[12px] font-semibold transition-colors cursor-pointer ${
                          usedSite
                            ? 'bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[#17181c] dark:text-[#f4f4f5]'
                            : 'd21-btn-primary text-white'
                        }`}
                      >
                        {usedSite ? 'Already Used' : 'Use Design'}
                      </button>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      )}

      {/* Apply wizard (portaled so it sits cleanly above navbar & bottom tab bar) */}
      {wizardTemplate &&
        typeof document !== 'undefined' &&
        createPortal(
          <TemplateApplyWizard
            template={wizardTemplate}
            existingProfile={profile}
            websiteMode
            onClose={() => setWizardTemplate(null)}
            onWebsitePublished={(site) => {
              setWizardTemplate(null);
              navigate(`/dashboard/websites/${site.id}`);
            }}
            onPublished={() => setWizardTemplate(null)}
          />,
          document.body,
        )}

      {/* Preview & Apply Modal (portaled full-viewport, crisp solid white, sticky actions) */}
      {selected &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${selected.name} template preview`}
            className="fixed inset-0 z-[120] bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-5"
            onClick={() => setSelected(null)}
          >
            <div
              className="d21-settings-card ios-modal-solid bg-white dark:bg-[#141416] rounded-t-[26px] sm:rounded-[22px] shadow-2xl w-full sm:max-w-2xl max-h-[90dvh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Mobile Top Bar (sticky so title & close button are always reachable) */}
              <div className="sm:hidden shrink-0 border-b border-[#e5e8ed] dark:border-white/[0.08] bg-white dark:bg-[#141416]">
                <div className="flex justify-center pt-2.5 pb-1" aria-hidden="true">
                  <span className="w-10 h-1 rounded-full bg-[#d1d5db] dark:bg-white/[0.2]" />
                </div>
                <div className="flex items-center justify-between gap-3 px-5 pb-3.5 pt-1">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="d21-display text-[17px] font-bold tracking-[-0.02em] text-[#17181c] dark:text-white truncate">
                        {selected.name}
                      </h2>
                      {isProTemplate(selected) && (
                        <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FF9500] text-white text-[11px] font-semibold">
                          <Crown className="w-3 h-3" />
                          Premium
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] text-[#646b78] dark:text-[#8e8e93] tabular-nums truncate mt-0.5">
                      {selected.category} template · {selected.popularity}% popularity
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    aria-label="Close preview"
                    className="shrink-0 w-9 h-9 rounded-full bg-[#f7f8fa] dark:bg-white/[0.1] text-[#646b78] dark:text-[#d4d4d8] hover:text-[#17181c] dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Scrollable Middle Content */}
              <div className="flex-1 overflow-y-auto bg-white dark:bg-[#141416]">
                <div className="grid sm:grid-cols-[224px_1fr] gap-0 min-h-full">
                  {/* Phone preview */}
                  <div className="px-5 py-5 bg-[#f7f8fa] dark:bg-[#0c0c0e] flex items-center justify-center border-b sm:border-b-0 sm:border-r border-[#e5e8ed] dark:border-white/[0.08]">
                    <div className="w-40 sm:w-44 rounded-[1.45rem] border-[6px] border-[#17181c] dark:border-[#2c2c2e] overflow-hidden shadow-xl bg-[#17181c]">
                      <TemplatePreview
                        template={selected}
                        businessName={businessName}
                        category={pageCategory}
                      />
                    </div>
                  </div>

                  {/* Details */}
                  <div className="p-5 flex flex-col bg-white dark:bg-[#141416]">
                    {/* Desktop Title & Close */}
                    <div className="hidden sm:flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="d21-display text-[18px] font-bold tracking-[-0.02em] text-[#17181c] dark:text-white">
                            {selected.name}
                          </h2>
                          {isProTemplate(selected) && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FF9500] text-white text-[11px] font-semibold">
                              <Crown className="w-3 h-3" />
                              Premium
                            </span>
                          )}
                        </div>
                        <p className="text-[13px] text-[#646b78] dark:text-[#8e8e93] mt-0.5 tabular-nums">
                          {selected.category} template · {selected.popularity}% popularity
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelected(null)}
                        aria-label="Close preview"
                        className="w-8 h-8 rounded-full flex items-center justify-center text-[#646b78] dark:text-[#8e8e93] hover:text-[#17181c] dark:hover:text-white hover:bg-[#f7f8fa] dark:hover:bg-white/[0.1] transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-[14px] text-[#646b78] dark:text-[#a1a1aa] leading-[1.5] sm:mt-3">
                      {selected.description}
                    </p>

                    {/* Style specs */}
                    <div className="mt-4 grid grid-cols-2 gap-2.5">
                      <div className="d21-settings-card p-3 rounded-[14px] bg-[#f7f8fa] dark:bg-[#1c1c1e]">
                        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#646b78] dark:text-[#8e8e93]">
                          <IosIcon icon={Palette} color="purple" size="compact" />
                          Colors
                        </div>
                        <div className="flex items-center gap-1.5 mt-2.5">
                          <span
                            className="w-5 h-5 rounded-md border border-black/15 dark:border-white/20"
                            style={{ background: THEME_PALETTES[selected.theme].bg }}
                            title="Page background"
                          />
                          <span
                            className="w-5 h-5 rounded-md border border-black/15 dark:border-white/20"
                            style={{ background: THEME_PALETTES[selected.theme].surface }}
                            title="Card surface"
                          />
                          <span
                            className="w-5 h-5 rounded-md border border-black/15 dark:border-white/20"
                            style={{ background: selected.accent_color }}
                            title="Accent color"
                          />
                          <span className="text-[12px] text-[#646b78] dark:text-[#8e8e93] font-medium capitalize ml-1 truncate">
                            {selected.theme}
                          </span>
                        </div>
                      </div>

                      <div className="d21-settings-card p-3 rounded-[14px] bg-[#f7f8fa] dark:bg-[#1c1c1e]">
                        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#646b78] dark:text-[#8e8e93]">
                          <IosIcon icon={Type} color="indigo" size="compact" />
                          Typography
                        </div>
                        <p
                          className="text-[14px] font-semibold text-[#17181c] dark:text-white mt-2 truncate"
                          style={{ fontFamily: FONT_STACKS[selected.font_family] }}
                        >
                          {businessName}
                        </p>
                        <p className="text-[12px] text-[#646b78] dark:text-[#8e8e93] capitalize">{selected.font_family}</p>
                      </div>

                      <div className="d21-settings-card p-3 rounded-[14px] bg-[#f7f8fa] dark:bg-[#1c1c1e]">
                        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#646b78] dark:text-[#8e8e93]">
                          <IosIcon icon={Shapes} color="blue" size="compact" />
                          Buttons
                        </div>
                        <div
                          className="mt-2 inline-block px-3 py-1 bg-[#17181c] dark:bg-white text-white dark:text-[#17181c] text-[12px] font-medium capitalize"
                          style={{
                            borderRadius:
                              selected.button_style === 'pill'
                                ? '9999px'
                                : selected.button_style === 'sharp'
                                ? '4px'
                                : '10px',
                          }}
                        >
                          {selected.button_style}
                        </div>
                      </div>

                      <div className="d21-settings-card p-3 rounded-[14px] bg-[#f7f8fa] dark:bg-[#1c1c1e]">
                        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#646b78] dark:text-[#8e8e93]">
                          <IosIcon icon={Sparkles} color="purple" size="compact" />
                          Layout
                        </div>
                        <p className="text-[14px] font-semibold text-[#17181c] dark:text-white mt-2 capitalize">
                          {selected.layout}
                        </p>
                        <p className="text-[12px] text-[#646b78] dark:text-[#8e8e93]">
                          {selected.layout === 'banner' || selected.layout === 'bold'
                            ? 'Accent header band'
                            : 'Clean header'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sticky Bottom Action Bar — always visible, full-height primary CTA */}
              <div className="shrink-0 flex flex-col gap-2.5 px-5 pt-3.5 pb-5 sm:py-4 border-t border-[#e5e8ed] dark:border-white/[0.08] bg-white dark:bg-[#141416]">
                {existingByTemplate.get(selected.id) && (
                  <p className="text-[12.5px] font-medium text-[#B45309] dark:text-[#FBBF24] bg-[#FF9500]/10 border border-[#FF9500]/25 rounded-xl px-3 py-2">
                    You already created &ldquo;{existingByTemplate.get(selected.id)?.name}&rdquo; with this template. Delete that website first to reuse this template.
                  </p>
                )}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('medium');
                      handleLaunchTemplate(selected);
                    }}
                    className="d21-btn-primary w-full sm:w-auto sm:flex-1 shrink-0 min-h-[48px] h-12 px-5 rounded-[14px] inline-flex items-center justify-center gap-2 text-[15px] font-semibold tracking-[-0.01em] text-white whitespace-nowrap cursor-pointer"
                  >
                    <Rocket className="w-4 h-4 text-white shrink-0" />
                    <span className="truncate">
                      {existingByTemplate.has(selected.id)
                        ? 'Manage or Delete Existing Website'
                        : isProTemplate(selected) && !entitlements.canUsePremiumTemplates
                        ? 'Unlock Premium Template'
                        : atWebsiteLimit
                        ? 'Upgrade Plan to Add Website'
                        : 'Create Website with This Template'}
                    </span>
                    <ArrowRight className="w-4 h-4 text-white/90 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="w-full sm:w-auto shrink-0 min-h-[44px] h-11 sm:h-12 px-5 rounded-[14px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[14px] font-semibold text-[#17181c] dark:text-[#f4f4f5] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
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
