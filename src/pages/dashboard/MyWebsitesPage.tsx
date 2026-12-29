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
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { displaySlugUrl } from '../../lib/siteConfig';
import { iosToast } from '../../lib/iosToastStore';
import { triggerHaptic } from '../../lib/haptics';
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
      <div className="d21-settings-card group relative rounded-[18px] ring-1 ring-[#FF3B30]/40 bg-[#FFF5F5] dark:bg-[#2C1416] overflow-hidden">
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
            <p className="d21-display truncate text-[15.5px] font-semibold tracking-[-0.015em] text-[#991B1B] dark:text-[#FCA5A5]">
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

          <div className="mt-2.5 rounded-[12px] border border-[#FF3B30]/25 dark:border-[#FF453A]/35 bg-white/85 dark:bg-[#141416]/90 px-3 py-2 text-[12px] leading-[1.4] text-[#991B1B] dark:text-[#FCA5A5]">
            This website has been suspended by administration and is offline.
            {site.suspended_at ? ` (${timeAgo(site.suspended_at)})` : ''}
          </div>

          <div className="mt-3 flex items-center gap-2">
            {confirmingDelete ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('warning');
                    void handleConfirmDelete();
                  }}
                  disabled={deleting}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-[11px] bg-[#FF3B30] text-[13px] font-semibold text-white hover:bg-[#e0332a] disabled:opacity-60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B30]"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {deleting ? 'Deleting...' : 'Confirm Delete'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
                    setConfirmingDelete(false);
                  }}
                  disabled={deleting}
                  className="inline-flex items-center justify-center h-9 px-3.5 rounded-[11px] bg-white dark:bg-white/[0.1] d21-settings-card text-[13px] font-medium text-[#17181c] dark:text-white hover:bg-[#f7f8fa] dark:hover:bg-white/[0.16] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                <Link
                  to={supportHref}
                  onClick={() => triggerHaptic('selection')}
                  className="d21-btn-primary flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-[11px] text-[13px] font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
                >
                  <LifeBuoy className="w-3.5 h-3.5" aria-hidden="true" />
                  Contact Support
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('warning');
                    setConfirmingDelete(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-[11px] border border-[#FF3B30]/35 bg-white dark:bg-[#141416] text-[13px] font-semibold text-[#FF3B30] hover:bg-[#FF3B30] hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B30]"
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
        className="d21-settings-card group relative rounded-[18px] ring-1 ring-[#FF9500]/40 bg-[#FFFBF2] dark:bg-[#241B0E] overflow-hidden"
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
            <p className="d21-display truncate text-[15.5px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white">
              {site.name}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[#646b78] dark:text-[#8e8e93] truncate">
              <LayoutTemplate className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {site.template_name}
            </p>
            <p className="mt-1 font-mono text-[12px] text-[#92400E] dark:text-[#FBBF24] truncate">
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
                onClick={() => {
                  triggerHaptic('warning');
                  void handleConfirmDelete();
                }}
                disabled={deleting}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-[11px] bg-[#FF3B30] text-[13px] font-semibold text-white hover:bg-[#e0332a] disabled:opacity-60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B30]"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  setConfirmingDelete(false);
                }}
                disabled={deleting}
                className="inline-flex items-center justify-center h-9 px-3 rounded-[11px] bg-white dark:bg-white/[0.1] d21-settings-card text-[13px] font-medium text-[#17181c] dark:text-white hover:bg-[#f7f8fa] dark:hover:bg-white/[0.16] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
                    void handleMakeActive();
                  }}
                  disabled={swapping}
                  className="d21-btn-primary flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-[11px] text-[13px] font-semibold text-white disabled:opacity-60 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
                  {swapping ? 'Switching...' : 'Make Active Site'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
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
                    });
                  }}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-[11px] border border-[#FF9500]/45 dark:border-[#FF9F0A]/50 bg-white dark:bg-[#141416] hover:bg-[#FEF3C7] dark:hover:bg-[#3A2B12] text-[13px] font-semibold text-[#B45309] dark:text-[#FBBF24] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9500]"
                >
                  <Crown className="w-3.5 h-3.5" aria-hidden="true" />
                  Renew
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 pt-0.5 text-[12px] font-medium text-[#646b78] dark:text-[#8e8e93]">
                <Link
                  to={`/dashboard/websites/${site.slug || site.id}/edit`}
                  onClick={() => triggerHaptic('selection')}
                  className="inline-flex items-center gap-1 min-h-[28px] px-1 rounded-md hover:text-[#007AFF] dark:hover:text-[#0A84FF] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
                >
                  <Pencil className="w-3 h-3" aria-hidden="true" />
                  Edit draft
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('warning');
                    setConfirmingDelete(true);
                  }}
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
    <div className="d21-settings-card group relative rounded-[18px] bg-white dark:bg-[#141416] overflow-hidden">
      <Link to={`/dashboard/websites/${site.slug || site.id}`} onClick={() => triggerHaptic('selection')} className="block">
        <div className="relative h-36 overflow-hidden bg-[#f7f8fa] dark:bg-[#1c1c1e]">
          <img src={site.cover} alt={`${site.name} preview`} className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300" />
          <span
            className={`absolute top-3 left-3 inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold shadow-xs ${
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
            <Link
              to={`/dashboard/websites/${site.slug || site.id}`}
              onClick={() => triggerHaptic('selection')}
              className="d21-display block truncate text-[15.5px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white hover:text-[#007AFF] dark:hover:text-[#0A84FF] transition-colors"
            >
              {site.name}
            </Link>
            <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[#646b78] dark:text-[#8e8e93] truncate">
              <LayoutTemplate className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {site.template_name}
            </p>
            <p className="mt-1 font-mono text-[12px] text-[#007AFF] dark:text-[#0A84FF] truncate">{displaySlugUrl(site.slug)}</p>
          </div>
          <div className="relative shrink-0">
            <button
              type="button"
              aria-label="More actions"
              onClick={() => {
                triggerHaptic('selection');
                setMenuOpen((v) => !v);
              }}
              className="min-w-[30px] min-h-[30px] p-1.5 rounded-lg text-[#646b78] dark:text-[#8e8e93] hover:bg-[#f7f8fa] dark:hover:bg-white/[0.08] hover:text-[#17181c] dark:hover:text-white inline-flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
            >
              <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
            </button>
            {menuOpen && (
              <div className="d21-settings-card ios-modal-solid absolute right-0 top-9 z-20 w-48 rounded-[16px] bg-white dark:bg-[#1c1c1e] overflow-hidden text-[13.5px] font-medium text-[#17181c] dark:text-[#f4f4f5] shadow-xl">
                <button
                  type="button"
                  className="relative w-full px-3.5 py-2.5 text-left hover:bg-[#f7f8fa] dark:hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                  onClick={async () => {
                    triggerHaptic('selection');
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
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 left-[46px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]" />
                </button>
                <button
                  type="button"
                  className="relative w-full px-3.5 py-2.5 text-left hover:bg-[#f7f8fa] dark:hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                  onClick={() => {
                    triggerHaptic('selection');
                    setMenuOpen(false);
                    navigate(`/dashboard/websites/${site.slug || site.id}/edit`);
                  }}
                >
                  <IosIcon icon={Pencil} color="blue" size="compact" />
                  <span>Edit website</span>
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 left-[46px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]" />
                </button>
                <button
                  type="button"
                  className="w-full px-3.5 py-2.5 text-left hover:bg-[#FF3B30]/[0.08] flex items-center gap-2.5 text-[#FF3B30] dark:text-[#FF453A] cursor-pointer"
                  onClick={() => {
                    triggerHaptic('warning');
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

        <p className="mt-2 text-[12px] text-[#646b78] dark:text-[#8e8e93]">Updated {timeAgo(site.updated_at)}</p>

        {confirmingDelete ? (
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('warning');
                void handleConfirmDelete();
              }}
              disabled={deleting}
              className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-[11px] bg-[#FF3B30] text-[13px] font-semibold text-white hover:bg-[#e0332a] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {deleting ? 'Deleting...' : 'Confirm Delete'}
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('selection');
                setConfirmingDelete(false);
              }}
              disabled={deleting}
              className="inline-flex items-center justify-center h-9 px-3 rounded-[11px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[13px] font-medium text-[#17181c] dark:text-[#f4f4f5] transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="mt-3 flex items-center gap-1.5">
            <Link
              to={`/dashboard/websites/${site.slug || site.id}`}
              onClick={() => triggerHaptic('selection')}
              className="d21-btn-primary flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-[11px] text-[13px] font-semibold text-white"
            >
              Manage
            </Link>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('selection');
                setPreviewOpen(true);
              }}
              className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-[11px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[13px] font-medium text-[#17181c] dark:text-[#f4f4f5] transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
              Preview
            </button>
            <Link
              to={`/dashboard/websites/${site.slug || site.id}/edit`}
              onClick={() => triggerHaptic('selection')}
              className="inline-flex items-center justify-center gap-1 h-9 px-2.5 rounded-[11px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[13px] font-medium text-[#17181c] dark:text-[#f4f4f5] transition-colors"
            >
              <Pencil className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
              Edit
            </Link>
            {site.status === 'live' && (
              <a
                href={`/site/${site.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => triggerHaptic('selection')}
                className="inline-flex items-center justify-center gap-1 h-9 px-2.5 rounded-[11px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[13px] font-medium text-[#17181c] dark:text-[#f4f4f5] transition-colors"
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
    <div className="max-w-6xl space-y-5">
      <ScrollReveal direction="left" distance={34} amount={0.1}>
        <div className="d21-settings-card flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-[#141416] p-5 rounded-[20px]">
          <div className="flex items-center gap-3.5">
            <IosIcon icon={Globe} color="teal" size="feature" />
            <div>
              <Heading level={1} className="d21-display text-[24px] sm:text-[26px] font-bold tracking-[-0.025em] leading-[1.15] text-[#17181c] dark:text-white">
                My Websites
              </Heading>
              <p className="text-[13.5px] text-[#646b78] dark:text-[#8e8e93] tabular-nums mt-0.5">
                {entitlements.websiteLimit === null
                  ? `${list.length} website${list.length === 1 ? '' : 's'} · Unlimited on ${entitlements.planName} plan`
                  : `${list.length} of ${entitlements.websiteLimit} website${entitlements.websiteLimit === 1 ? '' : 's'} used on ${entitlements.planName} plan`}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            {list.length > 0 && (
              <div className="overflow-x-auto max-w-full">
                <SegmentedControl
                  label="Filter websites by status"
                  value={statusFilter}
                  onChange={(val) => {
                    triggerHaptic('selection');
                    setStatusFilter(val as typeof statusFilter);
                  }}
                >
                  {filterOptions.map((opt) => (
                    <SegmentedControlItem key={opt.value} value={opt.value} label={opt.label} />
                  ))}
                </SegmentedControl>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                triggerHaptic('selection');
                void mutate();
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[11px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[13px] font-semibold text-[#17181c] dark:text-[#f4f4f5] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Refresh
            </button>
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
      />

      {atWebsiteLimit && pausedCount === 0 && !lifecycle.isExpired && (
        <PlanLimitBanner
          title="Website limit reached"
          usageText={`${list.length} / ${entitlements.websiteLimit} websites`}
          description={`Your ${entitlements.planName} plan supports up to ${entitlements.websiteLimit} website${entitlements.websiteLimit === 1 ? '' : 's'}. Delete an existing site or upgrade to ${planDisplayName(upgradeTarget)} to create more.`}
          currentPlan={entitlements.planId}
          requiredPlan={upgradeTarget}
        />
      )}

      {isLoading ? (
        <SkeletonCardGrid count={3} className="mt-4" />
      ) : list.length === 0 ? (
        <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] py-12 text-center px-4">
          <HairlineAccent
            figure="exploded"
            surface="white"
            label="Layered storefront builder"
            className="mx-auto max-w-[200px]"
          />
          <Heading level={2} className="d21-display mt-3 text-[17px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white">
            Your websites will appear here
          </Heading>
          <p className="mt-1 max-w-sm mx-auto text-[13.5px] text-[#646b78] dark:text-[#8e8e93]">
            Create your first website using one of our ready-made templates.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            <Link
              to="/dashboard/websites/new"
              onClick={() => triggerHaptic('medium')}
              className="d21-btn-primary whitespace-nowrap inline-flex items-center gap-2 px-4 sm:px-5 h-10 rounded-[13px] text-[14px] font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
            >
              <Plus className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
              Create Website
            </Link>
            <Link
              to="/dashboard/templates"
              onClick={() => triggerHaptic('selection')}
              className="whitespace-nowrap inline-flex items-center gap-2 px-4 sm:px-5 h-10 rounded-[13px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[14px] font-medium text-[#17181c] dark:text-[#f4f4f5] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
            >
              Browse Templates
            </Link>
          </div>
        </div>
      ) : filteredList.length === 0 ? (
        <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] py-12 text-center px-4">
          <HairlineAccent
            figure="exploded"
            surface="white"
            label="No matching websites"
            className="mx-auto max-w-[180px]"
          />
          <Heading level={2} className="d21-display mt-3 text-[16px] font-semibold text-[#17181c] dark:text-white">
            No {statusFilter} websites right now
          </Heading>
          <p className="mt-1 text-[13.5px] text-[#646b78] dark:text-[#8e8e93]">
            Switch back to view all sites or publish a draft when it is ready.
          </p>
          <div className="mt-4 flex justify-center">
            <Button
              variant="secondary"
              size="sm"
              label="Show all websites"
              onClick={() => {
                triggerHaptic('selection');
                setStatusFilter('all');
              }}
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
                onClick={() => {
                  triggerHaptic('selection');
                  planDrawer.open({
                    title: 'Website limit reached',
                    description: `Your ${entitlements.planName} plan supports up to ${entitlements.websiteLimit} website${entitlements.websiteLimit === 1 ? '' : 's'}. Upgrade to ${planDisplayName(upgradeTarget)} to create more websites.`,
                    currentPlan: entitlements.planId,
                    requiredPlan: upgradeTarget === 'starter' ? 'starter' : 'pro',
                    highlights: ['Up to 3 websites on Starter', 'Up to 5 websites on Pro', 'Instant publishing'],
                    source: 'my-websites-limit-card',
                  });
                }}
                className="w-full flex min-h-[260px] flex-col items-center justify-center gap-2.5 rounded-[18px] border border-dashed border-[#FF9500]/50 dark:border-[#FF9F0A]/50 bg-[#FFFBF2] dark:bg-[#241B0E] px-5 text-center text-[#17181c] dark:text-[#f4f4f5] hover:border-[#FF9500] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9500]"
              >
                <IosIcon icon={Lock} color="orange" size="feature" />
                <span className="d21-display text-[15px] font-semibold">Website Limit Reached</span>
                <span className="text-[13px] text-[#646b78] dark:text-[#FDE68A] max-w-[220px] leading-[1.45]">
                  Upgrade to {planDisplayName(upgradeTarget)} to create more websites.
                </span>
              </button>
            ) : (
              <Link
                to="/dashboard/websites/new"
                onClick={() => triggerHaptic('medium')}
                className="d21-settings-card flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-[18px] border border-dashed border-[#d8dde6] dark:border-white/[0.14] bg-white dark:bg-[#141416] text-[#17181c] dark:text-white hover:border-[#007AFF] dark:hover:border-[#0A84FF] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
              >
                <IosIcon icon={Plus} color="blue" size="feature" />
                <span className="d21-display text-[15px] font-semibold">Create New Website</span>
                <span className="text-[13px] text-[#646b78] dark:text-[#8e8e93]">Pick a template and make it yours</span>
              </Link>
            )}
          </ScrollReveal>
        </div>
      )}
    </div>
  );
};
