import React, { useEffect, useMemo, useState } from 'react';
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
  ChevronRight,
  Share2,
  UserPen,
  Lock,
  ShoppingBag,
  Bell,
  CheckCircle2,
  Circle,
  Pencil,
} from 'lucide-react';
import useSWR from 'swr';
import { Button } from '@astryxdesign/core/Button';
import { Badge } from '@astryxdesign/core/Badge';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Profile } from '../../types';
import { ShareModal } from '../../components/profile/ShareModal';
import { StorageService } from '../../lib/storage';
import { collectOwnedTargetIds } from '../../lib/orderScope';
import { formatAccountHandle } from '../../lib/accountUsername';
import { fetchMyWebsites, summarize } from '../../lib/websites';
import { isSiteEffectivelySuspended } from '../../lib/suspension';
import { IosIcon, type IosIconColor } from '../../components/common/IosIcon';
import { HairlineAccent } from '../../components/hairline/HairlineAccent';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { Skeleton, SkeletonListRows, SkeletonStatGrid } from '../../components/common/Skeleton';
import { displaySlugUrl } from '../../lib/siteConfig';
import { usePlanEntitlements } from '../../lib/planLimits';
import { summarizePlanWebsiteUsage } from '../../lib/planLifecycle';
import { planDrawer } from '../../lib/planDrawerStore';
import { PlanLifecycleBanner } from '../../components/dashboard/PlanLifecycleBanner';
import { useUserNotifications } from '../../lib/userNotifications';

const formatMetric = (value: number): string => (value >= 1000 ? `${(value / 1000).toFixed(1)}K` : String(value));

const getOwnerInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'L';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const OverviewPage: React.FC = () => {
  const { profile } = useOutletContext<{ profile: Profile | null; setProfile: (p: Profile | null) => void }>();
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [liveStats, setLiveStats] = useState<{ views: number; clicks: number; monthViews: number } | null>(null);
  const [pendingOrdersCount, setPendingOrdersCount] = useState<number>(0);

  useEffect(() => {
    setAvatarLoadError(false);
  }, [profile?.avatar_url]);

  const { data: websites = [] } = useSWR('my-websites', fetchMyWebsites);
  const { entitlements, lifecycle } = usePlanEntitlements(profile);
  const websiteUsage = summarizePlanWebsiteUsage(websites, entitlements.websiteLimit);
  const { unread: unreadNotifications, items: notificationItems } = useUserNotifications();

  const ownedTargetIds = useMemo(
    () => collectOwnedTargetIds(profile?.id, websites),
    [profile?.id, websites],
  );
  const ownedTargetIdsKey = ownedTargetIds.join('|');

  useEffect(() => {
    let mounted = true;
    if (ownedTargetIds.length === 0) {
      setPendingOrdersCount(0);
      return;
    }
    StorageService.getOrdersForTargets(ownedTargetIds)
      .then((orders) => {
        if (!mounted) return;
        setPendingOrdersCount(orders.filter((o) => o.status === 'pending').length);
      })
      .catch(() => {
        if (mounted) setPendingOrdersCount(0);
      });
    return () => {
      mounted = false;
    };
  }, [ownedTargetIdsKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let mounted = true;
    if (!profile || websites.length === 0 || !entitlements.canUseAnalytics) {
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
  }, [profile?.id, websites, entitlements.canUseAnalytics]);

  const ownerName = profile?.business_name
    ? profile.business_name.split(' ').slice(0, 2).join(' ')
    : 'My Business';
  const ownerHandle = formatAccountHandle({
    accountUsername: profile?.account_username || StorageService.getActiveUser()?.username,
    pageUsername: profile?.username,
    displayName: ownerName,
    fallback: 'Linkos Member',
  });
  const isPro = entitlements.planId === 'pro';
  const isPaidPlan = isPro || entitlements.planId === 'starter';

  const stats: { icon: React.ElementType; value: string; label: string; color: IosIconColor }[] = [
    { icon: FileText, value: String(websites.length), label: 'Websites', color: 'blue' },
    { icon: Eye, value: formatMetric(liveStats?.views ?? 0), label: 'Total Views', color: 'orange' },
    { icon: Link2, value: formatMetric(liveStats?.clicks ?? 0), label: 'Link Clicks', color: 'purple' },
    { icon: TrendingUp, value: formatMetric(liveStats?.monthViews ?? 0), label: 'This Month', color: 'green' },
  ];

  const quickActions: { icon: React.ElementType; label: string; to: string; color: IosIconColor }[] = [
    { icon: ShoppingBag, label: 'Orders & Leads', to: '/dashboard/orders', color: 'blue' },
    { icon: LayoutTemplate, label: 'Templates', to: '/dashboard/templates', color: 'purple' },
    { icon: BarChart3, label: 'Analytics', to: '/dashboard/analytics', color: 'orange' },
    { icon: QrCode, label: 'My QR Code', to: '/dashboard/qr', color: 'teal' },
  ];

  if (!profile) {
    return (
      <div className="max-w-6xl space-y-5" role="status" aria-label="Loading dashboard">
        <div className="rounded-2xl bg-white border border-[#E5E5EA] overflow-hidden">
          <div className="p-5 sm:px-6 sm:py-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 sm:gap-4">
              <Skeleton className="w-[58px] h-[58px] sm:w-16 sm:h-16 rounded-[18px] shrink-0" />
              <div className="space-y-2">
                <Skeleton className="h-6 w-40 rounded-lg" />
                <Skeleton className="h-3.5 w-52 rounded-md" />
              </div>
            </div>
            <div className="hidden md:flex items-center gap-2">
              <Skeleton className="h-10 w-24 rounded-xl" />
              <Skeleton className="h-10 w-28 rounded-xl" />
              <Skeleton className="h-10 w-36 rounded-xl" />
            </div>
          </div>
          <div className="md:hidden border-t border-[#EFEFF4] bg-[#F8F9FB] px-4 py-3.5 space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <Skeleton className="h-11 rounded-xl" />
              <Skeleton className="h-11 rounded-xl" />
            </div>
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        </div>
        <SkeletonStatGrid count={4} />
        <div className="rounded-2xl bg-white border border-[#E5E5EA] overflow-hidden">
          <SkeletonListRows rows={3} withThumbnail />
        </div>
      </div>
    );
  }

  const planDisplayLabel = isPro ? 'Pro plan' : entitlements.planId === 'starter' ? 'Starter plan' : 'Free plan';
  const showAvatarImage = Boolean(profile.avatar_url && !avatarLoadError);
  const setupSteps = [
    {
      label: 'Add business name & bio',
      done: Boolean(profile.business_name?.trim() && profile.bio?.trim()),
      to: '/dashboard/profile',
    },
    {
      label: 'Create your first website',
      done: websites.length > 0,
      to: websites.length > 0 ? '/dashboard/editor' : '/dashboard/websites/new',
    },
    {
      label: 'Publish a live website',
      done: websiteUsage.liveCount > 0,
      to: '/dashboard/websites',
    },
    {
      label: 'Set public handle for QR',
      done: Boolean(profile.username?.trim()),
      to: '/dashboard/qr',
    },
  ];
  const completedSetupCount = setupSteps.filter((step) => step.done).length;

  return (
    <div className="max-w-6xl space-y-5">
      {/* Top workspace profile card */}
      <ScrollReveal direction="down" distance={24} amount={0.1}>
        <section
          data-testid="overview-profile-card"
          className="rounded-2xl bg-white border border-[#E5E5EA] shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden"
        >
          <div className="p-5 sm:px-6 sm:py-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            {/* Identity Cluster */}
            <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
              <Link
                to="/dashboard/profile"
                aria-label="Open profile"
                className="relative shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] focus-visible:ring-offset-2 rounded-2xl"
              >
                {showAvatarImage ? (
                  <img
                    src={profile.avatar_url}
                    alt={`${ownerName} profile photo`}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarLoadError(true)}
                    className="w-[58px] h-[58px] sm:w-16 sm:h-16 rounded-2xl object-cover ring-1 ring-black/[0.06] shadow-xs bg-[#F2F2F7]"
                  />
                ) : (
                  <div className="w-[58px] h-[58px] sm:w-16 sm:h-16 rounded-2xl bg-[#4F46E5] text-white font-bold text-[20px] sm:text-[22px] tracking-[-0.02em] flex items-center justify-center ring-1 ring-black/[0.06] shadow-xs">
                    {getOwnerInitials(ownerName)}
                  </div>
                )}
              </Link>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 min-w-0">
                  <Heading level={1} className="ios-page-title truncate">
                    {ownerName}
                  </Heading>
                  <span
                    className="w-[18px] h-[18px] rounded-full bg-[#007AFF] flex items-center justify-center shrink-0"
                    aria-label="Verified"
                  >
                    <svg
                      viewBox="0 0 12 12"
                      className="w-2.5 h-2.5 fill-none stroke-white"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M2.5 6.5 5 9l4.5-6" />
                    </svg>
                  </span>
                  {isPaidPlan && (
                    <Badge
                      variant="warning"
                      label={entitlements.planId === 'starter' ? 'Starter' : 'Pro'}
                      icon={<Crown className="w-3 h-3" aria-hidden="true" />}
                    />
                  )}
                </div>

                <div className="mt-1 flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[13px] text-[#6B7280]">
                  <span className="font-medium text-[#3C3C43] truncate max-w-[160px] sm:max-w-none">
                    {ownerHandle}
                  </span>
                  <span aria-hidden="true" className="text-[#C7C7CC]">·</span>
                  <Link
                    to="/dashboard/websites"
                    className="font-semibold text-[#007AFF] hover:text-[#0066D6] tabular-nums whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] rounded-sm"
                  >
                    {websites.length} website{websites.length === 1 ? '' : 's'}
                  </Link>
                  <span aria-hidden="true" className="text-[#C7C7CC]">·</span>
                  <span className="font-medium text-[#6B7280] whitespace-nowrap">
                    {planDisplayLabel}
                  </span>
                </div>

                {profile.bio && (
                  <Text type="supporting" color="secondary" as="p" className="mt-1 truncate">
                    {profile.bio}
                  </Text>
                )}
              </div>
            </div>

            {/* Desktop Action Cluster */}
            <div className="hidden md:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsShareOpen(true)}
                data-testid="overview-share-btn-desktop"
                className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[13.5px] font-semibold text-[#1C1C1E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
              >
                <Share2 className="w-4 h-4 text-[#4B5563]" aria-hidden="true" />
                Share Profile
              </button>
              <Link
                to="/dashboard/profile"
                className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[13.5px] font-semibold text-[#1C1C1E] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
              >
                <UserPen className="w-4 h-4 text-[#4B5563]" aria-hidden="true" />
                Edit Profile
              </Link>
              <Link
                to="/dashboard/editor"
                className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[13.5px] font-semibold shadow-xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] focus-visible:ring-offset-2"
              >
                <Pencil className="w-4 h-4 text-white" aria-hidden="true" />
                Open Editor
              </Link>
            </div>
          </div>

          {/* Mobile Touch-First Action Tray */}
          <div className="md:hidden border-t border-[#EFEFF4] bg-[#F8F9FB] px-4 py-3.5 space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setIsShareOpen(true)}
                data-testid="overview-share-btn-mobile"
                className="w-full h-11 px-3 rounded-xl bg-white border border-[#E5E5EA] hover:bg-[#F2F2F7] text-[13.5px] font-semibold text-[#1C1C1E] inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
              >
                <Share2 className="w-4 h-4 text-[#4B5563] shrink-0" aria-hidden="true" />
                Share Profile
              </button>
              <Link
                to="/dashboard/profile"
                className="w-full h-11 px-3 rounded-xl bg-white border border-[#E5E5EA] hover:bg-[#F2F2F7] text-[13.5px] font-semibold text-[#1C1C1E] inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
              >
                <UserPen className="w-4 h-4 text-[#4B5563] shrink-0" aria-hidden="true" />
                Edit Profile
              </Link>
            </div>
            <Link
              to="/dashboard/editor"
              className="w-full h-11 px-4 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[14px] font-semibold shadow-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
            >
              <Pencil className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
              Open Editor
            </Link>
          </div>
        </section>
      </ScrollReveal>

      <PlanLifecycleBanner
        lifecycle={lifecycle}
        entitlements={entitlements}
        liveWebsiteCount={websiteUsage.liveCount}
        pausedWebsiteCount={websiteUsage.planPausedCount}
        totalWebsiteCount={websiteUsage.totalCount}
      />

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
              <Heading level={2} className="ios-section-title mb-3">
                Quick Actions
              </Heading>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {quickActions.map(({ icon, label, to, color }) => {
                  const isLockedAnalytics = to === '/dashboard/analytics' && !entitlements.canUseAnalytics;
                  if (isLockedAnalytics) {
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() =>
                          planDrawer.openForFeature('basic_analytics', {
                            currentPlan: entitlements.planId,
                            source: 'overview-quick-action',
                          })
                        }
                        className="relative rounded-2xl bg-white border border-[#E5E5EA] p-4 flex flex-col items-center gap-2 text-center hover:border-[#FF9500]/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9500]"
                      >
                        <span className="absolute top-2.5 right-2.5 text-[#FF9500]" aria-label="Starter plan feature">
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                        <IosIcon icon={icon} color={color} size="feature" />
                        <span className="text-[13px] font-medium text-[#1C1C1E] leading-tight">{label}</span>
                      </button>
                    );
                  }
                  return (
                    <Link
                      key={label}
                      to={to}
                      className="rounded-2xl bg-white border border-[#E5E5EA] p-4 flex flex-col items-center gap-2 text-center hover:border-[#007AFF]/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
                    >
                      <IosIcon icon={icon} color={color} size="feature" />
                      <span className="text-[13px] font-medium text-[#1C1C1E] leading-tight">{label}</span>
                    </Link>
                  );
                })}
              </div>
            </section>
          </ScrollReveal>
        </div>

        {/* Right Operational Rail (Live Activity + Workspace Setup + Upgrade) */}
        <div className="space-y-5">
          {/* Live Activity */}
          <ScrollReveal direction="right" distance={36} amount={0.12}>
            <section className="rounded-2xl bg-white border border-[#E5E5EA] overflow-hidden">
              <div className="px-4 py-3.5 border-b border-[#E5E5EA] flex items-center justify-between gap-2">
                <Heading level={2} className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                  Live Activity
                </Heading>
                <Text type="supporting" color="secondary" size="2xs" hasTabularNumbers>
                  {pendingOrdersCount + unreadNotifications} active
                </Text>
              </div>
              <div className="divide-y divide-[#E5E5EA]">
                <Link
                  to="/dashboard/orders"
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#F9F9FB] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#007AFF]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <IosIcon icon={ShoppingBag} color="blue" size="row" />
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[#1C1C1E] truncate">Orders &amp; Leads</p>
                      <p className="text-[12px] text-[#6B7280] truncate tabular-nums">
                        {pendingOrdersCount > 0
                          ? `${pendingOrdersCount} pending customer order${pendingOrdersCount === 1 ? '' : 's'}`
                          : 'No pending orders right now'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {pendingOrdersCount > 0 && (
                      <Badge variant="info" label={String(pendingOrdersCount)} />
                    )}
                    <ChevronRight className="w-4 h-4 text-[#C7C7CC]" aria-hidden="true" />
                  </div>
                </Link>

                <Link
                  to="/dashboard/notifications"
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#F9F9FB] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#007AFF]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <IosIcon icon={Bell} color="orange" size="row" />
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[#1C1C1E] truncate">Notifications</p>
                      <p className="text-[12px] text-[#6B7280] truncate tabular-nums">
                        {unreadNotifications > 0
                          ? `${unreadNotifications} unread update${unreadNotifications === 1 ? '' : 's'}`
                          : notificationItems.length > 0
                          ? 'All caught up'
                          : 'No new announcements'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {unreadNotifications > 0 && (
                      <Badge variant="warning" label={String(unreadNotifications)} />
                    )}
                    <ChevronRight className="w-4 h-4 text-[#C7C7CC]" aria-hidden="true" />
                  </div>
                </Link>
              </div>
            </section>
          </ScrollReveal>

          {/* Workspace Setup */}
          <ScrollReveal direction="right" distance={36} delay={0.06} amount={0.12}>
            <section className="rounded-2xl bg-white border border-[#E5E5EA] overflow-hidden">
              <div className="px-4 py-3.5 border-b border-[#E5E5EA] flex items-center justify-between gap-2">
                <Heading level={2} className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                  Workspace Setup
                </Heading>
                <span className="text-[12px] font-semibold text-[#6B7280] tabular-nums">
                  {completedSetupCount}/{setupSteps.length} ready
                </span>
              </div>
              <div className="divide-y divide-[#E5E5EA]">
                {setupSteps.map((step) => (
                  <Link
                    key={step.label}
                    to={step.to}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-[#F9F9FB] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#007AFF]"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      {step.done ? (
                        <CheckCircle2 className="w-4 h-4 text-[#34C759] shrink-0" aria-hidden="true" />
                      ) : (
                        <Circle className="w-4 h-4 text-[#C7C7CC] shrink-0" aria-hidden="true" />
                      )}
                      <span
                        className={`text-[13px] truncate ${
                          step.done ? 'text-[#6B7280] line-through' : 'font-medium text-[#1C1C1E]'
                        }`}
                      >
                        {step.label}
                      </span>
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC] shrink-0" aria-hidden="true" />
                  </Link>
                ))}
              </div>
              <div className="p-3.5 border-t border-[#E5E5EA] flex items-center gap-2">
                <Link
                  to="/dashboard/editor"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
                >
                  <Pencil className="w-3.5 h-3.5 text-white" aria-hidden="true" />
                  Open Editor
                </Link>
                <Link
                  to="/dashboard/templates"
                  className="inline-flex items-center justify-center gap-1 h-9 px-3.5 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 text-[13px] font-semibold text-[#1C1C1E] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
                >
                  Templates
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
                    <p className="text-[12px] text-[#6B7280] leading-[1.4]">
                      {entitlements.planId === 'starter'
                        ? 'External domain, booking queue & full customization.'
                        : 'Custom domain, analytics & unlimited items.'}
                    </p>
                  </div>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  label="Upgrade"
                  onClick={() =>
                    planDrawer.open({
                      title: 'Upgrade to Linkos Pro',
                      description:
                        entitlements.planId === 'starter'
                          ? 'Unlock external custom domains, live queue & WhatsApp booking, discounts, customer reviews, social links, and advanced customization.'
                          : 'Unlock custom domains, live queue & WhatsApp booking, traffic analytics, discounts, customer reviews, and unlimited catalogs.',
                      currentPlan: entitlements.planId,
                      requiredPlan: 'pro',
                      highlights:
                        entitlements.planId === 'starter'
                          ? ['External Custom Domain', 'Live Queue & Booking', 'Discounts & Reviews', 'Advanced Customization']
                          : ['Custom Domain', 'Live Queue & Booking', 'Analytics', 'Unlimited Catalogs'],
                      source: 'overview-upgrade-banner',
                    })
                  }
                />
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
        <Heading level={2} className="ios-section-title">
          My Websites
        </Heading>
        <Link
          to="/dashboard/websites"
          className="text-[14px] font-medium text-[#007AFF] inline-flex items-center gap-1 min-h-[28px] px-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
        >
          View All <ChevronRight className="w-4 h-4" aria-hidden="true" />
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
          <Heading level={3} className="text-[15px] font-semibold text-[#1C1C1E]">
            Your websites will appear here
          </Heading>
          <Text type="supporting" color="secondary" as="p" className="mt-1 max-w-sm">
            Create your first website using one of our ready-made templates.
          </Text>
          <div className="mt-4 flex items-center justify-center gap-2.5">
            <Link
              to="/dashboard/websites/new"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#007AFF] text-[14px] font-semibold text-white hover:bg-[#0066D6] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
            >
              <Plus className="w-4 h-4 text-white" aria-hidden="true" />
              Create Website
            </Link>
            <Link
              to="/dashboard/templates"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] text-[14px] font-medium text-[#1C1C1E] hover:bg-[#E5E5EA]/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
            >
              Browse Templates
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-[#E5E5EA] overflow-hidden divide-y divide-[#E5E5EA]">
          {list.slice(0, 4).map((site) => {
            const suspended = isSiteEffectivelySuspended(site, profile);
            const planPaused = !suspended && site.plan_paused;
            return (
              <Link
                key={site.id}
                to={suspended ? '/dashboard/websites' : `/dashboard/websites/${site.slug || site.id}`}
                className={`flex items-center gap-3 p-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#007AFF] ${
                  suspended
                    ? 'bg-[#FFF5F5] hover:bg-[#FFEAEA] dark:bg-[#2C1416] dark:hover:bg-[#3A1A1D]'
                    : planPaused
                    ? 'bg-[#FFFBF2] hover:bg-[#FFF4DF] dark:bg-[#2B2110] dark:hover:bg-[#382B14]'
                    : 'hover:bg-[#F9F9FB]'
                }`}
              >
                <img
                  src={site.cover}
                  alt={`${site.name} preview`}
                  className={`w-12 h-12 rounded-xl object-cover border ${
                    suspended
                      ? 'border-[#FF3B30]/40 grayscale-[35%] opacity-75'
                      : planPaused
                      ? 'border-[#FF9500]/40 opacity-85'
                      : 'border-[#E5E5EA]'
                  }`}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`text-[15px] font-semibold truncate ${suspended ? 'text-[#991B1B] dark:text-[#FCA5A5]' : 'text-[#1C1C1E]'}`}>
                      {site.name}
                    </span>
                    <span
                      className={`text-[12px] font-semibold shrink-0 ${
                        suspended
                          ? 'text-[#FF3B30]'
                          : planPaused
                          ? 'text-[#B45309] dark:text-[#FCD34D]'
                          : site.status === 'live'
                          ? 'text-[#248A3D]'
                          : 'text-[#C96900]'
                      }`}
                    >
                      {suspended ? 'Suspended' : planPaused ? 'Paused (Plan)' : site.status === 'live' ? 'Live' : 'Draft'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[13px] text-[#6B7280] truncate">
                    {site.template_name} · <span className={`font-mono ${suspended ? 'text-[#B91C1C] dark:text-[#FCA5A5] line-through' : planPaused ? 'text-[#92400E] dark:text-[#FCD34D]' : 'text-[#007AFF]'}`}>{displaySlugUrl(site.slug)}</span>
                  </p>
                </div>
                <ChevronRight className={`w-4 h-4 shrink-0 ${suspended ? 'text-[#FF3B30]/60' : planPaused ? 'text-[#FF9500]/70' : 'text-[#C7C7CC]'}`} />
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
};
