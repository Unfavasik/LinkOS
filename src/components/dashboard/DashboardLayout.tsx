import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Outlet, Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { displaySlugUrl, fullSlugUrl } from '../../lib/siteConfig';
import { AnimatePresence, motion } from 'motion/react';
import { ProgressiveBlur } from '../common/ProgressiveBlur';
import { useScrollDirectionHide } from '../../hooks/useScrollDirectionHide';
import {
  LayoutDashboard,
  Globe,
  Package,
  ShoppingBag,
  Users,
  BarChart3,
  QrCode as QrIcon,
  Ticket,
  LayoutTemplate,
  Bookmark,
  Settings,
  Copy,
  Check,
  LogOut,
  Sparkles,
  HelpCircle,
  CreditCard,
  Bell,
  UserCog,
  Loader2,
  Home,
  Megaphone,
  ChevronRight,
  Lock,
  LayoutGrid,
  Plus,
  PlusCircle,
  Share2,
  Moon,
  Sun,
} from 'lucide-react';
import useSWR, { useSWRConfig } from 'swr';
import { useAppTheme } from '../../lib/appTheme';
import { LinkOsLogo, LinkosBrand } from '../common/LinkOsLogo';
import { IosIcon, type IosIconColor } from '../common/IosIcon';
import { AccountMenuPopover } from '../common/AccountMenuPopover';
import { MenuDrawer } from '../common/MenuDrawer';
import { navProfileKey } from '../../hooks/useNavProfile';
import { StorageService } from '../../lib/storage';
import { getDeterministicJonnaAvatar } from '../../lib/avatars';
import { extractMetadataUsername } from '../../lib/accountUsername';
import {
  buildLoginRedirectUrl,
  mergeActiveUserIdentity,
  readPersistedSupabaseSessionUser,
  shouldRedirectDashboardToLogin,
} from '../../lib/authSession';
import { supabaseAuthStorage } from '../../lib/volatileStorage';
import { supabase } from '../../lib/supabase';
import { fetchMyWebsites, syncMyPlanLifecycle } from '../../lib/websites';
import { Profile } from '../../types';
import { ShareModal } from '../profile/ShareModal';
import { SuspendedAccountPage } from '../../pages/SuspendedAccountPage';
import { useIsAdmin, verifyAdmin } from '../../lib/adminAuth';
import { loadPublishedAnnouncements, type Announcement } from '../../lib/announcements';
import { useUserNotifications } from '../../lib/userNotifications';
import {
  usePlanEntitlements,
  planDisplayName,
  type PlanFeatureKey,
} from '../../lib/planLimits';
import {
  buildNavPlanBadge,
  getDashboardMobileDockTabs,
  getDashboardNavGroups,
  isNavPathActive,
  resolveDashboardSectionTitle,
  resolveNavRole,
} from '../../lib/navigationFlow';
import { planDrawer } from '../../lib/planDrawerStore';
import { triggerHaptic } from '../../lib/haptics';
import {
  shouldTriggerNotificationFeedback,
  useNotificationSettings,
} from '../../lib/notificationSettings';
import { playNotificationSound } from '../../lib/notificationSounds';
import { iosToast } from '../../lib/iosToastStore';

const SPRING_TAB = { type: 'spring' as const, stiffness: 460, damping: 34, mass: 0.6 };

interface NavItem {
  label: string;
  path: string;
  icon: React.ElementType;
  color: IosIconColor;
  exact?: boolean;
  query?: string;
  locked?: boolean;
  lockedFeatureKey?: PlanFeatureKey;
  badgeText?: string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const DOCK_ICONS: Record<string, React.ElementType> = {
  overview: LayoutDashboard,
  sites: Globe,
  create: Plus,
  products: Package,
  menu: LayoutGrid,
};

const DASHBOARD_ITEM_META: Record<string, { icon: React.ElementType; color: IosIconColor }> = {
  overview: { icon: LayoutDashboard, color: 'blue' },
  websites: { icon: Globe, color: 'teal' },
  'new-website': { icon: PlusCircle, color: 'green' },
  templates: { icon: LayoutTemplate, color: 'purple' },
  'saved-templates': { icon: Bookmark, color: 'indigo' },
  products: { icon: Package, color: 'blue' },
  orders: { icon: ShoppingBag, color: 'green' },
  queue: { icon: Ticket, color: 'green' },
  customers: { icon: Users, color: 'teal' },
  analytics: { icon: BarChart3, color: 'orange' },
  qr: { icon: QrIcon, color: 'teal' },
  profile: { icon: UserCog, color: 'indigo' },
  notifications: { icon: Bell, color: 'red' },
  settings: { icon: Settings, color: 'gray' },
};

export const DashboardLayout: React.FC = () => {
  const location = useLocation();
  const locationRef = useRef({ pathname: location.pathname, search: location.search });
  locationRef.current = { pathname: location.pathname, search: location.search };
  const isEditorRoute = location.pathname.startsWith('/dashboard/editor');
  const isProfileRoute = location.pathname === '/dashboard/profile';
  const isSettingsRoute = location.pathname === '/dashboard/settings';
  const isDeleteAccountRoute = location.pathname === '/dashboard/delete-account';
  const isStandaloneMobileSheet = isProfileRoute || isSettingsRoute || isDeleteAccountRoute;
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [copied, setCopied] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const isShareOpen = searchParams.get('modal') === 'share';
  const setIsShareOpen = (open: boolean) => {
    const updated = new URLSearchParams(searchParams);
    if (open) updated.set('modal', 'share');
    else updated.delete('modal');
    setSearchParams(updated, { replace: true });
  };
  const { items: notifItems, unread: notifUnread } = useUserNotifications();
  const { settings: notifSettings } = useNotificationSettings();
  const showUnreadBadge = notifSettings.enabled && notifSettings.unreadBadge && notifUnread > 0;
  const prevNotifCountRef = useRef<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const isVerifiedAdmin = useIsAdmin();
  const { isDark, toggleTheme } = useAppTheme();

  useEffect(() => {
    if (prevNotifCountRef.current === null) {
      prevNotifCountRef.current = notifUnread;
      return;
    }
    if (notifUnread > prevNotifCountRef.current) {
      const newest = notifItems[0];
      const decision = shouldTriggerNotificationFeedback(
        newest?.kind === 'announcement' ? 'announcement' : 'general',
        notifSettings,
      );
      if (decision.playSound) {
        playNotificationSound(notifSettings.soundType);
      }
      if (decision.vibrate) {
        triggerHaptic('light');
      }
      if (decision.showBanner && newest?.title) {
        iosToast.info(newest.title, newest.body || undefined);
      }
    }
    prevNotifCountRef.current = notifUnread;
  }, [notifUnread, notifItems, notifSettings]);

  const { mutate: globalMutate } = useSWRConfig();
  const { data: announcements } = useSWR('dashboard-announcements', loadPublishedAnnouncements, {
    revalidateOnFocus: false,
  });
  const { data: myWebsites = [] } = useSWR(
    profile && !isVerifiedAdmin ? 'my-websites' : null,
    fetchMyWebsites,
    { revalidateOnFocus: false },
  );

  const dockHidden = useScrollDirectionHide();
  const pausedWebsiteCount = useMemo(
    () => myWebsites.filter((w) => w.plan_paused).length,
    [myWebsites],
  );

  const latestAnnouncement: Announcement | undefined = announcements?.find((a) => a.published);
  const isAdmin = isVerifiedAdmin;
  const role = resolveNavRole(Boolean(profile), isAdmin);
  const { entitlements } = usePlanEntitlements(profile);
  const { lifecycle, badge: planBadge } = useMemo(
    () => buildNavPlanBadge(profile, pausedWebsiteCount),
    [profile, pausedWebsiteCount],
  );

  useEffect(() => {
    if (isVerifiedAdmin) return;
    let active = true;
    void syncMyPlanLifecycle().then(async (res) => {
      if (!active || !res?.ok) return;
      if (
        (res.newly_paused ?? 0) > 0 ||
        (res.restored_count ?? 0) > 0 ||
        res.plan_status === 'expired' ||
        res.plan_status === 'grace'
      ) {
        const refreshed = await StorageService.getCurrentUserProfile().catch(() => null);
        if (active && refreshed) setProfile(refreshed);
        void globalMutate('my-websites');
      }
    });
    return () => {
      active = false;
    };
  }, [globalMutate, isVerifiedAdmin]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!profile?.user_id) return;
    void globalMutate(navProfileKey(profile.user_id), profile, false);
  }, [profile, globalMutate]);

  useEffect(() => {
    let isMounted = true;
    const withTimeout = <T,>(promise: Promise<T>, ms: number, fallback: T): Promise<T> =>
      Promise.race([
        promise,
        new Promise<T>((resolve) => window.setTimeout(() => resolve(fallback), ms)),
      ]);

    const buildFallbackProfile = (u: { id: string; email?: string; username?: string; business_name?: string; plan?: string }): Profile => ({
      id: `profile_${u.id}`,
      user_id: u.id,
      business_name: u.business_name || (u.email ? u.email.split('@')[0] : 'My Business'),
      username: u.username || (u.email ? u.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '') : 'mybusiness'),
      category: 'General Business',
      description: '',
      logo_url: '',
      avatar_url: getDeterministicJonnaAvatar(u.id || u.email || u.username),
      phone: '',
      whatsapp: '',
      email: u.email || '',
      website: '',
      address: '',
      city: '',
      state: '',
      country: 'India',
      theme: 'neutral',
      accent_color: '#007AFF',
      button_style: 'rounded',
      font_family: 'inter',
      plan: (u.plan === 'pro' || u.plan === 'starter' ? u.plan : 'free'),
      verified: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    async function load() {
      if (isVerifiedAdmin) return;
      let hadNetworkError = false;
      try {
        let activeUser = StorageService.getActiveUser();
        const persistedStorageUser = readPersistedSupabaseSessionUser(supabaseAuthStorage);
        let sessionUser = null;

        if (!activeUser && persistedStorageUser) {
          activeUser = persistedStorageUser;
          StorageService.setActiveUser(activeUser);
        }

        if (supabase) {
          let gotError = false;
          let timerId: number | null = null;
          const sessionRes = await Promise.race([
            supabase.auth
              .getSession()
              .then((res) => {
                if (res.error) gotError = true;
                return res;
              })
              .catch(() => {
                gotError = true;
                return { data: { session: null }, error: null };
              }),
            new Promise<{ data: { session: null }; error: null }>((resolve) => {
              timerId = window.setTimeout(() => {
                gotError = true;
                resolve({ data: { session: null }, error: null });
              }, 5000);
            }),
          ]);
          if (timerId !== null) window.clearTimeout(timerId);
          if (gotError) {
            hadNetworkError = true;
          }
          if (sessionRes.data.session?.user) {
            const { data: aal } = await supabase.auth.mfa
              .getAuthenticatorAssuranceLevel()
              .catch(() => ({ data: null }));
            if (aal?.nextLevel === 'aal2' && aal?.currentLevel !== 'aal2') {
              if (isMounted) {
                navigate(
                  buildLoginRedirectUrl(locationRef.current.pathname, locationRef.current.search),
                  { replace: true },
                );
              }
              return;
            }
            const su = sessionRes.data.session.user;
            sessionUser = mergeActiveUserIdentity(StorageService.getActiveUser(), {
              id: su.id,
              email: su.email || '',
              username: extractMetadataUsername(su.user_metadata) || undefined,
            });
            activeUser = sessionUser;
            StorageService.setActiveUser(activeUser);
          } else if (
            !hadNetworkError &&
            !persistedStorageUser &&
            activeUser &&
            !activeUser.id.startsWith('user_')
          ) {
            StorageService.setActiveUser(null);
            activeUser = null;
          }
        }

        if (
          shouldRedirectDashboardToLogin({
            activeUser,
            sessionUser,
            persistedStorageUser,
            hadNetworkError,
          })
        ) {
          if (isMounted) {
            navigate(
              buildLoginRedirectUrl(locationRef.current.pathname, locationRef.current.search),
              { replace: true },
            );
          }
          return;
        }

        if (!activeUser) return;

        // Early admin guard: redirect verified admins to /admin before fetching member data.
        const adminRecord = activeUser.email
          ? await verifyAdmin(activeUser.email, activeUser.id).catch(() => null)
          : null;
        if (!isMounted) return;
        if (adminRecord) {
          navigate('/admin', { replace: true });
          return;
        }

        // Render cached or safe fallback profile immediately so slow networks
        // never trap the user on a spinner or kick them back to /login.
        const localCached = StorageService.findLocalProfile(activeUser);
        if (isMounted) {
          setProfile((prev) => prev ?? localCached ?? buildFallbackProfile(activeUser));
        }

        const p = await withTimeout(
          StorageService.getCurrentUserProfile().catch(() => localCached),
          7000,
          localCached,
        );
        if (!isMounted) return;
        if (p) {
          setProfile(p);
        }
      } catch {
        if (!isMounted) return;
        const activeUser =
          StorageService.getActiveUser() || readPersistedSupabaseSessionUser(supabaseAuthStorage);
        if (activeUser) {
          const fallback = StorageService.findLocalProfile(activeUser) || buildFallbackProfile(activeUser);
          setProfile((prev) => prev ?? fallback);
        }
      }
    }
    void load();
    return () => {
      isMounted = false;
    };
  }, [navigate, isVerifiedAdmin]);

  useEffect(() => {
    if (isVerifiedAdmin) navigate('/admin', { replace: true });
  }, [isVerifiedAdmin, navigate]);

  if (profile?.is_suspended) {
    return <SuspendedAccountPage profile={profile} />;
  }

  const username = profile?.username || '';
  const fullPageUrl = fullSlugUrl(username);

  const handleCopyLink = () => {
    if (!username) return;
    navigator.clipboard.writeText(fullPageUrl);
    triggerHaptic('success');
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleLogout = () => {
    triggerHaptic('warning');
    StorageService.logout();
    navigate('/');
  };

  const navGroups: NavGroup[] = getDashboardNavGroups().map((group) => ({
    title: group.title,
    items: group.items.map<NavItem>((item) => {
      const meta = DASHBOARD_ITEM_META[item.id] ?? { icon: LayoutDashboard, color: 'blue' as IosIconColor };
      const locked =
        item.featureKey === 'booking_whatsapp'
          ? !entitlements.canUseBookingAndWhatsappCta
          : item.featureKey === 'basic_analytics'
            ? !entitlements.canUseAnalytics
            : false;
      const badgeText =
        item.id === 'websites' && pausedWebsiteCount > 0
          ? `${pausedWebsiteCount} paused`
          : item.id === 'notifications' && showUnreadBadge
            ? `${notifUnread > 99 ? '99+' : notifUnread} new`
            : undefined;
      return {
        label: item.label,
        path: item.to,
        icon: meta.icon,
        color: meta.color,
        exact: item.exact,
        query: item.query,
        locked,
        lockedFeatureKey: item.featureKey,
        badgeText,
      };
    }),
  }));

  const dockTabs = getDashboardMobileDockTabs();
  const currentSectionLabel = resolveDashboardSectionTitle(location.pathname, location.search);

  const isActive = (item: { path: string; exact?: boolean; query?: string }) =>
    isNavPathActive(location.pathname, location.search, {
      to: item.path,
      exact: item.exact,
      query: item.query,
    });

  const isPrimaryDockLinkActive = dockTabs.some(
    (tab) => tab.to && !tab.isPrimaryAction && isActive({ path: tab.to, exact: tab.id === 'overview' }),
  );
  const isMenuDockActive = mobileMenuOpen || (!isPrimaryDockLinkActive && location.pathname !== '/dashboard/websites/new');

  const announcementCard = latestAnnouncement ? (
    <Link
      to="/announcements"
      onClick={() => triggerHaptic('selection')}
      className="d21-settings-card group block p-3.5 rounded-[18px] bg-white dark:bg-[#141416] hover:bg-[#f7f8fa] dark:hover:bg-white/[0.04] transition-colors"
    >
      <div className="flex items-center gap-2 mb-1.5">
        <IosIcon icon={Megaphone} color="orange" size="compact" />
        <span className="text-[12px] font-medium tracking-[-0.01em] text-[#646b78] dark:text-[#8e8e93]">
          What&apos;s New
        </span>
      </div>
      <p className="d21-display text-[14px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white leading-snug line-clamp-2">
        {latestAnnouncement.title}
      </p>
      <p className="text-[12px] text-[#646b78] dark:text-[#8e8e93] mt-1 line-clamp-2 leading-relaxed">
        {latestAnnouncement.body}
      </p>
      <span className="inline-flex items-center gap-1 mt-2 text-[12px] font-semibold text-[#007AFF] dark:text-[#0A84FF] group-hover:translate-x-0.5 transition-transform">
        Read more <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
      </span>
    </Link>
  ) : null;

  const renderNavGroups = (onItemClick?: () => void) => (
    <div className="space-y-4">
      {navGroups.map((group) => (
        <div key={group.title} className="space-y-1.5">
          <p className="px-3 text-[12.5px] font-medium tracking-[-0.01em] text-[#646b78] dark:text-[#8e8e93]">
            {group.title}
          </p>
          <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] overflow-hidden">
            {group.items.map((item) => {
              const active = isActive(item);
              if (item.locked && item.lockedFeatureKey) {
                const featureKey = item.lockedFeatureKey;
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      onItemClick?.();
                      planDrawer.openForFeature(featureKey, {
                        currentPlan: entitlements.planId,
                        source: 'dashboard-sidebar',
                      });
                    }}
                    className="group relative w-full flex items-center gap-2.5 px-3 py-2 text-[13.5px] text-[#17181c] dark:text-[#f4f4f5] font-medium hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045] transition-colors duration-150 text-left cursor-pointer last:[&>.d21-row-sep]:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2b8cf2]/50"
                  >
                    <IosIcon icon={item.icon} color={item.color} size="row" />
                    <span className="flex-1 truncate">{item.label}</span>
                    <Lock className="w-3.5 h-3.5 shrink-0 text-[#FF9500]" aria-label="Upgrade plan required" />
                    <span
                      aria-hidden="true"
                      className="d21-row-sep pointer-events-none absolute bottom-0 right-0 left-[52px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
                    />
                  </button>
                );
              }
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => {
                    triggerHaptic('selection');
                    onItemClick?.();
                  }}
                  className={`group relative flex items-center gap-2.5 px-3 py-2 text-[13.5px] transition-colors duration-150 last:[&>.d21-row-sep]:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2b8cf2]/50 ${
                    active
                      ? 'bg-[#007AFF]/[0.08] dark:bg-[#0A84FF]/[0.16] text-[#007AFF] dark:text-[#0A84FF] font-semibold'
                      : 'text-[#17181c] dark:text-[#f4f4f5] font-medium hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045]'
                  }`}
                >
                  <IosIcon icon={item.icon} color={item.color} size="row" />
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.badgeText ? (
                    <span className="rounded-full bg-[#FF9500]/15 dark:bg-[#FF9F0A]/20 px-2 py-0.5 text-[10.5px] font-semibold text-[#B45309] dark:text-[#FBBF24] tabular-nums shrink-0">
                      {item.badgeText}
                    </span>
                  ) : (
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform ${
                        active ? 'text-[#007AFF] dark:text-[#0A84FF]' : 'text-[#9aa1ad] dark:text-[#52525b]'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className="d21-row-sep pointer-events-none absolute bottom-0 right-0 left-[56px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
                  />
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  const planCard = (onLinkClick?: () => void) => {
    const isAttention = planBadge.needsAttention;
    const recommendedTier = planBadge.recommendedTier;

    return (
      <div
        className={`d21-settings-card p-4 rounded-[18px] text-left ${
          isAttention
            ? 'bg-[#FFFBF2] dark:bg-[#241B0E] ring-1 ring-[#FF9500]/35'
            : 'bg-white dark:bg-[#141416]'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <IosIcon
              icon={Sparkles}
              color={isAttention ? 'orange' : entitlements.planId === 'pro' ? 'green' : 'blue'}
              size="row"
            />
            <span className="d21-display text-[14.5px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white truncate">
              {isAttention ? planBadge.label : (
                <>
                  <LinkosBrand tone={isDark ? 'light' : 'dark'} /> {entitlements.planName}
                </>
              )}
            </span>
          </div>
        </div>
        <p className="text-[12.5px] text-[#646b78] dark:text-[#8e8e93] mb-3 leading-[1.45] tabular-nums">
          {isAttention && pausedWebsiteCount > 0
            ? `${pausedWebsiteCount} website${pausedWebsiteCount === 1 ? '' : 's'} safely paused. Renew to restore instantly.`
            : `${entitlements.websiteLimit === null ? 'Unlimited websites' : `${entitlements.websiteLimit} live site${entitlements.websiteLimit === 1 ? '' : 's'}`} · ${entitlements.productLimit === null ? 'Unlimited products' : `Up to ${entitlements.productLimit} products`}`}
        </p>
        {recommendedTier ? (
          <button
            type="button"
            onClick={() => {
              triggerHaptic('selection');
              onLinkClick?.();
              planDrawer.open({
                title:
                  lifecycle.status === 'expired' || pausedWebsiteCount > 0
                    ? `Renew ${planDisplayName(recommendedTier)} & Restore All`
                    : `Upgrade to ${planDisplayName(recommendedTier)}`,
                description:
                  pausedWebsiteCount > 0
                    ? `Renew your ${planDisplayName(recommendedTier)} plan to bring all ${pausedWebsiteCount} paused websites back live with zero data loss.`
                    : recommendedTier === 'starter'
                      ? 'Unlock up to 3 websites, unlimited products, premium templates, photo gallery, and analytics.'
                      : 'Unlock up to 5 websites, live queue & WhatsApp booking, custom domains, discounts, reviews, and priority support.',
                currentPlan: entitlements.planId,
                requiredPlan: recommendedTier,
                source: 'dashboard-plan-card',
              });
            }}
            className={`w-full inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-[13px] text-white text-[13.5px] font-semibold transition-all cursor-pointer ${
              isAttention
                ? 'bg-[#FF9500] hover:bg-[#e68600] shadow-xs'
                : 'd21-btn-primary'
            }`}
          >
            <CreditCard className="w-4 h-4 text-white" />
            <span>{planBadge.actionLabel}</span>
          </button>
        ) : (
          <Link
            to="/dashboard/settings"
            onClick={() => {
              triggerHaptic('selection');
              onLinkClick?.();
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-[12px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[#17181c] dark:text-[#f4f4f5] text-[13px] font-semibold transition-colors"
          >
            <span>All Pro features unlocked</span>
          </Link>
        )}
      </div>
    );
  };

  if (!profile) {
    return (
      <div className="min-h-screen bg-[var(--ios-background)] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#007AFF]" aria-label="Loading dashboard" />
      </div>
    );
  }

  return (
    <div
      className={`ios-dashboard min-h-screen flex flex-col selection:bg-[#0079ea] selection:text-white ${
        isDark ? 'bg-[#000000] text-white' : 'bg-[#f7f8fa] text-[#17181c]'
      }`}
    >
      {/* 1. TOP HEADER — Unified Website & Workspace Utility Bar */}
      {!isEditorRoute && (
        <ProgressiveBlur
          edge="viewport-top"
          className={`z-30 ${isStandaloneMobileSheet ? 'hidden lg:block' : ''}`}
        />
      )}
      <header
        hidden={isEditorRoute}
        className={`ios-glass-nav sticky top-0 z-40 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none focus-within:translate-y-0 focus-within:opacity-100 focus-within:pointer-events-auto ${
          isStandaloneMobileSheet ? 'hidden lg:block' : ''
        } ${
          dockHidden && !mobileMenuOpen && !isShareOpen && !confirmLogout
            ? '-translate-y-full opacity-0 pointer-events-none'
            : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-12 lg:h-14 flex items-center justify-between gap-3">
          {/* Left: Logo + Breadcrumb + Compact Public Site Links */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <Link to="/dashboard" aria-label="Linkos dashboard home" className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 rounded-lg">
                <LinkOsLogo size="md" tone={isDark ? 'light' : 'dark'} />
              </Link>
              <span className="inline-flex items-center gap-1.5 text-[13px] text-[#646b78] dark:text-[#8e8e93] min-w-0">
                <span aria-hidden="true" className="text-[#9aa1ad] dark:text-[#52525b]">/</span>
                <span className="d21-display font-semibold text-[#17181c] dark:text-white truncate max-w-[120px] sm:max-w-[180px]">
                  {currentSectionLabel}
                </span>
              </span>
            </div>

            <nav aria-label="Public site shortcuts" className="hidden md:flex items-center gap-0.5 pl-2.5 border-l border-[#e5e8ed] dark:border-white/[0.1]">
              <Link
                to="/templates"
                onClick={() => triggerHaptic('selection')}
                className="px-2.5 py-1.5 rounded-xl text-[13px] font-medium text-[#646b78] dark:text-[#a1a1aa] hover:text-[#17181c] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
              >
                Templates
              </Link>
              <Link
                to="/resources"
                onClick={() => triggerHaptic('selection')}
                className="px-2.5 py-1.5 rounded-xl text-[13px] font-medium text-[#646b78] dark:text-[#a1a1aa] hover:text-[#17181c] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
              >
                Resources
              </Link>
              <Link
                to="/"
                onClick={() => triggerHaptic('selection')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[13px] font-medium text-[#646b78] dark:text-[#a1a1aa] hover:text-[#17181c] dark:hover:text-white hover:bg-black/[0.04] dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
              >
                <Home className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Visit Site</span>
              </Link>
            </nav>
          </div>

          {/* Center (Desktop xl+): Live Page Pill with inline Copy & Share */}
          {username && (
            <div className="d21-settings-card hidden xl:flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-[14px] bg-white dark:bg-[#141416] max-w-md">
              <span className="w-2 h-2 rounded-full bg-[#34C759] shrink-0" aria-hidden="true" />
              <span className="font-mono text-[12.5px] font-semibold text-[#17181c] dark:text-white truncate max-w-[180px]">
                {displaySlugUrl(username)}
              </span>
              <div className="h-4 w-px bg-[#e5e8ed] dark:bg-white/[0.1] mx-1 shrink-0" aria-hidden="true" />
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-[#f7f8fa] dark:hover:bg-white/[0.08] text-[12px] font-semibold text-[#007AFF] dark:text-[#0A84FF] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#34C759]" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setIsShareOpen(true);
                }}
                aria-label="Share live page"
                className="inline-flex items-center justify-center w-7 h-7 rounded-lg hover:bg-[#f7f8fa] dark:hover:bg-white/[0.08] text-[#646b78] dark:text-[#8e8e93] hover:text-[#17181c] dark:hover:text-white transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                title="Share & QR Code"
              >
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Right: Quick + New Site (desktop), Share (mobile/lg), Theme Toggle, Notifications, Account Menu */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              to="/dashboard/websites/new"
              onClick={() => triggerHaptic('medium')}
              className="d21-btn-primary hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] rounded-[12px] text-white text-[13px] font-semibold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
            >
              <Plus className="w-4 h-4 text-white" aria-hidden="true" />
              <span>New Site</span>
            </Link>

            {username && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  setIsShareOpen(true);
                }}
                aria-label="Share live page"
                className="xl:hidden w-9 h-9 rounded-xl border border-black/[0.07] dark:border-white/15 bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 flex items-center justify-center text-[#17181c] dark:text-[#f4f4f5] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={(e) => toggleTheme(e)}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-9 h-9 rounded-xl border border-white/85 dark:border-white/15 bg-white/70 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 active:scale-95 flex items-center justify-center text-[#3C3C43] dark:text-[#E5E5EA] transition-[background-color,transform] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 overflow-hidden"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={isDark ? 'sun' : 'moon'}
                  initial={{ rotate: -45, scale: 0.65, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: 45, scale: 0.65, opacity: 0 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-flex"
                >
                  {isDark ? <Sun className="w-[18px] h-[18px]" aria-hidden="true" /> : <Moon className="w-[18px] h-[18px]" aria-hidden="true" />}
                </motion.span>
              </AnimatePresence>
            </button>

            <button
              type="button"
              aria-label="Notifications"
              onClick={() => {
                triggerHaptic('light');
                navigate('/dashboard/notifications');
              }}
              className="relative w-9 h-9 rounded-xl border border-white/85 dark:border-white/15 bg-white/70 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 active:scale-95 flex items-center justify-center text-[#3C3C43] dark:text-[#E5E5EA] transition-[background-color,transform] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
            >
              <Bell className="w-[18px] h-[18px]" aria-hidden="true" />
              {showUnreadBadge && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#FF3B30] text-[10px] font-semibold text-white flex items-center justify-center tabular-nums ring-2 ring-white dark:ring-[#1C1C1E]">
                  {notifUnread > 9 ? '9+' : notifUnread}
                </span>
              )}
            </button>

            <AccountMenuPopover
              role={role}
              surface="dashboard"
              profile={profile}
              pausedWebsiteCount={pausedWebsiteCount}
              onShare={() => setIsShareOpen(true)}
              onRequestLogout={() => setConfirmLogout(true)}
              showLabel
            />
          </div>
        </div>
      </header>

      {/* 2. BODY LAYOUT (Sidebar + Main Area) */}
      <div className={`flex-1 min-h-0 w-full mx-auto py-3.5 sm:py-4 lg:py-5 flex gap-4 lg:gap-5 ${isEditorRoute ? 'px-3.5 sm:px-6' : 'max-w-7xl px-3.5 sm:px-6 lg:px-8'}`}>
        {/* Desktop Sidebar — Clean Grouped Apple iOS Workspace Navigation */}
        <aside hidden={isEditorRoute} className="hidden lg:flex flex-col w-56 shrink-0 space-y-3.5">
          <nav aria-label="Dashboard navigation">
            {renderNavGroups()}
          </nav>

          {announcementCard && <div>{announcementCard}</div>}

          {planCard()}

          {/* Subtle Utilities Footer */}
          <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] overflow-hidden">
            <Link
              to="/"
              onClick={() => triggerHaptic('selection')}
              className="group relative flex items-center gap-3 px-3.5 py-2.5 text-[14px] font-medium text-[#17181c] dark:text-[#f4f4f5] hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2b8cf2]/50"
            >
              <IosIcon icon={Home} color="blue" size="row" />
              <span className="flex-1">Visit Public Site</span>
              <ChevronRight className="w-4 h-4 text-[#9aa1ad] dark:text-[#52525b] group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 left-[56px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]" />
            </Link>
            <Link
              to="/help"
              onClick={() => triggerHaptic('selection')}
              className="group relative flex items-center gap-3 px-3.5 py-2.5 text-[14px] font-medium text-[#17181c] dark:text-[#f4f4f5] hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2b8cf2]/50"
            >
              <IosIcon icon={HelpCircle} color="teal" size="row" />
              <span className="flex-1">Help &amp; Support</span>
              <ChevronRight className="w-4 h-4 text-[#9aa1ad] dark:text-[#52525b] group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 left-[56px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]" />
            </Link>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('selection');
                setConfirmLogout(true);
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 text-[14px] font-medium text-[#FF3B30] dark:text-[#FF453A] hover:bg-[#FF3B30]/[0.06] dark:hover:bg-[#FF453A]/[0.12] transition-colors text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FF3B30]/50"
            >
              <IosIcon icon={LogOut} color="red" size="row" />
              <span className="flex-1">Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Unified Slide-out Menu Drawer — Triggered cleanly by Bottom Dock "Menu" tab */}
        <MenuDrawer
          open={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
          pausedWebsiteCount={pausedWebsiteCount}
          onShare={() => setIsShareOpen(true)}
          onRequestLogout={() => {
            setMobileMenuOpen(false);
            setConfirmLogout(true);
          }}
        />

        {/* Main Content Area */}
        <main className={`flex-1 min-w-0 min-h-0 overflow-x-clip ${isEditorRoute ? 'pb-6 lg:pb-0' : 'pb-24 lg:pb-0'}`}>
          <Outlet context={{ profile, setProfile }} />
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar — Unified Apple iOS Settings Surface Dock */}
      {!isEditorRoute && !isStandaloneMobileSheet && (
        <ProgressiveBlur edge="viewport-bottom" className="z-30" />
      )}
      <nav
        hidden={isEditorRoute || isStandaloneMobileSheet}
        aria-label="Dashboard primary"
        aria-hidden={dockHidden || undefined}
        className={`lg:hidden fixed bottom-0 inset-x-0 z-40 pointer-events-none px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          dockHidden ? 'translate-y-[calc(100%+28px)] opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        <div
          className={`ios-glass-dock mx-auto max-w-[396px] rounded-full p-1.5 ${
            dockHidden ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
        >
          <div className="grid grid-cols-5 items-center gap-1">
            {dockTabs.map((tab) => {
              const Icon = DOCK_ICONS[tab.id] || LayoutDashboard;

              if (tab.isPrimaryAction && tab.to) {
                const isCreateActive = !mobileMenuOpen && isActive({ path: tab.to });
                return (
                  <Link
                    key={tab.id}
                    to={tab.to}
                    onClick={() => triggerHaptic('medium')}
                    aria-current={isCreateActive ? 'page' : undefined}
                    aria-label={tab.label}
                    className="relative flex flex-col items-center justify-center min-h-[46px] rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                  >
                    <motion.span
                      whileTap={{ scale: 0.92 }}
                      transition={SPRING_TAB}
                      className={`d21-btn-primary inline-flex items-center justify-center w-11 h-11 rounded-full text-white ${
                        isCreateActive ? 'ring-2 ring-[#007AFF]/45 ring-offset-2 ring-offset-white dark:ring-offset-[#141416]' : ''
                      }`}
                    >
                      <Icon className="w-[20px] h-[20px] text-white" strokeWidth={2.25} />
                    </motion.span>
                  </Link>
                );
              }

              if (tab.action === 'open-menu') {
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setMobileMenuOpen((prev) => !prev);
                    }}
                    aria-expanded={mobileMenuOpen}
                    data-testid="dashboard-dock-menu-btn"
                    className={`relative flex flex-col items-center justify-center min-h-[46px] rounded-full px-1 py-1 text-[10.5px] tracking-[-0.01em] transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 ${
                      isMenuDockActive
                        ? 'text-[#111113] dark:text-white'
                        : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#111113] dark:hover:text-white'
                    }`}
                  >
                    {isMenuDockActive && (
                      <motion.span
                        layoutId="dashboard-dock-active-pill"
                        transition={SPRING_TAB}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-black/[0.06] dark:bg-white/[0.12]"
                      />
                    )}
                    <motion.span
                      whileTap={{ scale: 0.92 }}
                      transition={SPRING_TAB}
                      className="relative z-10 inline-flex flex-col items-center gap-0.5"
                    >
                      <span className="relative">
                        <Icon
                          className="w-[19px] h-[19px]"
                          strokeWidth={isMenuDockActive ? 2.1 : 1.7}
                        />
                        {showUnreadBadge && (
                          <span
                            aria-hidden="true"
                            className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-[#FF3B30] ring-2 ring-white dark:ring-[#141416]"
                          />
                        )}
                      </span>
                      <span className={`whitespace-nowrap leading-none ${isMenuDockActive ? 'font-semibold' : 'font-medium'}`}>
                        {tab.label}
                      </span>
                    </motion.span>
                  </button>
                );
              }

              const to = tab.to || '/dashboard';
              const active = !mobileMenuOpen && isActive({ path: to, exact: tab.id === 'overview' });
              const showPausedDot = tab.id === 'sites' && pausedWebsiteCount > 0;

              return (
                <Link
                  key={tab.id}
                  to={to}
                  onClick={() => triggerHaptic('selection')}
                  aria-current={active ? 'page' : undefined}
                  className={`relative flex flex-col items-center justify-center min-h-[46px] rounded-full px-1 py-1 text-[10.5px] tracking-[-0.01em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 ${
                    active
                      ? 'text-[#111113] dark:text-white'
                      : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#111113] dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="dashboard-dock-active-pill"
                      transition={SPRING_TAB}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-black/[0.06] dark:bg-white/[0.12]"
                    />
                  )}
                  <motion.span
                    whileTap={{ scale: 0.92 }}
                    transition={SPRING_TAB}
                    className="relative z-10 inline-flex flex-col items-center gap-0.5"
                  >
                    <span className="relative">
                      <Icon
                        className="w-[19px] h-[19px]"
                        strokeWidth={active ? 2.1 : 1.7}
                      />
                      {showPausedDot && (
                        <span
                          aria-hidden="true"
                          className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-[#FF9500] ring-2 ring-white dark:ring-[#141416]"
                        />
                      )}
                    </span>
                    <span className={`whitespace-nowrap leading-none ${active ? 'font-semibold' : 'font-medium'}`}>
                      {tab.label}
                    </span>
                  </motion.span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Logout Confirmation — Proper iOS Destructive Action Hierarchy */}
      {confirmLogout && (
        <div
          className="fixed inset-0 z-[110] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setConfirmLogout(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Confirm sign out"
        >
          <div
            className="d21-settings-card ios-modal-solid w-full max-w-xs rounded-[22px] bg-white dark:bg-[#141416] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3">
              <IosIcon icon={LogOut} color="red" size="feature" />
            </div>
            <h3 className="d21-display text-[17px] font-semibold tracking-[-0.02em] text-[#17181c] dark:text-white">
              Sign out of Linkos?
            </h3>
            <p className="text-[14px] text-[#646b78] dark:text-[#8e8e93] mt-1 leading-[1.45]">
              You will need to sign in again to manage your pages and websites.
            </p>
            <div className="flex gap-2.5 mt-5">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  setConfirmLogout(false);
                }}
                autoFocus
                className="flex-1 h-11 rounded-[13px] bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] text-[14px] font-semibold text-[#17181c] dark:text-[#f4f4f5] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 h-11 rounded-[13px] bg-[#FF3B30] hover:bg-[#e0332a] text-[14px] font-semibold text-white shadow-sm transition-colors cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share Modal */}
      {profile && (
        <ShareModal
          profile={profile}
          isOpen={isShareOpen}
          onClose={() => setIsShareOpen(false)}
        />
      )}
    </div>
  );
};
