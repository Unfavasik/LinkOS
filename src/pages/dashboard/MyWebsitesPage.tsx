import React, { useState } from 'react';
import { Link, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import {
  Globe,
  Plus,
  Eye,
  ExternalLink,
  MoreHorizontal,
  LayoutTemplate,
  RefreshCw,
  Trash2,
  Pencil,
  Lock,
  ShieldAlert,
  LifeBuoy,
  PauseCircle,
  Crown,
  ArrowLeftRight,
} from 'lucide-react';
import useSWR from 'swr';
import { Button } from '@astryxdesign/core/Button';
import { Badge } from '@astryxdesign/core/Badge';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import {
  fetchMyWebsites,
  deleteWebsite,
  setWebsiteStatus,
  selectActivePlanWebsite,
  summarize,
  type WebsiteSummary,
} from '../../lib/websites';
import { isSiteEffectivelySuspended } from '../../lib/suspension';
import { WebsitePreviewModal } from '../../components/dashboard/WebsitePreviewModal';
import { PlanLifecycleBanner } from '../../components/dashboard/PlanLifecycleBanner';
import { IosIcon } from '../../components/common/IosIcon';
import { HairlineAccent } from '../../components/hairline/HairlineAccent';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { PlanLimitBanner } from '../../components/common/PlanUpgradeGate';
import { planDrawer } from '../../lib/planDrawerStore';
import { SkeletonCardGrid } from '../../components/common/Skeleton';
import {
  PlanLimitError,
  usePlanEntitlements,
  nextUpgradeTier,
  planDisplayName,
  type PlanTier,
} from '../../lib/planLimits';
import { summarizePlanWebsiteUsage } from '../../lib/planLifecycle';
import { displaySlugUrl } from '../../lib/siteConfig';
import { iosToast } from '../../lib/iosToastStore';
import type { Profile } from '../../types';

const timeAgo = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

const WebsiteCard: React.FC<{
  site: WebsiteSummary;
  isSuspended: boolean;
  currentPlan: PlanTier;
  renewalTargetPlan: 'starter' | 'pro';
  liveLimit: number | null;
  onChanged: () => void;
}> = ({ site, isSuspended, currentPlan, renewalTargetPlan, liveLimit, onChanged }) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [menuOpen, setMenuOpen] = useState(false);
  const siteKey = site.slug || site.id;
  const previewOpen = searchParams.get('preview') === siteKey;
  const setPreviewOpen = (open: boolean) => {
    const updated = new URLSearchParams(searchParams);
    if (open) updated.set('preview', siteKey);
    else updated.delete('preview');
    setSearchParams(updated, { replace: true });
  };
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [swapping, setSwapping] = useState(false);

  const handleMakeActive = async () => {
    if (swapping) return;
    setSwapping(true);
    try {
      const res = await selectActivePlanWebsite(site.id);
      if (!res.ok) {
        iosToast.error('Could Not Switch Site', res.error || 'Please try again.');
        return;
      }
      iosToast.published(
        'Active Website Updated',
        `"${site.name}" is now live under your ${planDisplayName(currentPlan)} plan.`,
      );
      onChanged();
    } catch (err) {
      console.error('[LinkOS:MyWebsitesPage.handleMakeActive]', err);
      iosToast.error('Could Not Switch Site', 'Please try again.');
    } finally {
      setSwapping(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      const ok = await deleteWebsite(site.id);
      if (!ok) {
        iosToast.error('Delete Failed', 'Could not delete website. Please try again.');
        return;
      }
      iosToast.deleted('Website Deleted', `"${site.name}" has been removed.`);
      onChanged();
    } catch (err) {
      console.error('[LinkOS:MyWebsitesPage.handleConfirmDelete]', err);
      iosToast.error('Delete Failed', 'Could not delete website. Please try again.');
    } finally {
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  if (isSuspended) {
    const supportHref = `/help/contact?subject=${encodeURIComponent(
      `Suspended website: ${site.name} (/${site.slug})`,
    )}`;
    return (
      <div className="group relative rounded-2xl border border-[#FF3B30]/45 dark:border-[#FF453A]/50 bg-[#FFF5F5] dark:bg-[#2C1416] overflow-hidden shadow-[0_1px_4px_rgba(255,59,48,0.08)]">
        <div className="relative h-36 overflow-hidden bg-[#FFE4E6] dark:bg-[#3A1A1D]">
          <img
            src={site.cover}
            alt={`${site.name} preview`}
            className="w-full h-full object-cover opacity-55 grayscale-[35%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#991B1B]/65 via-[#FF3B30]/15 to-transparent" />
          <div className="absolute top-3 left-3">
            <Badge
              variant="error"
              label="Suspended"
              icon={<ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />}
            />
          </div>
        </div>

        <div className="p-4">
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold tracking-[-0.01em] text-[#991B1B] dark:text-[#FCA5A5]">
              {site.name}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[#B91C1C]/80 dark:text-[#FCA5A5]/80 truncate">
              <LayoutTemplate className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {site.template_name}
            </p>
            <p className="mt-1 font-mono text-[12px] text-[#B91C1C] dark:text-[#FCA5A5] line-through truncate">
              {displaySlugUrl(site.slug)}
            </p>
          </div>

          <div className="mt-2.5 rounded-xl border border-[#FF3B30]/25 dark:border-[#FF453A]/35 bg-white/85 dark:bg-[#1C1C1E]/90 px-3 py-2 text-[12px] leading-[1.4] text-[#991B1B] dark:text-[#FCA5A5]">
            This website has been suspended by administration and is offline.
            {site.suspended_at ? ` (${timeAgo(site.suspended_at)})` : ''}
          </div>

          <div className="mt-3 flex items-center gap-2">
            {confirmingDelete ? (
              <>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={deleting}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl bg-[#FF3B30] text-[13px] font-semibold text-white hover:bg-[#e0332a] disabled:opacity-60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B30]"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {deleting ? 'Deleting...' : 'Confirm Delete'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  disabled={deleting}
                  className="inline-flex items-center justify-center h-9 px-3.5 rounded-xl border border-[#E5E5EA] bg-white text-[13px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                <Link
                  to={supportHref}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl bg-[#007AFF] text-[13px] font-semibold text-white hover:bg-[#0066D6] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
                >
                  <LifeBuoy className="w-3.5 h-3.5" aria-hidden="true" />
                  Contact Support
                </Link>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#FF3B30]/35 bg-white text-[13px] font-semibold text-[#FF3B30] hover:bg-[#FF3B30] hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B30]"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Delete
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (site.plan_paused) {
    const renewalLabel = planDisplayName(renewalTargetPlan);
    return (
      <div
        data-testid="website-card-plan-paused"
        className="group relative rounded-2xl border border-[#FF9500]/45 dark:border-[#FF9F0A]/50 bg-[#FFFBF2] dark:bg-[#2B2110] overflow-hidden"
      >
        <div className="relative h-36 overflow-hidden bg-[#FEF3C7] dark:bg-[#3A2B12]">
          <img
            src={site.cover}
            alt={`${site.name} preview`}
            className="w-full h-full object-cover opacity-70 grayscale-[20%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#78350F]/60 via-[#FF9500]/10 to-transparent" />
          <div className="absolute top-3 left-3">
            <Badge
              variant="warning"
              label="Paused · Plan Limit"
              icon={<PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />}
            />
          </div>
        </div>

        <div className="p-4">
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E] dark:text-[#F5F5F7]">
              {site.name}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[#6B7280] dark:text-[#98989D] truncate">
              <LayoutTemplate className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {site.template_name}
            </p>
            <p className="mt-1 font-mono text-[12px] text-[#92400E] dark:text-[#FCD34D] truncate">
              {displaySlugUrl(site.slug)}
            </p>
          </div>

          <p className="mt-2.5 text-[12px] leading-[1.45] text-[#78350F] dark:text-[#FDE68A]">
            Safely paused — all pages and products are preserved. Make this your active site ({liveLimit ?? 1} live on {planDisplayName(currentPlan)}) or renew {renewalLabel} to bring all sites back online.
          </p>

          {confirmingDelete ? (
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl bg-[#FF3B30] text-[13px] font-semibold text-white hover:bg-[#e0332a] disabled:opacity-60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B30]"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                disabled={deleting}
                className="inline-flex items-center justify-center h-9 px-3 rounded-xl border border-[#E5E5EA] bg-white text-[13px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleMakeActive}
                  disabled={swapping}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-[13px] font-semibold text-white disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                  {swapping ? 'Switching...' : 'Make Active Site'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    planDrawer.open({
                      title: `Renew ${renewalLabel} to Restore "${site.name}"`,
                      description: `Renewing ${renewalLabel} automatically unpauses all your websites and restores full features without losing any data.`,
                      currentPlan,
                      requiredPlan: renewalTargetPlan,
                      highlights: [
                        'Auto-restores paused websites',
                        'All products & designs intact',
                        renewalTargetPlan === 'pro' ? 'Up to 5 live websites' : 'Up to 3 live websites',
                      ],
                      source: 'paused-website-card',
                    })
                  }
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl border border-[#FF9500]/45 dark:border-[#FF9F0A]/50 bg-white dark:bg-[#1C1C1E] hover:bg-[#FEF3C7] dark:hover:bg-[#3A2B12] text-[13px] font-semibold text-[#B45309] dark:text-[#FCD34D] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9500]"
                >
                  <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                  Renew
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 pt-0.5 text-[12px] font-medium text-[#6B7280] dark:text-[#98989D]">
                <Link
                  to={`/dashboard/websites/${site.slug || site.id}/edit`}
                  className="inline-flex items-center gap-1 min-h-[28px] px-1 rounded-md hover:text-[#007AFF] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
                >
                  <Pencil className="w-3 h-3" aria-hidden="true" />
                  Edit draft
                </Link>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="inline-flex items-center gap-1 min-h-[28px] px-1 rounded-md text-[#FF3B30] hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B30]"
                >
                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                  Delete
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="group relative rounded-2xl border border-[#E5E5EA] bg-white overflow-hidden">
      <Link to={`/dashboard/websites/${site.slug || site.id}`} className="block">
        <div className="relative h-36 overflow-hidden bg-[#F2F2F7]">
          <img src={site.cover} alt={`${site.name} preview`} className="w-full h-full object-cover" />
          <span
            className={`absolute top-3 left-3 inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
              site.status === 'live' ? 'bg-[#34C759] text-white' : 'bg-[#FF9500] text-white'
            }`}
          >
            {site.status === 'live' ? 'Live' : 'Draft'}
          </span>
        </div>
      </Link>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link to={`/dashboard/websites/${site.slug || site.id}`} className="block truncate text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E] hover:text-[#007AFF]">
              {site.name}
            </Link>
            <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[#6B7280] truncate">
              <LayoutTemplate className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {site.template_name}
            </p>
            <p className="mt-1 font-mono text-[12px] text-[#007AFF] truncate">{displaySlugUrl(site.slug)}</p>
          </div>
          <div className="relative shrink-0">
            <button
              type="button"
              aria-label="More actions"
              onClick={() => setMenuOpen((v) => !v)}
              className="min-w-[28px] min-h-[28px] p-1.5 rounded-lg text-[#8E8E93] hover:bg-[#F2F2F7] hover:text-[#1C1C1E] inline-flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
            >
              <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-9 z-10 w-48 rounded-2xl border border-[#E5E5EA] bg-white py-1.5 text-[14px] font-medium text-[#1C1C1E] divide-y divide-[#E5E5EA] shadow-lg">
                <button
                  type="button"
                  className="w-full px-3 py-2 text-left hover:bg-[#F2F2F7] flex items-center gap-2.5"
                  onClick={async () => {
                    setMenuOpen(false);
                    const nextStatus = site.status === 'live' ? 'draft' : 'live';
                    try {
                      const ok = await setWebsiteStatus(site.id, nextStatus);
                      if (!ok) {
                        iosToast.error('Update Failed', 'Could not update website status.');
                        return;
                      }
                      if (nextStatus === 'live') {
                        iosToast.published('Website Published', `"${site.name}" is now live.`);
                      } else {
                        iosToast.unpublished('Website Unpublished', `"${site.name}" moved to draft.`);
                      }
                      onChanged();
                    } catch (err) {
                      if (err instanceof PlanLimitError) {
                        iosToast.error('Live Website Limit', err.message);
                        planDrawer.open({
                          title: 'Live Website Limit Reached',
                          description: err.message,
                          currentPlan,
                          requiredPlan: renewalTargetPlan,
                          source: 'my-websites-publish-menu',
                        });
                      } else {
                        iosToast.error('Update Failed', 'Could not update website status.');
                      }
                    }
                  }}
                >
                  <IosIcon icon={Globe} color={site.status === 'live' ? 'red' : 'green'} size="compact" />
                  <span>{site.status === 'live' ? 'Unpublish' : 'Publish'}</span>
                </button>
                <button
                  type="button"
                  className="w-full px-3 py-2 text-left hover:bg-[#F2F2F7] flex items-center gap-2.5"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate(`/dashboard/websites/${site.slug || site.id}/edit`);
                  }}
                >
                  <IosIcon icon={Pencil} color="blue" size="compact" />
                  <span>Edit website</span>
                </button>
                <button
                  type="button"
                  className="w-full px-3 py-2 text-left hover:bg-[#F2F2F7] flex items-center gap-2.5 text-[#FF3B30]"
                  onClick={() => {
                    setMenuOpen(false);
                    setConfirmingDelete(true);
                  }}
                >
                  <IosIcon icon={Trash2} color="red" size="compact" />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>
        </div>

        <p className="mt-2 text-[12px] text-[#6B7280]">Updated {timeAgo(site.updated_at)}</p>

        {confirmingDelete ? (
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl bg-[#FF3B30] text-[13px] font-semibold text-white hover:bg-[#e0332a] disabled:opacity-60 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {deleting ? 'Deleting...' : 'Confirm Delete'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              disabled={deleting}
              className="inline-flex items-center justify-center h-9 px-3 rounded-xl border border-[#E5E5EA] text-[13px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="mt-3 flex items-center gap-2">
            <Link
              to={`/dashboard/websites/${site.slug || site.id}`}
              className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl bg-[#007AFF] text-[13px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
            >
              Manage
            </Link>
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl border border-[#E5E5EA] text-[13px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
            >
              <Eye className="w-3.5 h-3.5 text-[#007AFF]" />
              Preview
            </button>
            <Link
              to={`/dashboard/websites/${site.slug || site.id}/edit`}
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl border border-[#E5E5EA] text-[13px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
            >
              <Pencil className="w-3.5 h-3.5 text-[#007AFF]" />
              Edit
            </Link>
            {site.status === 'live' && (
              <a
                href={`/site/${site.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl border border-[#E5E5EA] text-[13px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#30B0C7]" />
                Visit
              </a>
            )}
          </div>
        )}
      </div>
      {previewOpen && <WebsitePreviewModal websiteId={site.id} onClose={() => setPreviewOpen(false)} />}
    </div>
  );
};

export const MyWebsitesPage: React.FC = () => {
  const outletCtx = useOutletContext<{ profile: Profile | null } | null>();
  const profile = outletCtx?.profile ?? null;
  const { entitlements, lifecycle } = usePlanEntitlements(profile);
  const { data: sites, isLoading, mutate } = useSWR('my-websites', fetchMyWebsites);
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'draft' | 'paused' | 'suspended'>('all');

  const list = (sites ?? []).map(summarize);
  const usage = summarizePlanWebsiteUsage(
    list.map((s) => ({ ...s, is_suspended: isSiteEffectivelySuspended(s, profile) })),
    entitlements.websiteLimit,
  );
  const suspendedCount = usage.suspendedCount;
  const pausedCount = usage.planPausedCount;
  const liveCount = usage.liveCount;
  const draftCount = usage.draftCount;
  const atWebsiteLimit =
    entitlements.websiteLimit !== null && list.length >= entitlements.websiteLimit;
  const upgradeTarget = nextUpgradeTier(entitlements.planId) || 'pro';

  const filteredList =
    statusFilter === 'all'
      ? list
      : list.filter((s) => {
          const siteSuspended = isSiteEffectivelySuspended(s, profile);
          if (statusFilter === 'suspended') return siteSuspended;
          if (statusFilter === 'paused') return !siteSuspended && s.plan_paused;
          if (statusFilter === 'live') return !siteSuspended && !s.plan_paused && s.status === 'live';
          return !siteSuspended && !s.plan_paused && s.status !== 'live';
        });

  const filterOptions: Array<{ value: 'all' | 'live' | 'draft' | 'paused' | 'suspended'; label: string }> = [
    { value: 'all', label: `All (${list.length})` },
    { value: 'live', label: `Live (${liveCount})` },
    ...(pausedCount > 0 ? [{ value: 'paused' as const, label: `Paused (${pausedCount})` }] : []),
    { value: 'draft', label: `Draft (${draftCount})` },
    ...(suspendedCount > 0 ? [{ value: 'suspended' as const, label: `Suspended (${suspendedCount})` }] : []),
  ];

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto rounded-2xl bg-[var(--ios-background)]">
      <ScrollReveal direction="left" distance={34} amount={0.1}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <IosIcon icon={Globe} color="teal" size="feature" />
            <div>
              <Heading level={1} className="ios-page-title">
                My Websites
              </Heading>
              <Text type="supporting" color="secondary" as="p" hasTabularNumbers className="mt-0.5">
                {entitlements.websiteLimit === null
                  ? `${list.length} website${list.length === 1 ? '' : 's'} · Unlimited on ${entitlements.planName} plan`
                  : `${list.length} of ${entitlements.websiteLimit} website${entitlements.websiteLimit === 1 ? '' : 's'} used on ${entitlements.planName} plan`}
              </Text>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            {list.length > 0 && (
              <div
                role="tablist"
                aria-label="Filter websites by status"
                className="inline-flex items-center gap-1 rounded-xl border border-[#E5E5EA] bg-white p-1 overflow-x-auto max-w-full"
              >
                {filterOptions.map((opt) => {
                  const active = statusFilter === opt.value;
                  const isSuspendedTab = opt.value === 'suspended';
                  const isPausedTab = opt.value === 'paused';
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setStatusFilter(opt.value)}
                      className={`shrink-0 whitespace-nowrap rounded-lg min-h-[28px] px-2.5 py-1 text-[12px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] ${
                        active
                          ? isSuspendedTab
                            ? 'bg-[#FF3B30] text-white'
                            : isPausedTab
                            ? 'bg-[#FF9500] text-white'
                            : 'bg-[#007AFF] text-white'
                          : isSuspendedTab
                          ? 'text-[#FF3B30] hover:bg-[#FFF5F5] dark:hover:bg-[#2C1416]'
                          : isPausedTab
                          ? 'text-[#B45309] dark:text-[#FCD34D] hover:bg-[#FFFBF2] dark:hover:bg-[#2B2110]'
                          : 'text-[#3C3C43] hover:bg-[#F2F2F7]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}
            <Button
              variant="secondary"
              size="sm"
              label="Refresh"
              icon={<RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />}
              onClick={() => mutate()}
            />
          </div>
        </div>
      </ScrollReveal>

      <PlanLifecycleBanner
        lifecycle={lifecycle}
        entitlements={entitlements}
        liveWebsiteCount={liveCount}
        pausedWebsiteCount={pausedCount}
        totalWebsiteCount={list.length}
        hideManageSitesLink
        className="mt-4"
      />

      {atWebsiteLimit && pausedCount === 0 && !lifecycle.isExpired && (
        <div className="mt-4">
          <PlanLimitBanner
            title="Website limit reached"
            usageText={`${list.length} / ${entitlements.websiteLimit} websites`}
            description={`Your ${entitlements.planName} plan supports up to ${entitlements.websiteLimit} website${entitlements.websiteLimit === 1 ? '' : 's'}. Delete an existing site or upgrade to ${planDisplayName(upgradeTarget)} to create more.`}
            currentPlan={entitlements.planId}
            requiredPlan={upgradeTarget}
          />
        </div>
      )}

      {isLoading ? (
        <SkeletonCardGrid count={3} className="mt-8" />
      ) : list.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#E5E5EA] bg-white py-12 text-center px-4">
          <HairlineAccent
            figure="exploded"
            surface="white"
            label="Layered storefront builder"
            className="mx-auto max-w-[200px]"
          />
          <Heading level={2} className="mt-3 text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
            Your websites will appear here
          </Heading>
          <Text type="supporting" color="secondary" as="p" className="mt-1 max-w-sm mx-auto">
            Create your first website using one of our ready-made templates.
          </Text>
          <div className="mt-5 flex items-center justify-center gap-3">
            <Link
              to="/dashboard/websites/new"
              className="inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-[#007AFF] text-[14px] font-semibold text-white hover:bg-[#0066D6] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
            >
              <Plus className="w-4 h-4 text-white" aria-hidden="true" />
              Create Website
            </Link>
            <Link
              to="/dashboard/templates"
              className="inline-flex items-center gap-2 px-5 h-10 rounded-xl border border-[#E5E5EA] bg-white text-[14px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
            >
              Browse Templates
            </Link>
          </div>
        </div>
      ) : filteredList.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#E5E5EA] bg-white py-12 text-center px-4">
          <HairlineAccent
            figure="exploded"
            surface="white"
            label="No matching websites"
            className="mx-auto max-w-[180px]"
          />
          <Heading level={2} className="mt-3 text-[16px] font-semibold text-[#1C1C1E]">
            No {statusFilter} websites right now
          </Heading>
          <Text type="supporting" color="secondary" as="p" className="mt-1">
            Switch back to view all sites or publish a draft when it is ready.
          </Text>
          <div className="mt-4 flex justify-center">
            <Button
              variant="secondary"
              size="sm"
              label="Show all websites"
              onClick={() => setStatusFilter('all')}
            />
          </div>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredList.map((site, idx) => (
            <ScrollReveal
              key={site.id}
              direction={idx % 3 === 0 ? 'left' : idx % 3 === 2 ? 'right' : 'down'}
              distance={32}
              delay={(idx % 3) * 0.05}
              amount={0.1}
              margin="0px 0px 0px 0px"
            >
              <WebsiteCard
                site={site}
                isSuspended={isSiteEffectivelySuspended(site, profile)}
                currentPlan={entitlements.planId}
                renewalTargetPlan={lifecycle.renewalTargetPlan}
                liveLimit={entitlements.websiteLimit}
                onChanged={() => mutate()}
              />
            </ScrollReveal>
          ))}
          <ScrollReveal direction="down" distance={30} amount={0.1} margin="0px 0px 0px 0px">
            {atWebsiteLimit ? (
              <button
                type="button"
                onClick={() =>
                  planDrawer.open({
                    title: 'Website limit reached',
                    description: `Your ${entitlements.planName} plan supports up to ${entitlements.websiteLimit} website${entitlements.websiteLimit === 1 ? '' : 's'}. Upgrade to ${planDisplayName(upgradeTarget)} to create more websites.`,
                    currentPlan: entitlements.planId,
                    requiredPlan: upgradeTarget === 'starter' ? 'starter' : 'pro',
                    highlights: ['Up to 3 websites on Starter', 'Up to 5 websites on Pro', 'Instant publishing'],
                    source: 'my-websites-limit-card',
                  })
                }
                className="w-full flex min-h-[260px] flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-[#FF9500]/50 dark:border-[#FF9F0A]/50 bg-[#FFFBF2] dark:bg-[#2B2110] px-5 text-center text-[#1C1C1E] dark:text-[#F5F5F7] hover:border-[#FF9500] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9500]"
              >
                <IosIcon icon={Lock} color="orange" size="feature" />
                <span className="text-[15px] font-semibold">Website Limit Reached</span>
                <span className="text-[13px] text-[#6B7280] dark:text-[#FDE68A] max-w-[220px] leading-[1.45]">
                  Upgrade to {planDisplayName(upgradeTarget)} to create more websites.
                </span>
              </button>
            ) : (
              <Link
                to="/dashboard/websites/new"
                className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#C7C7CC] bg-white text-[#1C1C1E] hover:border-[#007AFF] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
              >
                <IosIcon icon={Plus} color="blue" size="feature" />
                <span className="text-[15px] font-semibold">Create New Website</span>
                <span className="text-[13px] text-[#6B7280]">Pick a template and make it yours</span>
              </Link>
            )}
          </ScrollReveal>
        </div>
      )}
    </div>
  );
};
