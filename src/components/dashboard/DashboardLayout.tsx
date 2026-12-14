import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { displaySlugUrl, fullSlugUrl } from '../../lib/siteConfig';
import { AnimatePresence, motion } from 'motion/react';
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
  Menu,
  X,
  CreditCard,
  Bell,
  UserCog,
  Loader2,
  Home,
  ShieldCheck,
  Megaphone,
  ChevronRight,
  Layers,
  Lock,
  LayoutGrid,
  Trash2,
} from 'lucide-react';
import useSWR from 'swr';
import { Button } from '@astryxdesign/core/Button';
import { LinkOsLogo, LinkosBrand } from '../common/LinkOsLogo';
import { IosIcon, type IosIconColor } from '../common/IosIcon';
import { StorageService } from '../../lib/storage';
import { extractMetadataUsername } from '../../lib/accountUsername';
import { supabase } from '../../lib/supabase';
import { Profile } from '../../types';
import { ShareModal } from '../profile/ShareModal';
import { SuspendedAccountPage } from '../../pages/SuspendedAccountPage';
import { useIsAdmin } from '../../lib/adminAuth';

import { loadPublishedAnnouncements, type Announcement } from '../../lib/announcements';
import { useUserNotifications } from '../../lib/userNotifications';
import { usePlanEntitlements, nextUpgradeTier, planDisplayName } from '../../lib/planLimits';
import ScrollAnimation from '../ui/scroll-animation';

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const SPRING_TAB = { type: 'spring' as const, stiffness: 460, damping: 34, mass: 0.6 };

interface NavItem {
  label: string;
  path: string;
  icon: React.ElementType;
  color: IosIconColor;
  exact?: boolean;
  query?: string;
  locked?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

export const DashboardLayout: React.FC = () => {
  const location = useLocation();
  const isEditorRoute = location.pathname.startsWith('/dashboard/editor');
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [copied, setCopied] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const { unread: notifUnread } = useUserNotifications();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const isVerifiedAdmin = useIsAdmin();

  const { data: announcements } = useSWR('dashboard-announcements', loadPublishedAnnouncements, {
    revalidateOnFocus: false,
  });
  const latestAnnouncement: Announcement | undefined = announcements?.find((a) => a.published);
  const isAdmin = isVerifiedAdmin;
  const { entitlements } = usePlanEntitlements(profile?.plan);
  const upgradeTarget = nextUpgradeTier(entitlements.planId);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  useEffect(() => {
    let isMounted = true;
    const withTimeout = <T,>(promise: Promise<T>, ms: number, fallback: T): Promise<T> =>
      Promise.race([
        promise,
        new Promise<T>((resolve) => window.setTimeout(() => resolve(fallback), ms)),
      ]);

    async function load() {
      try {
        // Supabase restores its persisted session asynchronously. On a hard
        // refresh the local mirror may not have been written yet, so wait for
        // the authoritative session before deciding that the user is signed out.
        let activeUser = StorageService.getActiveUser();
        if (!activeUser && supabase) {
          const sessionRes = await withTimeout(
            supabase.auth.getSession().catch(() => ({ data: { session: null } })),
            4500,
            { data: { session: null } },
          );
          if (sessionRes.data.session?.user) {
            const sessionUser = sessionRes.data.session.user;
            activeUser = {
              id: sessionUser.id,
              email: sessionUser.email || '',
              username: extractMetadataUsername(sessionUser.user_metadata) || undefined,
            };
            StorageService.setActiveUser(activeUser);
          }
        }
        if (!activeUser) {
          if (isMounted) navigate('/login');
          return;
        }

        // Fast-path: render locally cached profile immediately if available,
        // then hydrate with the authoritative profile from Supabase.
        const localCached = StorageService.findLocalProfile(activeUser);
        if (localCached && isMounted) {
          setProfile((prev) => prev ?? localCached);
        }

        const p = await withTimeout(
          StorageService.getCurrentUserProfile().catch(() => localCached),
          6000,
          localCached,
        );
        if (!isMounted) return;
        if (!p) {
          navigate('/login');
          return;
        }
        setProfile(p);
      } catch {
        if (!isMounted) return;
        const activeUser = StorageService.getActiveUser();
        const fallback = activeUser ? StorageService.findLocalProfile(activeUser) : null;
        if (fallback) {
          setProfile(fallback);
        } else {
          navigate('/login');
        }
      }
    }
    void load();
    return () => {
      isMounted = false;
    };
  }, [location.pathname, navigate]);

  useEffect(() => {
    if (isVerifiedAdmin) navigate('/admin', { replace: true });
  }, [isVerifiedAdmin, navigate]);

  if (profile?.is_suspended) {
    return <SuspendedAccountPage profile={profile} />;
  }

  const username = profile?.username || '';
  const fullPageUrl = fullSlugUrl(username);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(fullPageUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleLogout = () => {
    StorageService.logout();
    navigate('/');
  };

  // Logically organized into 4 clear sections shared across desktop sidebar & mobile drawer
  const navGroups: NavGroup[] = [
    {
      title: 'Workspace',
      items: [
        { label: 'Overview', path: '/dashboard', icon: LayoutDashboard, color: 'blue', exact: true },
        { label: 'My Websites', path: '/dashboard/websites', icon: Globe, color: 'teal' },
        { label: 'Templates', path: '/dashboard/templates', icon: LayoutTemplate, color: 'purple' },
        { label: 'Saved Templates', path: '/dashboard/templates?view=saved', query: 'view=saved', icon: Bookmark, color: 'indigo' },
      ],
    },
    {
      title: 'Store & Orders',
      items: [
        { label: 'Products', path: '/dashboard/products', icon: Package, color: 'blue' },
        { label: 'Orders', path: '/dashboard/orders', icon: ShoppingBag, color: 'green' },
        { label: 'Live Queue', path: '/dashboard/queue', icon: Ticket, color: 'green', locked: !entitlements.canUseBookingAndWhatsappCta },
        { label: 'Customers', path: '/dashboard/customers', icon: Users, color: 'teal' },
      ],
    },
    {
      title: 'Growth & Tools',
      items: [
        { label: 'Analytics', path: '/dashboard/analytics', icon: BarChart3, color: 'orange', locked: !entitlements.canUseAnalytics },
        { label: 'QR Code', path: '/dashboard/qr', icon: QrIcon, color: 'teal' },
        { label: 'Interactive Studio', path: '/studio', icon: Layers, color: 'indigo' },
      ],
    },
    {
      title: 'Account & Site',
      items: [
        { label: 'Edit Profile', path: '/dashboard/profile', icon: UserCog, color: 'gray' },
        { label: 'Announcements', path: '/announcements', icon: Megaphone, color: 'orange' },
        { label: 'Settings', path: '/dashboard/settings', icon: Settings, color: 'gray' },
        { label: 'Public Home', path: '/', icon: Home, color: 'blue', exact: true },
      ],
    },
  ];

  // 4 primary daily dashboard tabs + "Menu" drawer trigger (matches Public MobileTabBar)
  const bottomTabs: { label: string; path: string; icon: React.ElementType; exact?: boolean }[] = [
    { label: 'Overview', path: '/dashboard', icon: LayoutDashboard, exact: true },
    { label: 'My Sites', path: '/dashboard/websites', icon: Globe },
    { label: 'Templates', path: '/dashboard/templates', icon: LayoutTemplate },
    { label: 'Products', path: '/dashboard/products', icon: Package },
  ];

  const currentSectionLabel = (() => {
    if (location.pathname === '/dashboard') return 'Overview';
    if (location.pathname.startsWith('/dashboard/websites')) return 'My Websites';
    if (location.pathname.startsWith('/dashboard/templates')) return 'Templates';
    if (location.pathname.startsWith('/dashboard/products')) return 'Products';
    if (location.pathname.startsWith('/dashboard/orders')) return 'Orders';
    if (location.pathname.startsWith('/dashboard/queue')) return 'Live Queue';
    if (location.pathname.startsWith('/dashboard/customers')) return 'Customers';
    if (location.pathname.startsWith('/dashboard/analytics')) return 'Analytics';
    if (location.pathname.startsWith('/dashboard/qr')) return 'QR Code';
    if (location.pathname.startsWith('/dashboard/notifications')) return 'Notifications';
    if (location.pathname.startsWith('/dashboard/profile')) return 'Edit Profile';
    if (location.pathname.startsWith('/dashboard/delete-account')) return 'Delete Account';
    if (location.pathname.startsWith('/dashboard/settings')) return 'Settings';
    return 'Dashboard';
  })();

  const isActive = (item: { path: string; exact?: boolean; query?: string }) => {
    const itemPath = item.path.split('?')[0];
    if (item.exact) {
      return location.pathname === itemPath;
    }
    const base = location.pathname.startsWith(itemPath);
    if (item.query) {
      return base && location.search.includes(item.query);
    }
    if (itemPath === '/dashboard/templates' && location.search.includes('view=saved')) {
      return false;
    }
    return base;
  };

  const isPrimaryBottomTabActive = bottomTabs.some((t) => isActive(t));
  const isMoreActive = mobileMenuOpen || !isPrimaryBottomTabActive;

  const announcementCard = latestAnnouncement ? (
    <Link
      to="/announcements"
      className="block p-3.5 rounded-2xl bg-white border border-[#E5E5EA] hover:border-[#C7C7CC] transition-colors"
    >
      <div className="flex items-center gap-2 mb-1.5">
        <IosIcon icon={Megaphone} color="orange" size="compact" />
        <span className="text-[12px] font-semibold text-[#6B7280]">Announcement</span>
      </div>
      <p className="text-[14px] font-semibold tracking-[-0.01em] text-[#1C1C1E] leading-snug line-clamp-2">
        {latestAnnouncement.title}
      </p>
      <p className="text-[12px] text-[#6B7280] mt-1 line-clamp-2">{latestAnnouncement.body}</p>
      <span className="inline-block mt-1.5 text-[12px] font-semibold text-[#007AFF]">View all →</span>
    </Link>
  ) : null;

  const renderNavGroups = (onItemClick?: () => void) => (
    <div className="space-y-4">
      {isAdmin && (
        <div className="rounded-2xl bg-white border border-[#E5E5EA] p-1.5">
          <Link
            to="/admin"
            onClick={onItemClick}
            className="ios-nav-item flex items-center gap-3 px-2.5 py-2 rounded-xl text-[14px] font-semibold text-[#C96900] bg-[#FF9500]/10 hover:bg-[#FF9500]/15 transition-colors"
          >
            <IosIcon icon={ShieldCheck} color="orange" size="row" />
            <span className="flex-1 truncate">Admin Panel</span>
            <ChevronRight className="w-4 h-4 text-[#C7C7CC]" aria-hidden="true" />
          </Link>
        </div>
      )}

      {navGroups.map((group) => (
        <div key={group.title}>
          <p className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B7280]">
            {group.title}
          </p>
          <div className="rounded-2xl bg-white border border-[#E5E5EA] p-1.5 space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(item);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={onItemClick}
                  className={`ios-nav-item flex items-center gap-3 px-2.5 py-2 rounded-xl text-[14px] transition-colors ${
                    active
                      ? 'bg-[#007AFF]/10 text-[#007AFF] font-semibold'
                      : 'text-[#1C1C1E] font-medium hover:bg-[#F2F2F7]'
                  }`}
                >
                  <IosIcon icon={item.icon} color={item.color} size="row" />
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.locked ? (
                    <Lock className="w-3.5 h-3.5 shrink-0 text-[#FF9500]" aria-label="Locked on current plan" />
                  ) : (
                    <ChevronRight className={`w-4 h-4 shrink-0 ${active ? 'text-[#007AFF]' : 'text-[#C7C7CC]'}`} aria-hidden="true" />
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  const planCard = (onLinkClick?: () => void) => (
    <div className="p-4 rounded-2xl bg-white border border-[#E5E5EA] text-left">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <IosIcon icon={Sparkles} color={entitlements.planId === 'pro' ? 'orange' : 'blue'} size="row" />
          <span className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E] truncate">
            <LinkosBrand tone="dark" /> {entitlements.planName}
          </span>
        </div>
      </div>
      <p className="text-[12.5px] text-[#6B7280] mb-3 leading-[1.45] tabular-nums">
        {entitlements.websiteLimit === null ? 'Unlimited websites' : `${entitlements.websiteLimit} website${entitlements.websiteLimit === 1 ? '' : 's'}`} ·{' '}
        {entitlements.productLimit === null ? 'Unlimited products' : `Up to ${entitlements.productLimit} products`}
      </p>
      {upgradeTarget ? (
        <Link
          to="/pricing"
          onClick={onLinkClick}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[14px] font-semibold transition-colors"
        >
          <CreditCard className="w-4 h-4 text-white" />
          <span>Upgrade to {planDisplayName(upgradeTarget)}</span>
        </Link>
      ) : (
        <Link
          to="/pricing"
          onClick={onLinkClick}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 text-[#1C1C1E] text-[13px] font-semibold transition-colors"
        >
          <span>All Pro features unlocked</span>
        </Link>
      )}
    </div>
  );

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#F2F2F7] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#007AFF]" aria-label="Loading dashboard" />
      </div>
    );
  }

  return (
    <div className="ios-dashboard min-h-screen bg-[#F2F2F7] text-[#1C1C1E] flex flex-col selection:bg-[#007AFF] selection:text-white">
      {/* 1. TOP HEADER — Unified Layout: Logo Left, Quick Actions + Menu Right (matches Home Page) */}
      <header hidden={isEditorRoute} className="ios-glass-nav sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link to="/dashboard" aria-label="Linkos dashboard home" className="shrink-0">
              <LinkOsLogo size="md" tone="dark" />
            </Link>
            <span className="hidden lg:inline-flex items-center gap-1.5 text-[13px] text-[#8E8E93] truncate">
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-[#1C1C1E] truncate">{currentSectionLabel}</span>
            </span>
          </div>

          <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white/60 border border-white/85 text-[13px] text-[#6B7280] max-w-sm truncate">
            <span className="font-medium">Your Page:</span>
            <span className="font-mono font-semibold text-[#1C1C1E] truncate">
              {displaySlugUrl(username)}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] text-[13px] font-medium text-[#1C1C1E] transition-colors"
              title="Return to Public Home Page"
            >
              <Home className="w-4 h-4 text-[#007AFF]" />
              <span>Home</span>
            </Link>

            {isAdmin && (
              <Link
                to="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FF9500] hover:bg-[#e68600] text-[13px] font-semibold text-white transition-colors"
                title="Open Admin Control Center"
              >
                <ShieldCheck className="w-4 h-4 text-white" />
                <span>Admin Panel</span>
              </Link>
            )}

            <div className="hidden sm:inline-flex">
              <Button
                label={copied ? 'Copied' : 'Copy Link'}
                icon={copied ? <Check className="w-4 h-4 text-[#34C759]" /> : <Copy className="w-4 h-4" />}
                variant="secondary"
                size="sm"
                onClick={handleCopyLink}
              />
            </div>

            <button
              type="button"
              aria-label="Notifications"
              onClick={() => navigate('/dashboard/notifications')}
              className="relative w-10 h-10 rounded-xl hover:bg-white/75 flex items-center justify-center text-[#3C3C43] transition-colors"
            >
              <Bell className="w-5 h-5" />
              {notifUnread > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#FF3B30] text-[10px] font-semibold text-white flex items-center justify-center tabular-nums">
                  {notifUnread > 9 ? '9+' : notifUnread}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsShareOpen(true)}
              aria-label="Share page"
              className="w-9 h-9 rounded-full bg-[#007AFF] border-2 border-[#E5E5EA] flex items-center justify-center text-[12px] font-semibold text-white shrink-0 hover:border-[#007AFF] transition-colors overflow-hidden"
            >
              {profile?.avatar_url?.trim() ? (
                <img
                  src={profile.avatar_url.trim()}
                  alt={`${profile.business_name || 'User'} avatar`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <img
                  src="/images/default-avatar.png"
                  alt="Default avatar"
                  className="w-full h-full object-cover"
                />
              )}
            </button>

            {/* Right-aligned menu button — matches PublicNavbar position & feel */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden w-10 h-10 rounded-xl border border-white/85 bg-white/65 hover:bg-white/90 flex items-center justify-center text-[#1C1C1E] transition-colors"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </motion.button>
          </div>
        </div>
      </header>

      {/* 2. BODY LAYOUT (Sidebar + Main Area) */}
      <div className={`flex-1 w-full mx-auto py-6 flex gap-6 ${isEditorRoute ? 'px-4 sm:px-6' : 'max-w-7xl px-4 sm:px-6 lg:px-8'}`}>
        {/* Desktop Sidebar — Grouped Apple iOS navigation */}
        <aside hidden={isEditorRoute} className="hidden lg:flex flex-col w-64 shrink-0 space-y-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-black/[0.05] border border-white/80">
            <Link
              to="/"
              className="flex items-center justify-center gap-1.5 h-9 rounded-xl text-[13px] font-medium text-[#3C3C43] hover:text-[#111827] hover:bg-white/60 transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Public Site</span>
            </Link>
            <Link
              to="/dashboard"
              className="flex items-center justify-center gap-1.5 h-9 rounded-xl bg-white text-[13px] font-semibold text-[#007AFF] shadow-xs transition-colors"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </Link>
          </div>

          <nav aria-label="Dashboard navigation">
            {renderNavGroups()}
          </nav>

          {announcementCard && <div>{announcementCard}</div>}

          {planCard()}

          {/* Bottom links: Help & Logout */}
          <div className="rounded-2xl bg-white border border-[#E5E5EA] p-1.5 space-y-0.5">
            <a
              href="https://wa.me/?text=Need%20help%20with%20LinkOS"
              target="_blank"
              rel="noopener noreferrer"
              className="ios-nav-item flex items-center gap-3 px-2.5 py-2 rounded-xl text-[14px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
            >
              <IosIcon icon={HelpCircle} color="teal" size="row" />
              <span className="flex-1">Help &amp; Support</span>
              <ChevronRight className="w-4 h-4 text-[#C7C7CC]" aria-hidden="true" />
            </a>
            <Link
              to="/dashboard/delete-account"
              className={`ios-nav-item flex items-center gap-3 px-2.5 py-2 rounded-xl text-[14px] transition-colors ${
                location.pathname === '/dashboard/delete-account'
                  ? 'bg-[#FF3B30]/10 text-[#FF3B30] font-semibold'
                  : 'text-[#1C1C1E] font-medium hover:bg-[#F2F2F7]'
              }`}
            >
              <IosIcon icon={Trash2} color="red" size="row" />
              <span className="flex-1">Delete Account</span>
              <ChevronRight className="w-4 h-4 text-[#C7C7CC]" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => setConfirmLogout(true)}
              className="ios-nav-item w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-[14px] font-medium text-[#FF3B30] hover:bg-[#FF3B30]/8 transition-colors text-left"
            >
              <IosIcon icon={LogOut} color="red" size="row" />
              <span className="flex-1">Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Mobile Slide-out Drawer — Right side (unified with Home Page MenuDrawer) */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <div
              className="fixed inset-0 z-[100] lg:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Dashboard navigation menu"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                onClick={() => setMobileMenuOpen(false)}
                className="absolute inset-0 bg-[#0B1B36]/32 backdrop-blur-sm"
              />

              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', stiffness: 360, damping: 34, mass: 0.8 }}
                className="ios-glass-panel absolute right-0 top-0 h-full w-full max-w-sm border-l overflow-y-auto"
              >
                <div className="flex flex-col min-h-full px-4 pt-5 pb-8">
                  <div className="flex items-center justify-between px-1 mb-5">
                    <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} aria-label="Linkos dashboard">
                      <LinkOsLogo size="md" tone="dark" />
                    </Link>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      onClick={() => setMobileMenuOpen(false)}
                      aria-label="Close menu"
                      className="w-9 h-9 rounded-full bg-white/80 border border-white/90 hover:bg-white flex items-center justify-center text-[#1C1C1E] transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </motion.button>
                  </div>

                  {/* Workspace Context Switcher (Unified with Public MenuDrawer) */}
                  <div className="mb-4 grid grid-cols-2 gap-1 p-1 rounded-2xl bg-black/[0.05] border border-white/80">
                    <Link
                      to="/"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-center gap-1.5 h-9 rounded-xl text-[13px] font-medium text-[#3C3C43] hover:text-[#111827] hover:bg-white/60 transition-colors"
                    >
                      <Home className="w-3.5 h-3.5" />
                      <span>Public Site</span>
                    </Link>
                    <Link
                      to="/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-center gap-1.5 h-9 rounded-xl bg-white text-[13px] font-semibold text-[#007AFF] shadow-xs transition-colors"
                    >
                      <LayoutDashboard className="w-3.5 h-3.5" />
                      <span>Dashboard</span>
                    </Link>
                  </div>

                  {/* Quick Copy Link Bar on Mobile */}
                  {username && (
                    <div className="mb-4 flex items-center justify-between gap-2 rounded-2xl bg-white/80 border border-white/90 px-3.5 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-[#6B7280]">Your live page</p>
                        <p className="font-mono text-[13px] font-semibold text-[#1C1C1E] truncate">
                          {displaySlugUrl(username)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyLink}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#007AFF]/10 px-3 py-1.5 text-[12px] font-semibold text-[#007AFF] shrink-0"
                      >
                        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copied ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  )}

                  <nav aria-label="Dashboard navigation">
                    {renderNavGroups(() => setMobileMenuOpen(false))}
                  </nav>

                  {announcementCard && <div className="mt-4">{announcementCard}</div>}

                  <div className="mt-4">{planCard(() => setMobileMenuOpen(false))}</div>

                  <div className="mt-4 rounded-2xl bg-white border border-[#E5E5EA] p-1.5 space-y-0.5">
                    <a
                      href="https://wa.me/?text=Need%20help%20with%20LinkOS"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ios-nav-item flex items-center gap-3 px-2.5 py-2 rounded-xl text-[14px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
                    >
                      <IosIcon icon={HelpCircle} color="teal" size="row" />
                      <span className="flex-1">Help &amp; Support</span>
                      <ChevronRight className="w-4 h-4 text-[#C7C7CC]" aria-hidden="true" />
                    </a>
                    <Link
                      to="/dashboard/delete-account"
                      onClick={() => setMobileMenuOpen(false)}
                      className={`ios-nav-item flex items-center gap-3 px-2.5 py-2 rounded-xl text-[14px] transition-colors ${
                        location.pathname === '/dashboard/delete-account'
                          ? 'bg-[#FF3B30]/10 text-[#FF3B30] font-semibold'
                          : 'text-[#1C1C1E] font-medium hover:bg-[#F2F2F7]'
                      }`}
                    >
                      <IosIcon icon={Trash2} color="red" size="row" />
                      <span className="flex-1">Delete Account</span>
                      <ChevronRight className="w-4 h-4 text-[#C7C7CC]" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setConfirmLogout(true);
                      }}
                      className="ios-nav-item w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-[14px] font-medium text-[#FF3B30] hover:bg-[#FF3B30]/8 transition-colors text-left"
                    >
                      <IosIcon icon={LogOut} color="red" size="row" />
                      <span className="flex-1">Sign Out</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 pb-20 lg:pb-0 overflow-x-clip">
          {isEditorRoute ? (
            <Outlet context={{ profile, setProfile }} />
          ) : (
            <ScrollAnimation
              key={location.pathname}
              direction="down"
              distance={22}
              viewport={{ once: true, amount: 0.01, margin: '0px 0px 0px 0px' }}
            >
              <Outlet context={{ profile, setProfile }} />
            </ScrollAnimation>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar — Apple iOS Floating Glass Dock */}
      <nav
        hidden={isEditorRoute}
        aria-label="Dashboard primary"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 pointer-events-none px-3.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <div className="ios-glass-dock pointer-events-auto mx-auto max-w-[420px] rounded-[28px] p-1.5">
          <div className="grid grid-cols-5 items-center gap-0.5">
            {bottomTabs.map((item) => {
              const active = !mobileMenuOpen && isActive(item);
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={active ? 'page' : undefined}
                  className={`relative flex flex-col items-center justify-center min-h-[54px] rounded-[22px] px-1 py-1.5 text-[10px] tracking-[-0.01em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 ${
                    active ? 'text-[#007AFF]' : 'text-[#6E6E73] hover:text-[#1C1C1E]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="dashboard-dock-active-pill"
                      transition={SPRING_TAB}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[22px] bg-[#007AFF]/[0.12] border border-[#007AFF]/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]"
                    />
                  )}
                  <motion.span
                    animate={{ y: active ? -1 : 0, scale: active ? 1.04 : 1 }}
                    whileTap={{ scale: 0.88 }}
                    transition={SPRING_TAB}
                    className="relative z-10 inline-flex flex-col items-center gap-0.5"
                  >
                    <Icon
                      className="w-[21px] h-[21px]"
                      strokeWidth={active ? 2.2 : 1.8}
                      fill={active ? 'currentColor' : 'none'}
                      fillOpacity={active ? 0.16 : 0}
                    />
                    <span className={`whitespace-nowrap leading-none ${active ? 'font-semibold' : 'font-medium'}`}>
                      {item.label}
                    </span>
                  </motion.span>
                </Link>
              );
            })}

            {/* 5th Tab: Menu (opens the full organized Dashboard Menu Drawer) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              className={`relative flex flex-col items-center justify-center min-h-[54px] rounded-[22px] px-1 py-1.5 text-[10px] tracking-[-0.01em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 ${
                isMoreActive ? 'text-[#007AFF]' : 'text-[#6E6E73] hover:text-[#1C1C1E]'
              }`}
            >
              {isMoreActive && (
                <motion.span
                  layoutId="dashboard-dock-active-pill"
                  transition={SPRING_TAB}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-[22px] bg-[#007AFF]/[0.12] border border-[#007AFF]/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]"
                />
              )}
              <motion.span
                animate={{ y: isMoreActive ? -1 : 0, scale: isMoreActive ? 1.04 : 1 }}
                whileTap={{ scale: 0.88 }}
                transition={SPRING_TAB}
                className="relative z-10 inline-flex flex-col items-center gap-0.5"
              >
                <LayoutGrid
                  className="w-[21px] h-[21px]"
                  strokeWidth={isMoreActive ? 2.2 : 1.8}
                  fill={isMoreActive ? 'currentColor' : 'none'}
                  fillOpacity={isMoreActive ? 0.16 : 0}
                />
                <span className={`whitespace-nowrap leading-none ${isMoreActive ? 'font-semibold' : 'font-medium'}`}>
                  Menu
                </span>
              </motion.span>
            </button>
          </div>
        </div>
      </nav>

      {/* Logout Confirmation — Apple iOS alert sheet */}
      {confirmLogout && (
        <div
          className="fixed inset-0 z-[110] bg-[#0B1B36]/35 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setConfirmLogout(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Confirm sign out"
        >
          <div
            className="ios-glass-popover w-full max-w-xs rounded-2xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3">
              <IosIcon icon={LogOut} color="gray" size="feature" />
            </div>
            <h3 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
              Sign out of Linkos?
            </h3>
            <p className="text-[14px] text-[#6B7280] mt-1 leading-[1.45]">
              You will need to sign in again to manage your pages and websites.
            </p>
            <div className="flex gap-2.5 mt-5">
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 h-11 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[14px] font-medium text-[#3C3C43] transition-colors"
              >
                Sign Out
              </button>
              <button
                type="button"
                onClick={() => setConfirmLogout(false)}
                autoFocus
                className="flex-1 h-11 rounded-xl bg-[#FF3B30] hover:bg-[#e0332a] text-[14px] font-semibold text-white shadow-sm transition-colors"
              >
                Cancel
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
