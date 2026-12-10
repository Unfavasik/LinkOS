import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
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
  Search,
  Bell,
  UserCog,
  Loader2,
  Home,
  ShieldCheck,
  Megaphone,
  ChevronRight,
  Layers,
  Lock,
} from 'lucide-react';
import useSWR from 'swr';
import { Button } from '@astryxdesign/core/Button';
import { LinkOsLogo, LinkosBrand } from '../common/LinkOsLogo';
import { IosIcon, type IosIconColor } from '../common/IosIcon';
import { StorageService } from '../../lib/storage';
import { supabase } from '../../lib/supabase';
import { Profile } from '../../types';
import { ShareModal } from '../profile/ShareModal';
import { SuspendedAccountPage } from '../../pages/SuspendedAccountPage';
import { useIsAdmin } from '../../lib/adminAuth';

import { loadPublishedAnnouncements, type Announcement } from '../../lib/announcements';
import { useUserNotifications } from '../../lib/userNotifications';
import { usePlanEntitlements, nextUpgradeTier, planDisplayName } from '../../lib/planLimits';
import ScrollAnimation from '../ui/scroll-animation';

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
    let isMounted = true;
    async function load() {
      // Supabase restores its persisted session asynchronously. On a hard
      // refresh the local mirror may not have been written yet, so wait for
      // the authoritative session before deciding that the user is signed out.
      let activeUser = StorageService.getActiveUser();
      if (!activeUser && supabase) {
        const { data } = await supabase.auth.getSession();
        if (data.session?.user) {
          activeUser = {
            id: data.session.user.id,
            email: data.session.user.email || '',
          };
          StorageService.setActiveUser(activeUser);
        }
      }
      if (!activeUser) {
        if (isMounted) navigate('/login');
        return;
      }
      const p = await StorageService.getCurrentUserProfile();
      if (!isMounted) return;
      if (!p) {
        navigate('/login');
        return;
      }
      setProfile(p);
    }
    load();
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
  const fullPageUrl = `${window.location.origin}/${username}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(fullPageUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleLogout = () => {
    StorageService.logout();
    navigate('/');
  };

  const navItems: { label: string; path: string; icon: React.ElementType; color: IosIconColor; exact?: boolean; query?: string; locked?: boolean }[] = [
    { label: 'Overview', path: '/dashboard', icon: LayoutDashboard, color: 'blue', exact: true },
    { label: 'My Websites', path: '/dashboard/websites', icon: Globe, color: 'teal' },
    { label: 'Templates', path: '/dashboard/templates', icon: LayoutTemplate, color: 'purple' },
    { label: 'Saved Templates', path: '/dashboard/templates?view=saved', query: 'view=saved', icon: Bookmark, color: 'indigo' },
    { label: 'Products', path: '/dashboard/products', icon: Package, color: 'blue' },
    { label: 'Orders', path: '/dashboard/orders', icon: ShoppingBag, color: 'green' },
    { label: 'Live Queue', path: '/dashboard/queue', icon: Ticket, color: 'green', locked: !entitlements.canUseBookingAndWhatsappCta },
    { label: 'Customers', path: '/dashboard/customers', icon: Users, color: 'teal' },
    { label: 'Analytics', path: '/dashboard/analytics', icon: BarChart3, color: 'orange', locked: !entitlements.canUseAnalytics },
    { label: 'QR Code', path: '/dashboard/qr', icon: QrIcon, color: 'teal' },
    { label: 'Edit Profile', path: '/dashboard/profile', icon: UserCog, color: 'gray' },
    { label: 'Needle Assistant', path: '/dashboard/assistant', icon: Sparkles, color: 'purple' },
    { label: 'Interactive Studio', path: '/studio', icon: Layers, color: 'indigo' },
    { label: 'Announcements', path: '/announcements', icon: Megaphone, color: 'orange' },
    { label: 'Settings', path: '/dashboard/settings', icon: Settings, color: 'gray' },
  ];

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

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#F2F2F7] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#007AFF]" aria-label="Loading dashboard" />
      </div>
    );
  }

  return (
    <div className="ios-dashboard min-h-screen bg-[#F2F2F7] text-[#1C1C1E] flex flex-col selection:bg-[#007AFF] selection:text-white">
      {/* 1. TOP HEADER — Apple iOS Classic Frosted Glass */}
      <header hidden={isEditorRoute} className="ios-glass-nav sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl border border-white/85 bg-white/65 text-[#1C1C1E] hover:bg-white/90"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <Link to="/dashboard">
              <LinkOsLogo size="md" tone="dark" />
            </Link>
          </div>

          <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white/60 border border-white/85 text-[13px] text-[#6B7280] max-w-sm truncate">
            <span className="font-medium">Your Page:</span>
            <span className="font-mono font-semibold text-[#1C1C1E] truncate">
              linkos.in/{username}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] text-[13px] font-medium text-[#1C1C1E] transition-colors"
              title="Return to Home Page"
            >
              <Home className="w-4 h-4 text-[#007AFF]" />
              <span className="hidden sm:inline">Home</span>
            </Link>

            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FF9500] hover:bg-[#e68600] text-[13px] font-semibold text-white transition-colors"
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

            <Link
              to="/dashboard/templates"
              aria-label="Search templates"
              className="p-2.5 rounded-full hover:bg-[#F2F2F7] text-[#3C3C43] transition-colors"
            >
              <Search className="w-5 h-5" />
            </Link>

            <button
              type="button"
              aria-label="Notifications"
              onClick={() => navigate('/dashboard/notifications')}
              className="relative p-2.5 rounded-full hover:bg-[#F2F2F7] text-[#3C3C43] transition-colors"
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
          </div>
        </div>
      </header>

      {/* 2. BODY LAYOUT (Sidebar + Main Area) */}
      <div className={`flex-1 w-full mx-auto py-6 flex gap-6 ${isEditorRoute ? 'px-4 sm:px-6' : 'max-w-7xl px-4 sm:px-6 lg:px-8'}`}>
        {/* Desktop Sidebar — Apple iOS grouped white surface */}
        <aside hidden={isEditorRoute} className="hidden lg:flex flex-col w-64 shrink-0 space-y-4">
          <div className="rounded-2xl bg-white border border-[#E5E5EA] p-2 space-y-0.5">
            <Link
              to="/"
              className="ios-nav-item flex items-center gap-3 px-2.5 py-2 rounded-xl text-[14px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors mb-1"
            >
              <IosIcon icon={Home} color="blue" size="row" />
              <span className="flex-1 truncate">Home Page</span>
              <ChevronRight className="w-4 h-4 text-[#C7C7CC]" aria-hidden="true" />
            </Link>

            {isAdmin && (
              <Link
                to="/admin"
                className="ios-nav-item flex items-center gap-3 px-2.5 py-2 rounded-xl text-[14px] font-semibold text-[#C96900] bg-[#FF9500]/10 hover:bg-[#FF9500]/15 transition-colors mb-1"
              >
                <IosIcon icon={ShieldCheck} color="orange" size="row" />
                <span className="flex-1 truncate">Admin Panel</span>
                <ChevronRight className="w-4 h-4 text-[#C7C7CC]" aria-hidden="true" />
              </Link>
            )}

            <div className="my-1.5 border-t border-[#E5E5EA]" />

            <nav className="space-y-0.5" aria-label="Dashboard navigation">
              {navItems.map((item) => {
                const active = isActive(item);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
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
            </nav>
          </div>

          {announcementCard && <div>{announcementCard}</div>}

          {/* Active Plan / Upgrade Teaser Card */}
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
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[14px] font-semibold transition-colors"
              >
                <CreditCard className="w-4 h-4 text-white" />
                <span>Upgrade to {planDisplayName(upgradeTarget)}</span>
              </Link>
            ) : (
              <Link
                to="/pricing"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 text-[#1C1C1E] text-[13px] font-semibold transition-colors"
              >
                <span>All Pro features unlocked</span>
              </Link>
            )}
          </div>

          {/* Bottom links: Help & Logout */}
          <div className="rounded-2xl bg-white border border-[#E5E5EA] p-2 space-y-0.5">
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

        {/* Mobile Slide-out Drawer */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden bg-[#0B1B36]/32 backdrop-blur-sm flex"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div
              className="ios-glass-panel w-72 h-full p-4 flex flex-col justify-between border-r overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div>
                <div className="flex items-center justify-between pb-4 mb-3">
                  <LinkOsLogo size="sm" tone="dark" />
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-8 h-8 rounded-full bg-white border border-[#E5E5EA] flex items-center justify-center text-[#1C1C1E]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="rounded-2xl bg-white border border-[#E5E5EA] p-1.5 space-y-0.5">
                  <Link
                    to="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className="ios-nav-item flex items-center gap-3 px-2.5 py-2 rounded-xl text-[14px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
                  >
                    <IosIcon icon={Home} color="blue" size="row" />
                    <span className="flex-1">Home Page</span>
                    <ChevronRight className="w-4 h-4 text-[#C7C7CC]" />
                  </Link>

                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="ios-nav-item flex items-center gap-3 px-2.5 py-2 rounded-xl text-[14px] font-semibold text-[#C96900] bg-[#FF9500]/10 transition-colors"
                    >
                      <IosIcon icon={ShieldCheck} color="orange" size="row" />
                      <span className="flex-1">Admin Panel</span>
                    </Link>
                  )}

                  <div className="my-1 border-t border-[#E5E5EA]" />

                  {navItems.map((item) => {
                    const active = isActive(item);
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={() => setMobileMenuOpen(false)}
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
                          <ChevronRight className={`w-4 h-4 shrink-0 ${active ? 'text-[#007AFF]' : 'text-[#C7C7CC]'}`} />
                        )}
                      </Link>
                    );
                  })}
                </div>

                {announcementCard && <div className="mt-4">{announcementCard}</div>}
              </div>

              <div className="pt-4 mt-4">
                <button
                  type="button"
                  onClick={() => setConfirmLogout(true)}
                  className="ios-nav-item w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl bg-white border border-[#E5E5EA] text-[14px] font-medium text-[#FF3B30] hover:bg-[#FF3B30]/5"
                >
                  <IosIcon icon={LogOut} color="red" size="row" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 pb-16 lg:pb-0 overflow-x-clip">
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

      {/* Mobile Bottom Navigation Bar — Apple iOS Classic Frosted Glass */}
      <nav hidden={isEditorRoute} className="ios-glass-tabbar lg:hidden fixed bottom-0 left-0 right-0 z-40 px-2 py-1.5 flex items-center justify-around">
        {navItems.slice(0, 5).map((item) => {
          const active = isActive(item);
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center py-1 px-2.5 rounded-lg text-[11px] font-medium transition-colors ${
                active ? 'text-[#007AFF] font-semibold' : 'text-[#8E8E93] hover:text-[#1C1C1E]'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" strokeWidth={active ? 2.2 : 1.8} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Logout Confirmation — Apple iOS alert sheet */}
      {confirmLogout && (
        <div
          className="fixed inset-0 z-[60] bg-[#0B1B36]/35 backdrop-blur-sm flex items-center justify-center p-4"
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
              <IosIcon icon={LogOut} color="red" size="feature" />
            </div>
            <h3 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
              Sign out of Linkos?
            </h3>
            <p className="text-[14px] text-[#6B7280] mt-1 leading-[1.45]">
              You will need to sign in again to manage your pages and websites.
            </p>
            <div className="flex gap-2 mt-4">
              <Button
                label="Cancel"
                variant="secondary"
                width="100%"
                onClick={() => setConfirmLogout(false)}
              />
              <Button
                label="Sign Out"
                variant="destructive"
                width="100%"
                onClick={handleLogout}
              />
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
