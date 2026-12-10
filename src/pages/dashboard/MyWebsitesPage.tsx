import React, { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { Globe, Plus, Eye, ExternalLink, MoreHorizontal, LayoutTemplate, RefreshCw, Trash2, Pencil, Lock } from 'lucide-react';
import useSWR from 'swr';
import { Button } from '@astryxdesign/core/Button';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import { fetchMyWebsites, deleteWebsite, setWebsiteStatus, summarize, type WebsiteSummary } from '../../lib/websites';
import { WebsitePreviewModal } from '../../components/dashboard/WebsitePreviewModal';
import { IosIcon } from '../../components/common/IosIcon';
import { HairlineAccent } from '../../components/hairline/HairlineAccent';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { PlanLimitBanner } from '../../components/common/PlanUpgradeGate';
import { usePlanEntitlements, nextUpgradeTier, planDisplayName } from '../../lib/planLimits';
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

const WebsiteCard: React.FC<{ site: WebsiteSummary; onChanged: () => void }> = ({ site, onChanged }) => {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  return (
    <div className="group relative rounded-2xl border border-[#E5E5EA] bg-white overflow-hidden">
      <Link to={`/dashboard/websites/${site.id}`} className="block">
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
            <Link to={`/dashboard/websites/${site.id}`} className="block truncate text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E] hover:text-[#007AFF]">
              {site.name}
            </Link>
            <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[#6B7280] truncate">
              <LayoutTemplate className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {site.template_name}
            </p>
            <p className="mt-1 font-mono text-[12px] text-[#007AFF] truncate">linkos.app/{site.slug}</p>
          </div>
          <div className="relative shrink-0">
            <button
              type="button"
              aria-label="More actions"
              onClick={() => setMenuOpen((v) => !v)}
              className="p-1.5 rounded-lg text-[#8E8E93] hover:bg-[#F2F2F7] hover:text-[#1C1C1E]"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-9 z-10 w-48 rounded-2xl border border-[#E5E5EA] bg-white py-1.5 text-[14px] font-medium text-[#1C1C1E] divide-y divide-[#E5E5EA]">
                <button
                  type="button"
                  className="w-full px-3 py-2 text-left hover:bg-[#F2F2F7] flex items-center gap-2.5"
                  onClick={async () => {
                    setMenuOpen(false);
                    await setWebsiteStatus(site.id, site.status === 'live' ? 'draft' : 'live');
                    onChanged();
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
                    navigate(`/dashboard/websites/${site.id}/edit`);
                  }}
                >
                  <IosIcon icon={Pencil} color="blue" size="compact" />
                  <span>Edit website</span>
                </button>
                <button
                  type="button"
                  className="w-full px-3 py-2 text-left hover:bg-[#F2F2F7] flex items-center gap-2.5 text-[#FF3B30]"
                  onClick={async () => {
                    setMenuOpen(false);
                    if (window.confirm(`Delete "${site.name}"? This cannot be undone.`)) {
                      await deleteWebsite(site.id);
                      onChanged();
                    }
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

        <div className="mt-3 flex items-center gap-2">
          <Link
            to={`/dashboard/websites/${site.id}`}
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
            to={`/dashboard/websites/${site.id}/edit`}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl border border-[#E5E5EA] text-[13px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
          >
            <Pencil className="w-3.5 h-3.5 text-[#007AFF]" />
            Edit
          </Link>
          {site.status === 'live' && (
            <a
              href={`/site/${site.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl border border-[#E5E5EA] text-[13px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#30B0C7]" />
              Visit
            </a>
          )}
        </div>
      </div>
      {previewOpen && <WebsitePreviewModal websiteId={site.id} onClose={() => setPreviewOpen(false)} />}
    </div>
  );
};

export const MyWebsitesPage: React.FC = () => {
  const outletCtx = useOutletContext<{ profile: Profile | null } | null>();
  const { entitlements } = usePlanEntitlements(outletCtx?.profile?.plan);
  const { data: sites, isLoading, mutate } = useSWR('my-websites', fetchMyWebsites, { fallbackData: [] });
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'draft'>('all');

  const list = (sites ?? []).map(summarize);
  const liveCount = list.filter((s) => s.status === 'live').length;
  const draftCount = list.filter((s) => s.status !== 'live').length;
  const atWebsiteLimit =
    entitlements.websiteLimit !== null && list.length >= entitlements.websiteLimit;
  const upgradeTarget = nextUpgradeTier(entitlements.planId) || 'pro';
  const filteredList =
    statusFilter === 'all'
      ? list
      : list.filter((s) => (statusFilter === 'live' ? s.status === 'live' : s.status !== 'live'));

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto rounded-2xl bg-[#F2F2F7]">
      <ScrollReveal direction="left" distance={34} amount={0.1}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <IosIcon icon={Globe} color="teal" size="feature" />
            <div>
              <h1 className="text-[26px] sm:text-[28px] font-bold tracking-[-0.02em] text-[#111827] leading-tight">My Websites</h1>
              <p className="mt-0.5 text-[14px] text-[#6B7280] tabular-nums">
                {entitlements.websiteLimit === null
                  ? `${list.length} website${list.length === 1 ? '' : 's'} · Unlimited on ${entitlements.planName} plan`
                  : `${list.length} of ${entitlements.websiteLimit} website${entitlements.websiteLimit === 1 ? '' : 's'} used on ${entitlements.planName} plan`}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {list.length > 0 && (
              <SegmentedControl
                label="Filter websites by status"
                size="sm"
                value={statusFilter}
                onChange={(val) => setStatusFilter(val as 'all' | 'live' | 'draft')}
              >
                <SegmentedControlItem value="all" label={`All (${list.length})`} />
                <SegmentedControlItem value="live" label={`Live (${liveCount})`} />
                <SegmentedControlItem value="draft" label={`Draft (${draftCount})`} />
              </SegmentedControl>
            )}
            <Button
              variant="secondary"
              size="sm"
              label="Refresh"
              icon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={() => mutate()}
            />
          </div>
        </div>
      </ScrollReveal>

      {atWebsiteLimit && (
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
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-2xl border border-[#E5E5EA] bg-white h-64" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#E5E5EA] bg-white py-12 text-center px-4">
          <HairlineAccent
            figure="exploded"
            surface="white"
            label="Layered storefront builder"
            className="mx-auto max-w-[200px]"
          />
          <h2 className="mt-3 text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Your websites will appear here</h2>
          <p className="mt-1 text-[14px] text-[#6B7280] max-w-sm mx-auto leading-[1.45]">
            Create your first website using one of our ready-made templates.
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <Link
              to="/dashboard/websites/new"
              className="inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-[#007AFF] text-[14px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
            >
              <Plus className="w-4 h-4 text-white" />
              Create Website
            </Link>
            <Link
              to="/dashboard/templates"
              className="inline-flex items-center gap-2 px-5 h-10 rounded-xl border border-[#E5E5EA] bg-white text-[14px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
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
          <h2 className="mt-3 text-[16px] font-semibold text-[#1C1C1E]">
            No {statusFilter} websites right now
          </h2>
          <p className="mt-1 text-[14px] text-[#6B7280]">
            Switch back to view all sites or publish a draft when it is ready.
          </p>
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
              <WebsiteCard site={site} onChanged={() => mutate()} />
            </ScrollReveal>
          ))}
          <ScrollReveal direction="down" distance={30} amount={0.1} margin="0px 0px 0px 0px">
            {atWebsiteLimit ? (
              <Link
                to="/pricing"
                className="flex min-h-[260px] flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-[#FF9500]/50 bg-[#FFFBF2] px-5 text-center text-[#1C1C1E] hover:border-[#FF9500] transition-colors"
              >
                <IosIcon icon={Lock} color="orange" size="feature" />
                <span className="text-[15px] font-semibold">Website Limit Reached</span>
                <span className="text-[13px] text-[#6B7280] max-w-[220px] leading-[1.45]">
                  Upgrade to {planDisplayName(upgradeTarget)} to create more websites.
                </span>
              </Link>
            ) : (
              <Link
                to="/dashboard/websites/new"
                className="flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#C7C7CC] bg-white text-[#1C1C1E] hover:border-[#007AFF] transition-colors"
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
