import React, { useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, ExternalLink, Eye, Globe, LayoutTemplate, Loader2, Settings,
  Share2, Trash2, BarChart3, Palette, FileText, Search as SeoIcon, Copy, Check, Lock, AlertCircle,
  ShieldAlert, LifeBuoy, PauseCircle, ArrowLeftRight, Crown,
} from 'lucide-react';
import useSWR, { useSWRConfig } from 'swr';
import { Heading } from '@astryxdesign/core/Heading';
import {
  fetchWebsite, updateWebsite, setWebsiteStatus, selectActivePlanWebsite, deleteWebsite, websiteUrl,
  isSlugAvailable, suggestSlugs, slugify,
} from '../../lib/websites';
import { isSiteEffectivelySuspended } from '../../lib/suspension';
import { getTemplateById } from '../../data/templates';
import { StorageService } from '../../lib/storage';
import { WebsitePreviewModal } from '../../components/dashboard/WebsitePreviewModal';
import { ConfirmDialog } from '../../components/ui/Modal';
import { IosIcon, type IosIconColor } from '../../components/common/IosIcon';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { PlanLimitError, planDisplayName, usePlanEntitlements } from '../../lib/planLimits';
import { planDrawer } from '../../lib/planDrawerStore';
import { PlanFeatureLock, PlanLimitBanner } from '../../components/common/PlanUpgradeGate';
import { SkeletonWebsiteManage } from '../../components/common/Skeleton';
import { getAppHost, fullSlugUrl } from '../../lib/siteConfig';
import { iosToast } from '../../lib/iosToastStore';
import { triggerHaptic } from '../../lib/haptics';
import type { Profile } from '../../types';
import { useSmartBack } from '../../hooks/useSmartBack';

const SECTIONS: { id: 'overview' | 'content' | 'design' | 'analytics' | 'seo' | 'settings'; label: string; icon: React.ElementType; color: IosIconColor }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutTemplate, color: 'blue' },
  { id: 'content', label: 'Content', icon: FileText, color: 'blue' },
  { id: 'design', label: 'Appearance', icon: Palette, color: 'purple' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, color: 'orange' },
  { id: 'seo', label: 'SEO', icon: SeoIcon, color: 'green' },
  { id: 'settings', label: 'Settings', icon: Settings, color: 'gray' },
];

type SectionId = (typeof SECTIONS)[number]['id'];

export const WebsiteManagePage: React.FC = () => {
  const { websiteId = '' } = useParams<{ websiteId: string }>();
  const navigate = useNavigate();
  const goBack = useSmartBack('/dashboard/websites');
  const { mutate: globalMutate } = useSWRConfig();
  const outletCtx = useOutletContext<{ profile: Profile | null } | null>();
  const { entitlements, lifecycle } = usePlanEntitlements(
    outletCtx?.profile || StorageService.getActiveUser()?.plan
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const rawSection = searchParams.get('section') as SectionId | null;
  const section: SectionId =
    rawSection === 'content' || rawSection === 'design' || rawSection === 'seo' || rawSection === 'analytics' || rawSection === 'settings'
      ? rawSection
      : 'overview';
  const setSection = (next: SectionId) => {
    triggerHaptic('selection');
    const updated = new URLSearchParams(searchParams);
    if (next === 'overview') updated.delete('section');
    else updated.set('section', next);
    setSearchParams(updated, { replace: true });
  };
  const [publishing, setPublishing] = useState(false);
  const [swappingActive, setSwappingActive] = useState(false);
  const [copied, setCopied] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugStatus, setSlugStatus] = useState<'same' | 'short' | 'checking' | 'free' | 'taken'>('same');
  const [slugSuggestions, setSlugSuggestions] = useState<string[]>([]);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const previewOpen = searchParams.get('modal') === 'preview';
  const setPreviewOpen = (open: boolean) => {
    const updated = new URLSearchParams(searchParams);
    if (open) updated.set('modal', 'preview');
    else updated.delete('modal');
    setSearchParams(updated, { replace: true });
  };
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deletingSite, setDeletingSite] = useState(false);

  const { data: site, isLoading, mutate } = useSWR(['website', websiteId], () => fetchWebsite(websiteId));

  React.useEffect(() => {
    if (site) {
      setName(site.name);
      setSlug(site.slug);
      setSlugStatus('same');
      setSlugSuggestions([]);
    }
  }, [site?.id, site?.name, site?.slug]);

  // Live Supabase availability check whenever URL slug is edited
  React.useEffect(() => {
    if (!site || !entitlements.canUseCustomDomain) {
      setSlugStatus('same');
      setSlugSuggestions([]);
      return;
    }
    const trimmed = slug.trim();
    const clean = trimmed ? slugify(trimmed) : '';
    if (clean === site.slug.trim().toLowerCase()) {
      setSlugStatus('same');
      setSlugSuggestions([]);
      return;
    }
    if (clean.length < 4) {
      setSlugStatus('short');
      setSlugSuggestions([]);
      return;
    }
    let cancelled = false;
    setSlugStatus('checking');
    setSettingsError(null);
    const timer = window.setTimeout(async () => {
      const free = await isSlugAvailable(clean, {
        excludeWebsiteId: site.id,
        currentSlug: site.slug,
        excludeProfileId: outletCtx?.profile?.id,
      });
      if (cancelled) return;
      setSlugStatus(free ? 'free' : 'taken');
      if (!free) {
        const nextSuggestions = await suggestSlugs(clean, {
          excludeWebsiteId: site.id,
          excludeProfileId: outletCtx?.profile?.id,
        });
        if (!cancelled) setSlugSuggestions(nextSuggestions);
      } else {
        setSlugSuggestions([]);
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [slug, site?.id, site?.slug, entitlements.canUseCustomDomain, outletCtx?.profile?.id]);

  if (isLoading) {
    return <SkeletonWebsiteManage />;
  }

  if (!site) {
    return (
      <div className="d21-settings-card p-6 max-w-lg mx-auto my-12 rounded-[20px] bg-white dark:bg-[#141416] text-center">
        <div className="w-12 h-12 rounded-[14px] bg-[#f7f8fa] dark:bg-white/[0.08] mx-auto flex items-center justify-center text-[#8e8e93] mb-3">
          <Globe className="w-6 h-6" />
        </div>
        <h1 className="d21-display text-[18px] font-bold text-[#17181c] dark:text-white">Website Not Found</h1>
        <p className="mt-1 text-[14px] text-[#646b78] dark:text-[#8e8e93]">
          This website does not exist or you do not have permission to manage it.
        </p>
        <button
          type="button"
          onClick={() => {
            triggerHaptic('selection');
            goBack();
          }}
          className="d21-btn-primary mt-4 inline-flex items-center gap-1.5 px-4 h-10 rounded-[12px] text-[14px] font-semibold text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to My Websites
        </button>
      </div>
    );
  }

  const isSuspended = isSiteEffectivelySuspended(site, outletCtx?.profile);
  if (isSuspended) {
    const supportHref = `/help/contact?subject=${encodeURIComponent(
      `Suspended website: ${site.name} (/${site.slug})`,
    )}`;
    return (
      <div className="max-w-2xl space-y-4">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('selection');
            goBack();
          }}
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#007AFF] dark:text-[#0A84FF] hover:opacity-80 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to My Websites
        </button>

        <div className="d21-settings-card rounded-[20px] ring-1 ring-[#FF3B30]/40 bg-[#FFF5F5] dark:bg-[#2C1416] p-6">
          <div className="flex items-start gap-3.5">
            <IosIcon icon={ShieldAlert} color="red" size="feature" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 rounded-[7px] bg-[#FF3B30] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  Suspended
                </span>
                <span className="font-mono text-[12px] text-[#B91C1C] dark:text-[#FCA5A5]">/{site.slug}</span>
              </div>
              <h1 className="d21-display mt-2 text-[22px] font-bold tracking-[-0.02em] text-[#991B1B] dark:text-[#FCA5A5]">
                {site.name}
              </h1>
              <p className="mt-1.5 text-[14px] leading-[1.45] text-[#B91C1C] dark:text-[#FECACA]">
                This website has been suspended by administration. Previewing, editing, and publishing are disabled until the suspension is lifted.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            {confirmingDelete ? (
              <>
                <button
                  type="button"
                  disabled={deletingSite}
                  onClick={async () => {
                    triggerHaptic('warning');
                    setDeletingSite(true);
                    try {
                      const ok = await deleteWebsite(site.id);
                      if (!ok) {
                        iosToast.error('Delete Failed', 'Could not delete website.');
                        return;
                      }
                      await globalMutate('my-websites');
                      iosToast.deleted('Website Deleted', `"${site.name}" has been removed.`);
                      navigate('/dashboard/websites');
                    } catch {
                      iosToast.error('Delete Failed', 'Could not delete website.');
                    } finally {
                      setDeletingSite(false);
                    }
                  }}
                  className="inline-flex items-center justify-center gap-2 px-4 h-10 rounded-[12px] bg-[#FF3B30] text-[14px] font-semibold text-white hover:bg-[#e0332a] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  {deletingSite ? 'Deleting...' : 'Confirm Delete Website'}
                </button>
                <button
                  type="button"
                  disabled={deletingSite}
                  onClick={() => setConfirmingDelete(false)}
                  className="inline-flex items-center justify-center px-4 h-10 rounded-[12px] bg-white dark:bg-white/[0.1] text-[14px] font-medium text-[#17181c] dark:text-white hover:bg-[#f7f8fa] dark:hover:bg-white/[0.15] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                <Link
                  to={supportHref}
                  onClick={() => triggerHaptic('selection')}
                  className="d21-btn-primary inline-flex items-center justify-center gap-2 px-4 h-10 rounded-[12px] text-[14px] font-semibold text-white"
                >
                  <LifeBuoy className="w-4 h-4" />
                  Contact Support
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('warning');
                    setConfirmingDelete(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 px-4 h-10 rounded-[12px] border border-[#FF3B30]/40 bg-white dark:bg-white/[0.06] text-[14px] font-semibold text-[#FF3B30] dark:text-[#FF453A] hover:bg-[#FF3B30] hover:text-white transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Website
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  const tpl = getTemplateById(site.template_id);
  const url = websiteUrl(site);
  const isLive = site.status === 'live' && !site.plan_paused;
  const isPlanPaused = Boolean(site.plan_paused);

  const handleMakeActive = async () => {
    if (swappingActive) return;
    triggerHaptic('selection');
    setSwappingActive(true);
    try {
      const res = await selectActivePlanWebsite(site.id);
      if (!res.ok) {
        iosToast.error('Could Not Switch Site', res.error || 'Please try again.');
        return;
      }
      triggerHaptic('success');
      iosToast.published('Active Website Switched', `"${site.name}" is now live.`);
      await Promise.all([mutate(), globalMutate('my-websites')]);
    } catch {
      iosToast.error('Could Not Switch Site', 'Please try again.');
    } finally {
      setSwappingActive(false);
    }
  };

  const publish = async () => {
    if (isPlanPaused) {
      await handleMakeActive();
      return;
    }
    triggerHaptic('selection');
    setPublishing(true);
    try {
      const nextStatus = isLive ? 'draft' : 'live';
      const ok = await setWebsiteStatus(site.id, nextStatus);
      if (!ok) {
        iosToast.error('Update Failed', 'Could not change publication status.');
        return;
      }
      triggerHaptic('success');
      if (nextStatus === 'live') {
        iosToast.published('Website Published', `"${site.name}" is now live.`);
      } else {
        iosToast.unpublished('Website Unpublished', `"${site.name}" is now a draft.`);
      }
      await Promise.all([mutate(), globalMutate('my-websites')]);
    } catch (err) {
      if (err instanceof PlanLimitError) {
        iosToast.error('Live Website Limit', err.message);
        planDrawer.open({
          title: 'Live Website Limit Reached',
          description: err.message,
          currentPlan: entitlements.planId,
          requiredPlan: lifecycle.renewalTargetPlan,
          source: 'website-manage-publish',
        });
      } else {
        iosToast.error('Update Failed', 'Could not change publication status.');
      }
    } finally {
      setPublishing(false);
    }
  };

  const copyUrl = () => {
    triggerHaptic('selection');
    navigator.clipboard?.writeText(`https://${url}`).catch(() => {});
    setCopied(true);
    iosToast.copied('Link Copied', url);
    setTimeout(() => setCopied(false), 1500);
  };

  const slugBlocked =
    entitlements.canUseCustomDomain &&
    (slugStatus === 'taken' || slugStatus === 'checking' || slugStatus === 'short');

  const saveSettings = async () => {
    if (slugBlocked) return;
    triggerHaptic('selection');
    setSavingSettings(true);
    setSettingsError(null);
    setSettingsSaved(false);
    try {
      const nextSlug = entitlements.canUseCustomDomain
        ? (slug.trim() ? slugify(slug.trim()) : site.slug)
        : site.slug;
      const updated = await updateWebsite(site.id, {
        name: name.trim() || site.name,
        slug: nextSlug,
      });
      if (!updated) {
        setSettingsError('Could not save website settings. Please try again.');
        iosToast.error('Save Failed', 'Could not save website settings.');
        return;
      }
      triggerHaptic('success');
      setSettingsSaved(true);
      iosToast.saved('Website Settings Saved', 'Your changes have been saved.');
      window.setTimeout(() => setSettingsSaved(false), 2500);
      await Promise.all([mutate(), globalMutate('my-websites')]);
    } catch (err) {
      if (err instanceof PlanLimitError) {
        setSettingsError(err.message);
        iosToast.error('Plan Limit', err.message);
      } else if (err instanceof Error && /already taken|at least 4 characters/i.test(err.message)) {
        setSlugStatus('taken');
        setSettingsError(err.message);
        iosToast.error('Address Unavailable', err.message);
      } else {
        setSettingsError('Could not save website settings. Please try again.');
        iosToast.error('Save Failed', 'Could not save website settings.');
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const isSectionLocked = (id: SectionId) =>
    (id === 'analytics' && !entitlements.canUseAnalytics) ||
    (id === 'design' && !entitlements.canUseAdvancedCustomization);

  return (
    <div className="max-w-6xl space-y-4">
      <button
        type="button"
        onClick={() => {
          triggerHaptic('selection');
          goBack();
        }}
        className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#007AFF] dark:text-[#0A84FF] hover:opacity-80 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      {isPlanPaused && (
        <div className="d21-settings-card rounded-[18px] ring-1 ring-[#FF9500]/40 bg-[#FFFBF2] dark:bg-[#2A2012] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <IosIcon icon={PauseCircle} color="orange" size="row" />
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-[#B45309] dark:text-[#FBBF24]">
                Paused · {entitlements.planName} Plan Limit
              </p>
              <p className="text-[14px] font-semibold text-[#17181c] dark:text-white">
                This website is safely paused — no data was deleted
              </p>
              <p className="mt-0.5 text-[13px] text-[#646b78] dark:text-[#d4d4d8]">
                Switch this into your active live slot or renew {planDisplayName(lifecycle.renewalTargetPlan)} to keep all websites online at once.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleMakeActive}
              disabled={swappingActive}
              className="d21-btn-primary inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[11px] text-[13px] font-semibold text-white disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
              {swappingActive ? 'Switching...' : 'Make Active Site'}
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('selection');
                planDrawer.open({
                  title: `Renew ${planDisplayName(lifecycle.renewalTargetPlan)} to Restore All Websites`,
                  description: `All your paused websites and settings are preserved and come back online automatically when you renew.`,
                  currentPlan: entitlements.planId,
                  requiredPlan: lifecycle.renewalTargetPlan,
                  source: 'website-manage-paused-banner',
                });
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[11px] border border-[#FF9500]/45 bg-white dark:bg-white/[0.08] hover:bg-[#FEF3C7] dark:hover:bg-[#FF9500]/20 text-[13px] font-semibold text-[#B45309] dark:text-[#FBBF24] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Crown className="w-3.5 h-3.5" aria-hidden="true" />
              Renew {planDisplayName(lifecycle.renewalTargetPlan)}
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <ScrollReveal direction="down" distance={28} amount={0.1} margin="0px 0px 0px 0px">
        <div className="d21-settings-card rounded-[20px] bg-white dark:bg-[#141416] p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-3">
                <IosIcon icon={Globe} color="teal" size="feature" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Heading level={1} className="d21-display text-[22px] sm:text-[26px] font-bold tracking-[-0.025em] text-[#17181c] dark:text-white truncate">
                      {site.name}
                    </Heading>
                    <span
                      className={`text-[12px] font-semibold shrink-0 ${
                        isPlanPaused
                          ? 'text-[#B45309] dark:text-[#FBBF24]'
                          : isLive
                            ? 'text-[#34C759] dark:text-[#30D158]'
                            : 'text-[#FF9500] dark:text-[#FF9F0A]'
                      }`}
                    >
                      {isPlanPaused ? 'Paused (Plan)' : isLive ? 'Live' : 'Draft'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={copyUrl}
                    className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-[13px] text-[#007AFF] dark:text-[#0A84FF] hover:underline cursor-pointer"
                  >
                    {url}
                    {copied ? <Check className="w-3.5 h-3.5 text-[#34C759]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <p className="mt-2 text-[13px] text-[#646b78] dark:text-[#8e8e93]">{tpl?.name || 'Custom'} template</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  setPreviewOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-[12px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[13.5px] font-medium text-[#17181c] dark:text-[#f4f4f5] transition-colors cursor-pointer"
              >
                <Eye className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
                Preview
              </button>
              {isLive && (
                <a
                  href={`/site/${site.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => triggerHaptic('selection')}
                  className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-[12px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[13.5px] font-medium text-[#17181c] dark:text-[#f4f4f5] transition-colors"
                >
                  <ExternalLink className="w-4 h-4 text-[#30B0C7]" />
                  Visit Website
                </a>
              )}
              <button
                type="button"
                onClick={publish}
                disabled={publishing}
                className={`inline-flex items-center gap-1.5 px-4 h-10 rounded-[12px] text-[13.5px] font-semibold text-white disabled:opacity-60 transition-colors cursor-pointer ${
                  isLive ? 'bg-[#FF3B30] hover:bg-[#e0332a]' : 'bg-[#34C759] hover:bg-[#2db14e]'
                }`}
              >
                {publishing && <Loader2 className="w-4 h-4 animate-spin text-white" />}
                <Globe className="w-4 h-4 text-white" />
                {isLive ? 'Unpublish' : 'Publish'}
              </button>
            </div>
          </div>
        </div>
      </ScrollReveal>

      {/* Section nav */}
      <ScrollReveal direction="left" distance={26} delay={0.05} amount={0.1} margin="0px 0px 0px 0px">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {SECTIONS.map((s) => {
            const locked = isSectionLocked(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSection(s.id)}
                className={`shrink-0 inline-flex items-center gap-2 px-3.5 h-10 rounded-[12px] text-[13.5px] font-medium transition-all cursor-pointer ${
                  section === s.id
                    ? 'd21-btn-primary text-white font-semibold'
                    : 'd21-settings-card bg-white dark:bg-[#141416] text-[#17181c] dark:text-[#f4f4f5] hover:bg-[#ebedf2] dark:hover:bg-white/[0.08]'
                }`}
              >
                {section === s.id ? (
                  <s.icon className="w-4 h-4 text-white" />
                ) : (
                  <IosIcon icon={s.icon} color={s.color} size="compact" />
                )}
                {s.label}
                {locked && (
                  <Lock
                    className={`w-3.5 h-3.5 ${section === s.id ? 'text-white/85' : 'text-[#8e8e93]'}`}
                    aria-label="Locked on current plan"
                  />
                )}
              </button>
            );
          })}
        </div>
      </ScrollReveal>

      {/* Overview */}
      {section === 'overview' && (
        <WebsiteOverview
          siteId={site.id}
          canUseAnalytics={entitlements.canUseAnalytics}
          onOpenAnalytics={() => setSection('analytics')}
          onOpenSettings={() => setSection('settings')}
        />
      )}

      {/* Content → editor */}
      {section === 'content' && (
        <ScrollReveal key={section} direction="down" distance={28} amount={0.05} margin="0px 0px 0px 0px">
          <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] p-6 text-center">
            <div className="flex justify-center mb-3">
              <IosIcon icon={FileText} color="blue" size="feature" />
            </div>
            <p className="d21-display text-[17px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white">
              Edit your website content
            </p>
            <p className="mt-1 text-[13.5px] text-[#646b78] dark:text-[#8e8e93] max-w-sm mx-auto leading-[1.45]">
              Business name, hero, about, services, products, gallery, contact and hours.
            </p>
            <Link
              to={`/dashboard/websites/${site.slug || site.id}/edit`}
              onClick={() => triggerHaptic('selection')}
              className="d21-btn-primary mt-4 inline-flex items-center gap-2 px-5 h-10 rounded-[12px] text-[13.5px] font-semibold text-white"
            >
              <Palette className="w-4 h-4 text-white" />
              Open Editor
            </Link>
          </div>
        </ScrollReveal>
      )}

      {/* Design → editor or Pro lock */}
      {section === 'design' && (
        <ScrollReveal key={section} direction="down" distance={28} amount={0.05} margin="0px 0px 0px 0px">
          <div>
            {entitlements.canUseAdvancedCustomization ? (
              <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] p-6 text-center">
                <div className="flex justify-center mb-3">
                  <IosIcon icon={Palette} color="purple" size="feature" />
                </div>
                <p className="d21-display text-[17px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white">
                  Customize appearance
                </p>
                <p className="mt-1 text-[13.5px] text-[#646b78] dark:text-[#8e8e93] max-w-sm mx-auto leading-[1.45]">
                  Theme, colors, fonts and button styles — with a live preview.
                </p>
                <Link
                  to={`/dashboard/websites/${site.id}/edit`}
                  onClick={() => triggerHaptic('selection')}
                  className="d21-btn-primary mt-4 inline-flex items-center gap-2 px-5 h-10 rounded-[12px] text-[13.5px] font-semibold text-white"
                >
                  <Palette className="w-4 h-4 text-white" />
                  Open Editor
                </Link>
              </div>
            ) : (
              <PlanFeatureLock
                title="Unlock Advanced Appearance Customization"
                description="Custom color palettes, light/dark modes, button shapes, and typography controls are included on the Pro plan."
                requiredPlan="pro"
                currentPlan={entitlements.planId}
                highlights={['Light & Dark Mode', 'Custom Brand Colors', 'Button Styles', 'Typography Presets']}
              />
            )}
          </div>
        </ScrollReveal>
      )}

      {/* Analytics */}
      {section === 'analytics' && (
        entitlements.canUseAnalytics ? (
          <WebsiteAnalytics websiteId={site.id} />
        ) : (
          <div>
            <PlanFeatureLock
              title="Unlock Website Analytics"
              description="Upgrade to Starter or Pro to track website views, unique visitors, WhatsApp clicks, and product interest."
              requiredPlan="starter"
              currentPlan={entitlements.planId}
              highlights={['Total Views', 'Unique Visitors', 'WhatsApp & Call Clicks', 'Product Clicks']}
            />
          </div>
        )
      )}

      {/* SEO */}
      {section === 'seo' && (
        <ScrollReveal key="seo" direction="down" distance={28} amount={0.05} margin="0px 0px 0px 0px">
          <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] p-5">
            <div className="flex items-center gap-3">
              <IosIcon icon={SeoIcon} color="green" size="row" />
              <h2 className="d21-display text-[16px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white">SEO Preview</h2>
            </div>
            <div className="mt-3 rounded-[14px] border border-[#e5e8ed] dark:border-white/[0.08] bg-[#f7f8fa] dark:bg-[#1c1c1e] p-3.5">
              <p className="text-[15px] font-medium text-[#007AFF] dark:text-[#0A84FF] truncate">{site.content?.business_name || site.name} — {url}</p>
              <p className="mt-0.5 text-[13px] text-[#34C759] dark:text-[#30D158]">{fullSlugUrl(site.slug)}</p>
              <p className="mt-1 text-[13.5px] text-[#454a54] dark:text-[#d4d4d8]">{site.content?.description || site.content?.bio || 'No description set yet.'}</p>
            </div>
            <p className="mt-3 text-[13px] text-[#646b78] dark:text-[#8e8e93]">
              Title and description come from your business name and description — edit them in the Content editor.
            </p>
          </div>
        </ScrollReveal>
      )}

      {/* Settings */}
      {section === 'settings' && (
        <ScrollReveal key="settings" direction="down" distance={28} amount={0.05} margin="0px 0px 0px 0px">
          <div className="space-y-4">
            <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] p-5">
              <div className="flex items-center gap-3 mb-3">
                <IosIcon icon={Settings} color="gray" size="row" />
                <h2 className="d21-display text-[16px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white">Website Settings</h2>
              </div>
              <label htmlFor="ws-name" className="mt-3 block text-[12px] font-medium text-[#646b78] dark:text-[#8e8e93] uppercase tracking-[0.04em]">
                Name
              </label>
              <input
                id="ws-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full h-11 rounded-[12px] border border-[#e5e8ed] dark:border-white/[0.1] bg-[#f7f8fa] dark:bg-[#1c1c1e] px-3.5 text-[14px] text-[#17181c] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2b8cf2]/30 focus:border-[#007AFF] transition-colors"
              />
              <div className="mt-3.5 flex items-center justify-between">
                <label htmlFor="ws-slug" className="block text-[12px] font-medium text-[#646b78] dark:text-[#8e8e93] uppercase tracking-[0.04em]">
                  URL Slug
                </label>
                {!entitlements.canUseCustomDomain && (
                  <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#FF9500] dark:text-[#FF9F0A]">
                    <Lock className="w-3 h-3" />
                    Starter+ required
                  </span>
                )}
              </div>
              <div
                className={`mt-1.5 flex items-center h-11 rounded-[12px] border px-3.5 transition-colors bg-[#f7f8fa] dark:bg-[#1c1c1e] ${
                  !entitlements.canUseCustomDomain
                    ? 'border-[#e5e8ed] dark:border-white/[0.08] opacity-75'
                    : slugStatus === 'taken'
                    ? 'border-[#FF3B30] focus-within:ring-2 focus-within:ring-[#FF3B30]/20'
                    : slugStatus === 'free'
                    ? 'border-[#34C759]/60 focus-within:ring-2 focus-within:ring-[#007AFF]/30'
                    : 'border-[#e5e8ed] dark:border-white/[0.1] focus-within:ring-2 focus-within:ring-[#2b8cf2]/30 focus-within:border-[#007AFF]'
                }`}
              >
                <span className="font-mono text-[13px] text-[#8e8e93] shrink-0">{getAppHost()}/</span>
                <input
                  id="ws-slug"
                  value={slug}
                  disabled={!entitlements.canUseCustomDomain}
                  onChange={(e) => {
                    const cleaned = e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9-]/g, '')
                      .replace(/--+/g, '-')
                      .slice(0, 30);
                    setSlug(cleaned);
                  }}
                  onBlur={() => {
                    if (slug.trim()) setSlug(slugify(slug));
                  }}
                  className="flex-1 min-w-0 font-mono text-[14px] text-[#17181c] dark:text-white focus:outline-none bg-transparent disabled:cursor-not-allowed"
                />
              </div>

              {entitlements.canUseCustomDomain && (
                <div className="mt-2 space-y-2">
                  <div className="min-h-[18px] text-[12px]">
                    {slugStatus === 'checking' && (
                      <span className="text-[#8e8e93] inline-flex items-center gap-1.5">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Checking availability...
                      </span>
                    )}
                    {slugStatus === 'free' && (
                      <span className="text-[#34C759] dark:text-[#30D158] font-semibold inline-flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                        Available
                      </span>
                    )}
                    {slugStatus === 'taken' && (
                      <span className="text-[#FF3B30] dark:text-[#FF453A] font-semibold inline-flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Already taken — choose another URL slug
                      </span>
                    )}
                    {slugStatus === 'short' && (
                      <span className="text-[#FF9500] dark:text-[#FF9F0A] font-semibold inline-flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Minimum 4 characters required
                      </span>
                    )}
                  </div>

                  {slugStatus === 'taken' && slugSuggestions.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[12px] text-[#646b78] dark:text-[#8e8e93]">Available:</span>
                      {slugSuggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            triggerHaptic('selection');
                            setSlug(s);
                          }}
                          className="px-2.5 py-1 rounded-[9px] border border-[#e5e8ed] dark:border-white/[0.1] bg-[#f7f8fa] dark:bg-[#1c1c1e] hover:bg-[#ebedf2] dark:hover:bg-white/[0.1] font-mono text-[12px] font-medium text-[#17181c] dark:text-white transition-colors cursor-pointer"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {!entitlements.canUseCustomDomain && (
                <div className="mt-3">
                  <PlanLimitBanner
                    compact
                    title="Custom URL slugs require Starter"
                    description={`Upgrade to Starter or Pro to edit your ${getAppHost()}/yourname address.`}
                    currentPlan={entitlements.planId}
                    requiredPlan="starter"
                  />
                </div>
              )}
              {settingsError && (
                <p className="mt-3 text-[13px] font-medium text-[#FF3B30] dark:text-[#FF453A]">{settingsError}</p>
              )}
              <div className="mt-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={saveSettings}
                  disabled={savingSettings || slugBlocked}
                  className="d21-btn-primary inline-flex items-center gap-2 px-4 h-10 rounded-[12px] text-[13.5px] font-semibold text-white disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer"
                >
                  {savingSettings && <Loader2 className="w-4 h-4 animate-spin text-white" />}
                  Save Settings
                </button>
                {settingsSaved && (
                  <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#34C759] dark:text-[#30D158]">
                    <Check className="w-4 h-4" />
                    Saved
                  </span>
                )}
              </div>
            </div>
            <div className="d21-settings-card rounded-[18px] ring-1 ring-[#FF3B30]/30 bg-white dark:bg-[#141416] p-5">
              <div className="flex items-center gap-3">
                <IosIcon icon={Trash2} color="red" size="row" />
                <div>
                  <h2 className="d21-display text-[16px] font-semibold tracking-[-0.015em] text-[#FF3B30] dark:text-[#FF453A]">Danger Zone</h2>
                  <p className="text-[13px] text-[#646b78] dark:text-[#8e8e93]">Deleting a website removes its content permanently.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('warning');
                  setDeleteConfirmOpen(true);
                }}
                className="mt-4 inline-flex items-center gap-1.5 px-4 h-10 rounded-[12px] bg-[#FF3B30] text-[13.5px] font-semibold text-white hover:bg-[#e0332a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B30]/40 cursor-pointer"
              >
                <Trash2 className="w-4 h-4 text-white" />
                Delete Website
              </button>
            </div>
          </div>
        </ScrollReveal>
      )}
      <ConfirmDialog
        isOpen={deleteConfirmOpen}
        onClose={() => !deletingSite && setDeleteConfirmOpen(false)}
        onConfirm={async () => {
          setDeletingSite(true);
          try {
            const ok = await deleteWebsite(site.id);
            if (!ok) {
              iosToast.error('Delete Failed', 'Could not delete website. Please try again.');
              return;
            }
            await globalMutate('my-websites');
            iosToast.deleted('Website Deleted', `"${site.name}" has been removed.`);
            navigate('/dashboard/websites');
          } finally {
            setDeletingSite(false);
            setDeleteConfirmOpen(false);
          }
        }}
        title={`Delete "${site.name}"?`}
        description="Deleting a website removes its content permanently. This cannot be undone."
        confirmLabel="Delete Website"
        isBusy={deletingSite}
      />
      {previewOpen && <WebsitePreviewModal websiteId={site.id} onClose={() => setPreviewOpen(false)} />}
    </div>
  );
};

const WebsiteOverview: React.FC<{
  siteId: string;
  canUseAnalytics: boolean;
  onOpenAnalytics: () => void;
  onOpenSettings: () => void;
}> = ({ siteId, canUseAnalytics, onOpenAnalytics, onOpenSettings }) => {
  const { data } = useSWR(
    canUseAnalytics ? ['website-analytics', siteId] : null,
    () => StorageService.getAnalyticsSummary(siteId),
  );
  const cards: { label: string; value: number; icon: React.ElementType; color: IosIconColor }[] = [
    { label: 'Total Visitors', value: data?.unique_visitors ?? 0, icon: Globe, color: 'teal' },
    { label: 'Website Views', value: data?.total_views ?? 0, icon: Eye, color: 'blue' },
    { label: 'WhatsApp Clicks', value: data?.whatsapp_clicks ?? 0, icon: Share2, color: 'green' },
    { label: 'Call Clicks', value: data?.call_clicks ?? 0, icon: BarChart3, color: 'orange' },
  ];
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
      {cards.map((k, idx) => (
        <ScrollReveal
          key={k.label}
          direction="down"
          distance={26}
          delay={idx * 0.05}
          amount={0.1}
          margin="0px 0px 0px 0px"
        >
          <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] p-4 h-full">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#646b78] dark:text-[#8e8e93]">{k.label}</p>
              <IosIcon icon={k.icon} color={k.color} size="compact" />
            </div>
            <p className="d21-display mt-2 text-[22px] font-bold tracking-[-0.025em] text-[#17181c] dark:text-white tabular-nums">
              {k.value.toLocaleString()}
            </p>
          </div>
        </ScrollReveal>
      ))}
      <ScrollReveal direction="down" distance={28} delay={0.1} amount={0.05} margin="0px 0px 0px 0px" className="col-span-2 lg:col-span-4">
        <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] p-5">
          <h2 className="d21-display text-[16px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white">Quick Actions</h2>
          <div className="mt-3 flex flex-wrap gap-2.5">
            <Link
              to={`/dashboard/websites/${siteId}/edit`}
              onClick={() => triggerHaptic('selection')}
              className="d21-btn-primary inline-flex items-center gap-1.5 px-4 h-10 rounded-[12px] text-[13.5px] font-semibold text-white"
            >
              <FileText className="w-4 h-4 text-white" />
              Edit Content &amp; Design
            </Link>
            <button
              type="button"
              onClick={onOpenAnalytics}
              className="inline-flex items-center gap-2 px-3.5 h-10 rounded-[12px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[13.5px] font-medium text-[#17181c] dark:text-[#f4f4f5] transition-colors cursor-pointer"
            >
              <IosIcon icon={BarChart3} color="orange" size="compact" />
              View Analytics
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-2 px-3.5 h-10 rounded-[12px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[13.5px] font-medium text-[#17181c] dark:text-[#f4f4f5] transition-colors cursor-pointer"
            >
              <IosIcon icon={Settings} color="gray" size="compact" />
              Settings
            </button>
          </div>
        </div>
      </ScrollReveal>
    </div>
  );
};

const WebsiteAnalytics: React.FC<{ websiteId: string }> = ({ websiteId }) => {
  const { data } = useSWR(['website-analytics', websiteId], () => StorageService.getAnalyticsSummary(websiteId));
  const cards: { label: string; value: number; icon: React.ElementType; color: IosIconColor }[] = [
    { label: 'Total Views', value: data?.total_views ?? 0, icon: Eye, color: 'blue' },
    { label: 'Unique Visitors', value: data?.unique_visitors ?? 0, icon: Globe, color: 'teal' },
    { label: 'WhatsApp Clicks', value: data?.whatsapp_clicks ?? 0, icon: Share2, color: 'green' },
    { label: 'Call Clicks', value: data?.call_clicks ?? 0, icon: BarChart3, color: 'orange' },
    { label: 'Product Views', value: data?.product_clicks ?? 0, icon: LayoutTemplate, color: 'purple' },
    { label: 'Link Clicks', value: data?.link_clicks ?? 0, icon: ExternalLink, color: 'indigo' },
  ];
  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5">
      {cards.map((k, idx) => (
        <ScrollReveal
          key={k.label}
          direction={idx % 3 === 0 ? 'left' : idx % 3 === 2 ? 'right' : 'down'}
          distance={26}
          delay={(idx % 3) * 0.05}
          amount={0.1}
          margin="0px 0px 0px 0px"
        >
          <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] p-4 h-full">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#646b78] dark:text-[#8e8e93]">{k.label}</p>
              <IosIcon icon={k.icon} color={k.color} size="compact" />
            </div>
            <p className="d21-display mt-2 text-[22px] font-bold tracking-[-0.025em] text-[#17181c] dark:text-white tabular-nums">
              {k.value.toLocaleString()}
            </p>
          </div>
        </ScrollReveal>
      ))}
    </div>
  );
};
