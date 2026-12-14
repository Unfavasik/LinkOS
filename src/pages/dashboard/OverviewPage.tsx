import React, { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  FileText,
  Eye,
  Link2,
  TrendingUp,
  Plus,
  Crown,
  LayoutTemplate,
  BarChart3,
  QrCode,
  ArrowRight,
  ChevronRight,
  Share2,
  UserPen,
} from 'lucide-react';
import useSWR from 'swr';
import { Button } from '@astryxdesign/core/Button';
import { Profile } from '../../types';
import { ShareModal } from '../../components/profile/ShareModal';
import { StorageService } from '../../lib/storage';
import { formatAccountHandle } from '../../lib/accountUsername';
import { fetchMyWebsites, summarize } from '../../lib/websites';
import { isSiteEffectivelySuspended } from '../../lib/suspension';
import { IosIcon, type IosIconColor } from '../../components/common/IosIcon';
import { HairlineAccent } from '../../components/hairline/HairlineAccent';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { Skeleton, SkeletonListRows, SkeletonStatGrid } from '../../components/common/Skeleton';
import { displaySlugUrl } from '../../lib/siteConfig';

const formatMetric = (value: number): string => (value >= 1000 ? `${(value / 1000).toFixed(1)}K` : String(value));

export const OverviewPage: React.FC = () => {
  const { profile } = useOutletContext<{ profile: Profile | null; setProfile: (p: Profile | null) => void }>();
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [liveStats, setLiveStats] = useState<{ views: number; clicks: number; monthViews: number } | null>(null);

  const { data: websites = [] } = useSWR('my-websites', fetchMyWebsites);

  useEffect(() => {
    let mounted = true;
    if (!profile || websites.length === 0) {
      setLiveStats(null);
      return;
    }
    Promise.all(websites.map((site) => StorageService.getAnalytics(site.id)))
      .then((summaries) => {
        if (!mounted) return;
        const monthStart = new Date();
        monthStart.setDate(1);
        monthStart.setHours(0, 0, 0, 0);
        const allEvents = summaries.flatMap((summary) => summary.events);
        setLiveStats({
          views: summaries.reduce((total, summary) => total + summary.totalViews, 0),
          clicks: summaries.reduce((total, summary) => total + summary.linkClicks, 0),
          monthViews: allEvents.filter((event) => event.event_type === 'page_view' && new Date(event.created_at) >= monthStart).length,
        });
      })
      .catch(() => setLiveStats({ views: 0, clicks: 0, monthViews: 0 }));
    return () => {
      mounted = false;
    };
  }, [profile?.id, websites]);

  const ownerName = profile?.business_name
    ? profile.business_name.split(' ').slice(0, 2).join(' ')
    : 'My Business';
  const ownerHandle = formatAccountHandle({
    accountUsername: profile?.account_username || StorageService.getActiveUser()?.username,
    pageUsername: profile?.username,
    displayName: ownerName,
    fallback: 'Linkos Member',
  });
  const isPro = profile?.plan === 'pro';
  const isPaidPlan = isPro || profile?.plan === 'starter';

  const stats: { icon: React.ElementType; value: string; label: string; color: IosIconColor }[] = [
    { icon: FileText, value: String(websites.length), label: 'Websites', color: 'blue' },
    { icon: Eye, value: formatMetric(liveStats?.views ?? 0), label: 'Total Views', color: 'orange' },
    { icon: Link2, value: formatMetric(liveStats?.clicks ?? 0), label: 'Link Clicks', color: 'purple' },
    { icon: TrendingUp, value: formatMetric(liveStats?.monthViews ?? 0), label: 'This Month', color: 'green' },
  ];

  const quickActions: { icon: React.ElementType; label: string; to: string; color: IosIconColor }[] = [
    { icon: Plus, label: 'New Website', to: '/dashboard/websites/new', color: 'blue' },
    { icon: LayoutTemplate, label: 'Templates', to: '/dashboard/templates', color: 'purple' },
    { icon: BarChart3, label: 'Analytics', to: '/dashboard/analytics', color: 'orange' },
    { icon: QrCode, label: 'My QR Code', to: '/dashboard/qr', color: 'teal' },
  ];

  if (!profile) {
    return (
      <div className="max-w-6xl space-y-5" role="status" aria-label="Loading dashboard">
        <div className="rounded-2xl bg-white border border-[#E5E5EA] p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <Skeleton className="w-14 h-14 rounded-full shrink-0" />
            <div className="space-y-2">
              <Skeleton className="h-6 w-44 rounded-lg" />
              <Skeleton className="h-3.5 w-56 rounded-md" />
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <Skeleton className="h-10 w-24 rounded-xl" />
            <Skeleton className="h-10 w-28 rounded-xl" />
          </div>
        </div>
        <SkeletonStatGrid count={4} />
        <div className="rounded-2xl bg-white border border-[#E5E5EA] overflow-hidden">
          <SkeletonListRows rows={3} withThumbnail />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl space-y-5">
      {/* Top workspace header */}
      <ScrollReveal direction="down" distance={28} amount={0.1}>
        <section className="rounded-2xl bg-white border border-[#E5E5EA] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src={profile?.avatar_url || '/images/default-avatar.png'}
              alt={`${ownerName} profile photo`}
              className="w-14 h-14 rounded-full object-cover border border-[#E5E5EA] shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-[24px] sm:text-[26px] font-bold tracking-[-0.02em] leading-tight text-[#111827] truncate">
                  {ownerName}
                </h1>
                <span className="w-4 h-4 rounded-full bg-[#007AFF] flex items-center justify-center shrink-0" aria-label="Verified">
                  <svg viewBox="0 0 12 12" className="w-2.5 h-2.5 fill-none stroke-white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 6.5 5 9l4.5-6" /></svg>
                </span>
                {isPaidPlan && (
                  <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#D97706] shrink-0">
                    <Crown className="w-3.5 h-3.5" /> {profile?.plan === 'starter' ? 'Starter' : 'Pro'}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[13px] text-[#6B7280] truncate">
                {ownerHandle} · <span className="font-mono text-[#007AFF]">{websites.length} website{websites.length === 1 ? '' : 's'}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {profile && (
              <Button
                label="Share Profile"
                icon={<Share2 className="w-4 h-4" />}
                variant="secondary"
                size="sm"
                onClick={() => setIsShareOpen(true)}
              />
            )}
            <Link
              to="/dashboard/profile"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 text-[13px] font-medium text-[#1C1C1E] transition-colors whitespace-nowrap"
            >
              <UserPen className="w-3.5 h-3.5" />
              Edit Profile
            </Link>
            <Link
              to="/dashboard/websites/new"
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[13px] font-semibold transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4 text-white" />
              Create Website
            </Link>
          </div>
        </section>
      </ScrollReveal>

      {/* Main 2-column desktop workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,360px)] gap-5 items-start">
        {/* Left Primary Column */}
        <div className="space-y-5 min-w-0">
          {/* Stats row */}
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-3" aria-label="Workspace metrics">
            {stats.map(({ icon, value, label, color }, idx) => (
              <ScrollReveal key={label} direction="down" distance={28} delay={idx * 0.05} amount={0.12}>
                <div className="rounded-2xl bg-white border border-[#E5E5EA] p-4 flex flex-col gap-2">
                  <IosIcon icon={icon} color={color} size="row" />
                  <span className="text-[22px] font-bold leading-none text-[#111827] tabular-nums">{value}</span>
                  <span className="text-[12px] font-medium text-[#6B7280] leading-tight">{label}</span>
                </div>
              </ScrollReveal>
            ))}
          </section>

          {/* My Websites */}
          <ScrollReveal direction="left" distance={34} amount={0.12}>
            <MyWebsitesSection profile={profile} />
          </ScrollReveal>

          {/* Quick Actions */}
          <ScrollReveal direction="left" distance={34} amount={0.1} margin="0px 0px 0px 0px">
            <section>
              <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E] mb-3">Quick Actions</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {quickActions.map(({ icon, label, to, color }) => (
                  <Link
                    key={label}
                    to={to}
                    className="rounded-2xl bg-white border border-[#E5E5EA] p-4 flex flex-col items-center gap-2 text-center hover:border-[#007AFF]/50 transition-colors"
                  >
                    <IosIcon icon={icon} color={color} size="feature" />
                    <span className="text-[13px] font-medium text-[#1C1C1E] leading-tight">{label}</span>
                  </Link>
                ))}
              </div>
            </section>
          </ScrollReveal>
        </div>

        {/* Right Interactive Rail (Hairline + Upgrade) */}
        <div className="space-y-5">
          {/* Interactive Website Architecture */}
          <ScrollReveal direction="right" distance={36} amount={0.12}>
            <section className="rounded-2xl bg-white border border-[#E5E5EA] overflow-hidden">
              <div className="px-4 pt-4 pb-2 bg-white">
                <HairlineAccent
                  figure="phone"
                  intensity={0.55}
                  play
                  surface="white"
                  showReadout
                  caption="Mobile website stack"
                  label="Interactive layers of your mobile business website"
                />
              </div>
              <div className="p-4 border-t border-[#E5E5EA]">
                <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                  Your live storefront layers
                </p>
                <p className="mt-1 text-[13px] text-[#6B7280] leading-[1.45]">
                  Profile header, product catalog, WhatsApp actions, and counter QR stay synced in real time.
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <Link
                    to="/dashboard/editor"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[13px] font-semibold transition-colors"
                  >
                    Open Editor
                    <ArrowRight className="w-3.5 h-3.5 text-white" />
                  </Link>
                  <Link
                    to="/dashboard/qr"
                    className="inline-flex items-center justify-center h-9 px-3.5 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 text-[13px] font-medium text-[#1C1C1E] transition-colors"
                  >
                    QR Standee
                  </Link>
                </div>
              </div>
            </section>
          </ScrollReveal>

          {/* Explore Templates with Hairline Riffle */}
          <ScrollReveal direction="right" distance={36} delay={0.06} amount={0.12}>
            <section className="rounded-2xl bg-white border border-[#E5E5EA] overflow-hidden">
              <div className="px-4 pt-3 pb-1 bg-white">
                <HairlineAccent
                  figure="riffle"
                  intensity={0.55}
                  play
                  surface="white"
                  showReadout
                  caption="50+ industry templates"
                  label="Interactive card tray of Linkos templates"
                />
              </div>
              <div className="p-4 border-t border-[#E5E5EA] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Explore Templates</p>
                  <p className="mt-0.5 text-[13px] text-[#6B7280] truncate">Switch layouts without losing data.</p>
                </div>
                <Link
                  to="/dashboard/templates"
                  className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 px-3.5 h-9 text-[13px] font-semibold text-[#1C1C1E] transition-colors"
                >
                  Browse <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </section>
          </ScrollReveal>

          {/* Upgrade banner */}
          {!isPro && (
            <ScrollReveal direction="right" distance={34} delay={0.1} amount={0.1} margin="0px 0px 0px 0px">
              <section className="rounded-2xl bg-white border border-[#E5E5EA] p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <IosIcon icon={Crown} color="orange" size="feature" />
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Upgrade to Pro</p>
                    <p className="text-[12px] text-[#6B7280] leading-[1.4]">Custom domain, analytics &amp; unlimited items.</p>
                  </div>
                </div>
                <Link
                  to="/dashboard/settings"
                  className="inline-flex items-center gap-1 rounded-xl bg-[#FF9500] hover:bg-[#e68600] text-white px-3.5 h-9 text-[13px] font-semibold shrink-0 transition-colors"
                >
                  Upgrade
                </Link>
              </section>
            </ScrollReveal>
          )}
        </div>
      </div>

      {profile && (
        <ShareModal profile={profile} isOpen={isShareOpen} onClose={() => setIsShareOpen(false)} />
      )}
    </div>
  );
};

const MyWebsitesSection: React.FC<{ profile: Profile | null }> = ({ profile }) => {
  const { data: sites, isLoading } = useSWR('my-websites', fetchMyWebsites);
  const list = (sites ?? []).map(summarize);

  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">My Websites</h2>
        <Link to="/dashboard/websites" className="text-[14px] font-medium text-[#007AFF] inline-flex items-center gap-1">
          View All <ChevronRight className="w-4 h-4" />
        </Link>
      </div>

      {isLoading ? (
        <div className="rounded-2xl bg-white border border-[#E5E5EA] overflow-hidden">
          <SkeletonListRows rows={3} withThumbnail withAction={false} />
        </div>
      ) : list.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E5E5EA] p-6 text-center flex flex-col items-center">
          <div className="w-40 mb-2">
            <HairlineAccent figure="exploded" intensity={0.5} play surface="white" label="Create your first website" />
          </div>
          <p className="text-[15px] font-semibold text-[#1C1C1E]">Your websites will appear here</p>
          <p className="mt-1 text-[14px] text-[#6B7280] max-w-sm">
            Create your first website using one of our ready-made templates.
          </p>
          <div className="mt-4 flex items-center justify-center gap-2.5">
            <Link
              to="/dashboard/websites/new"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#007AFF] text-[14px] font-semibold text-white hover:bg-[#0066D6]"
            >
              <Plus className="w-4 h-4 text-white" />
              Create Website
            </Link>
            <Link
              to="/dashboard/templates"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] text-[14px] font-medium text-[#1C1C1E] hover:bg-[#E5E5EA]/70"
            >
              Browse Templates
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-[#E5E5EA] overflow-hidden divide-y divide-[#E5E5EA]">
          {list.slice(0, 4).map((site) => {
            const suspended = isSiteEffectivelySuspended(site, profile);
            return (
              <Link
                key={site.id}
                to={suspended ? '/dashboard/websites' : `/dashboard/websites/${site.id}`}
                className={`flex items-center gap-3 p-3.5 transition-colors ${
                  suspended ? 'bg-[#FFF5F5] hover:bg-[#FFEAEA]' : 'hover:bg-[#F9F9FB]'
                }`}
              >
                <img
                  src={site.cover}
                  alt={`${site.name} preview`}
                  className={`w-12 h-12 rounded-xl object-cover border ${
                    suspended ? 'border-[#FF3B30]/40 grayscale-[35%] opacity-75' : 'border-[#E5E5EA]'
                  }`}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`text-[15px] font-semibold truncate ${suspended ? 'text-[#991B1B]' : 'text-[#1C1C1E]'}`}>
                      {site.name}
                    </span>
                    <span
                      className={`text-[12px] font-semibold shrink-0 ${
                        suspended
                          ? 'text-[#FF3B30]'
                          : site.status === 'live'
                          ? 'text-[#248A3D]'
                          : 'text-[#C96900]'
                      }`}
                    >
                      {suspended ? 'Suspended' : site.status === 'live' ? 'Live' : 'Draft'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[13px] text-[#6B7280] truncate">
                    {site.template_name} · <span className={`font-mono ${suspended ? 'text-[#B91C1C] line-through' : 'text-[#007AFF]'}`}>{displaySlugUrl(site.slug)}</span>
                  </p>
                </div>
                <ChevronRight className={`w-4 h-4 shrink-0 ${suspended ? 'text-[#FF3B30]/60' : 'text-[#C7C7CC]'}`} />
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
};
