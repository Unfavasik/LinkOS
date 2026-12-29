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
import { Badge } from '@astryxdesign/core/Badge';
import { Heading } from '@astryxdesign/core/Heading';
import { Profile } from '../../types';
import { ShareModal } from '../../components/profile/ShareModal';
import { StorageService } from '../../lib/storage';
import { resolveAvatarUrl } from '../../lib/avatars';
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
import { triggerHaptic } from '../../lib/haptics';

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
        <div className="d21-settings-card rounded-[20px] bg-white dark:bg-[#141416] overflow-hidden">
          <div className="p-5 sm:px-6 sm:py-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 sm:gap-4">
              <Skeleton className="w-[58px] h-[58px] sm:w-16 sm:h-16 rounded-full shrink-0" />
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
          <div className="md:hidden border-t border-[#e5e8ed] dark:border-white/[0.07] bg-[#f7f8fa] dark:bg-white/[0.03] px-4 py-3.5 space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <Skeleton className="h-11 rounded-xl" />
              <Skeleton className="h-11 rounded-xl" />
            </div>
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        </div>
        <SkeletonStatGrid count={4} />
        <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] overflow-hidden">
          <SkeletonListRows rows={3} withThumbnail />
        </div>
      </div>
    );
  }

  const planDisplayLabel = isPro ? 'Pro plan' : entitlements.planId === 'starter' ? 'Starter plan' : 'Free plan';
  const resolvedAvatarUrl = resolveAvatarUrl(
    profile.avatar_url,
    profile.user_id || profile.email || profile.username || ownerName,
  );
  const showAvatarImage = Boolean(resolvedAvatarUrl && !avatarLoadError);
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
          className="d21-settings-card rounded-[20px] bg-white dark:bg-[#141416] overflow-hidden"
        >
          <div className="p-5 sm:px-6 sm:py-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            {/* Identity Cluster */}
            <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
              <Link
                to="/dashboard/profile"
                onClick={() => triggerHaptic('selection')}
                aria-label="Open profile"
                className="relative shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] focus-visible:ring-offset-2 rounded-full"
              >
                {showAvatarImage ? (
                  <img
                    src={resolvedAvatarUrl}
                    alt={`${ownerName} profile photo`}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarLoadError(true)}
                    className="w-[58px] h-[58px] sm:w-16 sm:h-16 rounded-full object-cover ring-1 ring-black/[0.08] dark:ring-white/[0.14] bg-[#f7f8fa] dark:bg-[#1c1c1e]"
                  />
                ) : (
                  <div className="w-[58px] h-[58px] sm:w-16 sm:h-16 rounded-full bg-[#4F46E5] text-white font-bold text-[20px] sm:text-[22px] tracking-[-0.02em] flex items-center justify-center ring-1 ring-black/[0.08] dark:ring-white/[0.14]">
                    {getOwnerInitials(ownerName)}
                  </div>
                )}
              </Link>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 min-w-0">
                  <Heading level={1} className="d21-display text-[22px] sm:text-[24px] font-bold tracking-[-0.025em] text-[#17181c] dark:text-white leading-tight truncate">
                    {ownerName}
                  </Heading>
                  <span
                    className="w-[18px] h-[18px] rounded-full bg-[#007AFF] dark:bg-[#0A84FF] flex items-center justify-center shrink-0"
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

                <div className="mt-1 flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[13px] text-[#646b78] dark:text-[#8e8e93]">
                  <span className="font-medium text-[#17181c] dark:text-[#d4d4d8] truncate max-w-[160px] sm:max-w-none">
                    {ownerHandle}
                  </span>
                  <span aria-hidden="true" className="text-[#9aa1ad] dark:text-[#52525b]">·</span>
                  <Link
                    to="/dashboard/websites"
                    onClick={() => triggerHaptic('selection')}
                    className="font-semibold text-[#007AFF] dark:text-[#0A84FF] hover:opacity-80 tabular-nums whitespace-nowrap transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] rounded-sm"
                  >
                    {websites.length} website{websites.length === 1 ? '' : 's'}
                  </Link>
                  <span aria-hidden="true" className="text-[#9aa1ad] dark:text-[#52525b]">·</span>
                  <span className="font-medium text-[#646b78] dark:text-[#8e8e93] whitespace-nowrap">
                    {planDisplayLabel}
                  </span>
                </div>

                {profile.bio && (
                  <p className="mt-1 text-[13px] text-[#646b78] dark:text-[#8e8e93] truncate">
                    {profile.bio}
                  </p>
                )}
              </div>
            </div>

            {/* Desktop Action Cluster */}
            <div className="hidden md:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  setIsShareOpen(true);
                }}
                data-testid="overview-share-btn-desktop"
                className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-[12px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[13.5px] font-semibold text-[#17181c] dark:text-[#f4f4f5] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
              >
                <Share2 className="w-4 h-4 text-[#646b78] dark:text-[#a1a1aa]" aria-hidden="true" />
                Share Profile
              </button>
              <Link
                to="/dashboard/profile"
                onClick={() => triggerHaptic('selection')}
                className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-[12px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[13.5px] font-semibold text-[#17181c] dark:text-[#f4f4f5] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
              >
                <UserPen className="w-4 h-4 text-[#646b78] dark:text-[#a1a1aa]" aria-hidden="true" />
                Edit Profile
              </Link>
              <Link
                to="/dashboard/editor"
                onClick={() => triggerHaptic('medium')}
                className="d21-btn-primary inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-[12px] text-white text-[13.5px] font-semibold whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] focus-visible:ring-offset-2"
              >
                <Pencil className="w-4 h-4 text-white" aria-hidden="true" />
                Open Editor
              </Link>
            </div>
          </div>

          {/* Mobile Touch-First Action Tray */}
          <div className="md:hidden border-t border-[#e5e8ed] dark:border-white/[0.07] bg-[#f7f8fa] dark:bg-white/[0.03] px-4 py-3.5 space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  setIsShareOpen(true);
                }}
                data-testid="overview-share-btn-mobile"
                className="d21-settings-card w-full h-11 px-3 rounded-[13px] bg-white dark:bg-[#1c1c1e] hover:bg-[#ebedf2] dark:hover:bg-white/[0.12] text-[13.5px] font-semibold text-[#17181c] dark:text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
              >
                <Share2 className="w-4 h-4 text-[#646b78] dark:text-[#a1a1aa] shrink-0" aria-hidden="true" />
                Share Profile
              </button>
              <Link
                to="/dashboard/profile"
                onClick={() => triggerHaptic('selection')}
                className="d21-settings-card w-full h-11 px-3 rounded-[13px] bg-white dark:bg-[#1c1c1e] hover:bg-[#ebedf2] dark:hover:bg-white/[0.12] text-[13.5px] font-semibold text-[#17181c] dark:text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
              >
                <UserPen className="w-4 h-4 text-[#646b78] dark:text-[#a1a1aa] shrink-0" aria-hidden="true" />
                Edit Profile
              </Link>
            </div>
            <Link
              to="/dashboard/editor"
              onClick={() => triggerHaptic('medium')}
              className="d21-btn-primary w-full h-11 px-4 rounded-[13px] text-white text-[14px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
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
                <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] p-4 flex flex-col gap-2">
                  <IosIcon icon={icon} color={color} size="row" />
                  <span className="d21-display text-[22px] font-bold leading-none text-[#17181c] dark:text-white tabular-nums">{value}</span>
                  <span className="text-[12.5px] font-medium text-[#646b78] dark:text-[#8e8e93] leading-tight">{label}</span>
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
            <section className="space-y-2">
              <Heading level={2} className="px-1 text-[13px] font-medium tracking-[-0.01em] text-[#646b78] dark:text-[#8e8e93]">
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
                        onClick={() => {
                          triggerHaptic('selection');
                          planDrawer.openForFeature('basic_analytics', {
                            currentPlan: entitlements.planId,
                            source: 'overview-quick-action',
                          });
                        }}
                        className="d21-settings-card relative rounded-[18px] bg-white dark:bg-[#141416] p-4 flex flex-col items-center gap-2.5 text-center hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9500]"
                      >
                        <span className="absolute top-2.5 right-2.5 text-[#FF9500]" aria-label="Starter plan feature">
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                        <IosIcon icon={icon} color={color} size="feature" />
                        <span className="text-[13.5px] font-medium tracking-[-0.01em] text-[#17181c] dark:text-[#f4f4f5] leading-tight">{label}</span>
                      </button>
                    );
                  }
                  return (
                    <Link
                      key={label}
                      to={to}
                      onClick={() => triggerHaptic('selection')}
                      className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] p-4 flex flex-col items-center gap-2.5 text-center hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
                    >
                      <IosIcon icon={icon} color={color} size="feature" />
                      <span className="text-[13.5px] font-medium tracking-[-0.01em] text-[#17181c] dark:text-[#f4f4f5] leading-tight">{label}</span>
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
            <section className="space-y-2">
              <div className="px-1 flex items-center justify-between gap-2">
                <Heading level={2} className="text-[13px] font-medium tracking-[-0.01em] text-[#646b78] dark:text-[#8e8e93]">
                  Live Activity
                </Heading>
                <span className="text-[12px] font-medium text-[#646b78] dark:text-[#8e8e93] tabular-nums">
                  {pendingOrdersCount + unreadNotifications} active
                </span>
              </div>
              <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] overflow-hidden">
                <Link
                  to="/dashboard/orders"
                  onClick={() => triggerHaptic('selection')}
                  className="group relative flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#007AFF]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <IosIcon icon={ShoppingBag} color="blue" size="row" />
                    <div className="min-w-0">
                      <p className="text-[14.5px] font-medium tracking-[-0.012em] text-[#17181c] dark:text-[#f4f4f5] truncate">Orders &amp; Leads</p>
                      <p className="text-[12.5px] text-[#646b78] dark:text-[#8e8e93] truncate tabular-nums">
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
                    <ChevronRight className="w-4 h-4 text-[#9aa1ad] dark:text-[#52525b] group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                  </div>
                  <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 left-[60px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]" />
                </Link>

                <Link
                  to="/dashboard/notifications"
                  onClick={() => triggerHaptic('selection')}
                  className="group relative flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#007AFF]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <IosIcon icon={Bell} color="orange" size="row" />
                    <div className="min-w-0">
                      <p className="text-[14.5px] font-medium tracking-[-0.012em] text-[#17181c] dark:text-[#f4f4f5] truncate">Notifications</p>
                      <p className="text-[12.5px] text-[#646b78] dark:text-[#8e8e93] truncate tabular-nums">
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
                    <ChevronRight className="w-4 h-4 text-[#9aa1ad] dark:text-[#52525b] group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                  </div>
                </Link>
              </div>
            </section>
          </ScrollReveal>

          {/* Workspace Setup */}
          <ScrollReveal direction="right" distance={36} delay={0.06} amount={0.12}>
            <section className="space-y-2">
              <div className="px-1 flex items-center justify-between gap-2">
                <Heading level={2} className="text-[13px] font-medium tracking-[-0.01em] text-[#646b78] dark:text-[#8e8e93]">
                  Workspace Setup
                </Heading>
                <span className="text-[12px] font-semibold text-[#646b78] dark:text-[#8e8e93] tabular-nums">
                  {completedSetupCount}/{setupSteps.length} ready
                </span>
              </div>
              <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] overflow-hidden">
                <div>
                  {setupSteps.map((step) => (
                    <Link
                      key={step.label}
                      to={step.to}
                      onClick={() => triggerHaptic('selection')}
                      className="group relative flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045] transition-colors last:[&>.d21-row-sep]:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#007AFF]"
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        {step.done ? (
                          <CheckCircle2 className="w-4 h-4 text-[#34C759] shrink-0" aria-hidden="true" />
                        ) : (
                          <Circle className="w-4 h-4 text-[#9aa1ad] dark:text-[#52525b] shrink-0" aria-hidden="true" />
                        )}
                        <span
                          className={`text-[13.5px] truncate ${
                            step.done
                              ? 'text-[#646b78] dark:text-[#8e8e93] line-through'
                              : 'font-medium text-[#17181c] dark:text-[#f4f4f5]'
                          }`}
                        >
                          {step.label}
                        </span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#9aa1ad] dark:text-[#52525b] group-hover:translate-x-0.5 transition-transform shrink-0" aria-hidden="true" />
                      <span
                        aria-hidden="true"
                        className="d21-row-sep pointer-events-none absolute bottom-0 right-0 left-[44px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
                      />
                    </Link>
                  ))}
                </div>
                <div className="p-3.5 border-t border-[#e5e8ed] dark:border-white/[0.07] bg-[#f7f8fa]/60 dark:bg-white/[0.02] flex items-center gap-2">
                  <Link
                    to="/dashboard/editor"
                    onClick={() => triggerHaptic('medium')}
                    className="d21-btn-primary flex-1 inline-flex items-center justify-center gap-1.5 h-9 rounded-[11px] text-white text-[13px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
                  >
                    <Pencil className="w-3.5 h-3.5 text-white" aria-hidden="true" />
                    Open Editor
                  </Link>
                  <Link
                    to="/dashboard/templates"
                    onClick={() => triggerHaptic('selection')}
                    className="inline-flex items-center justify-center gap-1 h-9 px-3.5 rounded-[11px] bg-white dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] d21-settings-card text-[13px] font-semibold text-[#17181c] dark:text-[#f4f4f5] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
                  >
                    Templates
                  </Link>
                </div>
              </div>
            </section>
          </ScrollReveal>

          {/* Upgrade banner */}
          {!isPro && (
            <ScrollReveal direction="right" distance={34} delay={0.1} amount={0.1} margin="0px 0px 0px 0px">
              <section className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <IosIcon icon={Crown} color="orange" size="feature" />
                  <div className="min-w-0">
                    <p className="d21-display text-[15px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white">Upgrade to Pro</p>
                    <p className="text-[12px] text-[#646b78] dark:text-[#8e8e93] leading-[1.4]">
                      {entitlements.planId === 'starter'
                        ? 'External domain, booking queue & full customization.'
                        : 'Custom domain, analytics & unlimited items.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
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
                    });
                  }}
                  className="d21-btn-primary shrink-0 whitespace-nowrap inline-flex items-center justify-center px-3.5 h-8.5 rounded-[10px] text-[13px] font-semibold text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
                >
                  Upgrade
                </button>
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
    <section className="space-y-2">
      <div className="px-1 flex items-center justify-between">
        <Heading level={2} className="text-[13px] font-medium tracking-[-0.01em] text-[#646b78] dark:text-[#8e8e93]">
          My Websites
        </Heading>
        <Link
          to="/dashboard/websites"
          onClick={() => triggerHaptic('selection')}
          className="text-[13px] font-semibold text-[#007AFF] dark:text-[#0A84FF] inline-flex items-center gap-0.5 min-h-[24px] px-1 rounded-md hover:opacity-80 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
        >
          View All <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>

      {isLoading ? (
        <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] overflow-hidden">
          <SkeletonListRows rows={3} withThumbnail withAction={false} />
        </div>
      ) : list.length === 0 ? (
        <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] p-6 text-center flex flex-col items-center">
          <div className="w-40 mb-2">
            <HairlineAccent figure="exploded" intensity={0.5} play surface="white" label="Create your first website" />
          </div>
          <Heading level={3} className="d21-display text-[15.5px] font-semibold text-[#17181c] dark:text-white">
            Your websites will appear here
          </Heading>
          <p className="mt-1 max-w-sm text-[13px] text-[#646b78] dark:text-[#8e8e93]">
            Create your first website using one of our ready-made templates.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              to="/dashboard/websites/new"
              onClick={() => triggerHaptic('medium')}
              className="d21-btn-primary whitespace-nowrap inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[13px] text-[14px] font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
            >
              <Plus className="w-4 h-4 text-white shrink-0" aria-hidden="true" />
              Create Website
            </Link>
            <Link
              to="/dashboard/templates"
              onClick={() => triggerHaptic('selection')}
              className="whitespace-nowrap inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[13px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[14px] font-medium text-[#17181c] dark:text-[#f4f4f5] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]"
            >
              Browse Templates
            </Link>
          </div>
        </div>
      ) : (
        <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] overflow-hidden">
          {list.slice(0, 4).map((site) => {
            const suspended = isSiteEffectivelySuspended(site, profile);
            const planPaused = !suspended && site.plan_paused;
            return (
              <Link
                key={site.id}
                to={suspended ? '/dashboard/websites' : `/dashboard/websites/${site.slug || site.id}`}
                onClick={() => triggerHaptic('selection')}
                className={`group relative flex items-center gap-3.5 px-4 py-3.5 transition-colors last:[&>.d21-row-sep]:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#007AFF] ${
                  suspended
                    ? 'bg-[#FFF5F5] hover:bg-[#FFEAEA] dark:bg-[#2C1416] dark:hover:bg-[#3A1A1D]'
                    : planPaused
                    ? 'bg-[#FFFBF2] hover:bg-[#FFF4DF] dark:bg-[#2B2110] dark:hover:bg-[#382B14]'
                    : 'hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045]'
                }`}
              >
                <img
                  src={site.cover}
                  alt={`${site.name} preview`}
                  className={`w-12 h-12 rounded-[12px] object-cover ring-1 shrink-0 ${
                    suspended
                      ? 'ring-[#FF3B30]/40 grayscale-[35%] opacity-75'
                      : planPaused
                      ? 'ring-[#FF9500]/40 opacity-85'
                      : 'ring-black/[0.07] dark:ring-white/[0.12]'
                  }`}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`d21-display text-[15px] font-semibold tracking-[-0.015em] truncate ${suspended ? 'text-[#991B1B] dark:text-[#FCA5A5]' : 'text-[#17181c] dark:text-white'}`}>
                      {site.name}
                    </span>
                    <span
                      className={`text-[12px] font-semibold shrink-0 ${
                        suspended
                          ? 'text-[#FF3B30]'
                          : planPaused
                          ? 'text-[#B45309] dark:text-[#FBBF24]'
                          : site.status === 'live'
                          ? 'text-[#248A3D] dark:text-[#30D158]'
                          : 'text-[#C96900] dark:text-[#FF9F0A]'
                      }`}
                    >
                      {suspended ? 'Suspended' : planPaused ? 'Paused (Plan)' : site.status === 'live' ? 'Live' : 'Draft'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[13px] text-[#646b78] dark:text-[#8e8e93] truncate">
                    {site.template_name} · <span className={`font-mono ${suspended ? 'text-[#B91C1C] dark:text-[#FCA5A5] line-through' : planPaused ? 'text-[#92400E] dark:text-[#FBBF24]' : 'text-[#007AFF] dark:text-[#0A84FF]'}`}>{displaySlugUrl(site.slug)}</span>
                  </p>
                </div>
                <ChevronRight className={`w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform ${suspended ? 'text-[#FF3B30]/60' : planPaused ? 'text-[#FF9500]/70' : 'text-[#9aa1ad] dark:text-[#52525b]'}`} />
                <span
                  aria-hidden="true"
                  className="d21-row-sep pointer-events-none absolute bottom-0 right-0 left-[76px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
                />
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
};
