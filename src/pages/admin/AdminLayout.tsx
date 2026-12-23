import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Store,
  FileText,
  LayoutGrid,
  CreditCard,
  ClipboardList,
  Inbox,
  BarChart3,
  QrCode,
  Megaphone,
  Settings,
  Search,
  Menu,
  Bell,
  ChevronRight,
  Crown,
  ExternalLink,
  LogOut,
  Pencil,
  ShieldCheck,
  UserPlus,
  MessageSquare,
  Ban,
  CheckCheck,
  Headset,
  X,
  MessageSquareHeart,
  GraduationCap,
  Home,
  Layers,
  Globe,
  Trash2,
} from 'lucide-react';
import { Switch } from '@astryxdesign/core/Switch';
import { LinkOsLogo, LinkosBrand } from '../../components/common/LinkOsLogo';
import { StorageService } from '../../lib/storage';
import { useAdminNotifications, markAllRead, getLastReadAt, type AdminNotification } from '../../lib/adminNotifications';
import { getCachedAdmin, verifyAdmin, type AdminRecord } from '../../lib/adminAuth';
import { canAccessSection, normalizeRole, type AdminSection } from '../../lib/adminPermissions';
import { setSupportMode, getEffectiveRole, useSupportModeActive } from '../../lib/supportMode';
import { AdminEditProfileModal } from '../../components/admin/AdminEditProfileModal';
import { IosIcon, type IosIconColor } from '../../components/common/IosIcon';
import ScrollAnimation from '../../components/ui/scroll-animation';

type AdminNavItem = {
  label: string;
  icon: React.ElementType;
  color: IosIconColor;
  to?: string;
  chevron?: boolean;
  section: AdminSection;
};

const NAV_GROUPS: { title: string; items: AdminNavItem[] }[] = [
  {
    title: 'Overview & People',
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, color: 'blue', to: '/admin', section: 'dashboard' },
      { label: 'Users', icon: Users, color: 'teal', to: '/admin/users', chevron: true, section: 'users' },
      { label: 'Businesses', icon: Store, color: 'blue', to: '/admin/businesses', chevron: true, section: 'businesses' },
      { label: 'Pages', icon: FileText, color: 'blue', to: '/admin/pages', section: 'pages' },
      { label: 'Custom Domains', icon: Globe, color: 'teal', to: '/admin/domains', section: 'pages' },
    ],
  },
  {
    title: 'Catalog & Commerce',
    items: [
      { label: 'Templates', icon: LayoutGrid, color: 'purple', to: '/admin/templates', chevron: true, section: 'templates' },
      { label: 'Pro Templates', icon: Crown, color: 'orange', to: '/admin/templates/pro', chevron: true, section: 'templates' },
      { label: 'Plans & Payments', icon: CreditCard, color: 'green', to: '/admin/plans', section: 'plans' },
      { label: 'Orders & Bookings', icon: ClipboardList, color: 'green', to: '/admin/orders', section: 'orders' },
      { label: 'QR Codes', icon: QrCode, color: 'teal', to: '/admin/qr-codes', section: 'qr-codes' },
    ],
  },
  {
    title: 'Engagement & Content',
    items: [
      { label: 'Inquiries / Leads', icon: Inbox, color: 'teal', to: '/admin/inquiries', section: 'inquiries' },
      { label: 'Support Tickets', icon: Headset, color: 'teal', to: '/admin/support', section: 'inquiries' },
      { label: 'Feedback', icon: MessageSquareHeart, color: 'purple', to: '/admin/feedback', section: 'inquiries' },
      { label: 'Reviews & Reports', icon: BarChart3, color: 'orange', to: '/admin/reviews', section: 'reviews' },
      { label: 'Announcements', icon: Megaphone, color: 'orange', to: '/admin/announcements', section: 'announcements' },
      { label: 'Send Notifications', icon: Bell, color: 'orange', to: '/admin/notifications', section: 'announcements' },
      { label: 'Guides', icon: GraduationCap, color: 'indigo', to: '/admin/guides', section: 'announcements' },
      { label: 'About Team', icon: Users, color: 'blue', to: '/admin/team', section: 'team' },
    ],
  },
  {
    title: 'System & Access',
    items: [
      { label: 'Analytics', icon: BarChart3, color: 'orange', to: '/admin/analytics', section: 'analytics' },
      { label: 'Deletion Requests', icon: Trash2, color: 'red', to: '/admin/deletions', section: 'settings' },
      { label: 'Settings', icon: Settings, color: 'gray', to: '/admin/settings', section: 'settings' },
      { label: 'Manage Admins', icon: ShieldCheck, color: 'red', to: '/admin/manage-admins', section: 'manage-admins' },
    ],
  },
];

const NAV_ITEMS: AdminNavItem[] = NAV_GROUPS.flatMap((g) => g.items);

const NOTIF_META: Record<AdminNotification['kind'], { icon: React.ElementType; color: IosIconColor }> = {
  business: { icon: UserPlus, color: 'green' },
  inquiry: { icon: MessageSquare, color: 'blue' },
  suspended: { icon: Ban, color: 'red' },
};

function timeAgo(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

const NotifRow: React.FC<{ n: AdminNotification; go: (to: string) => void }> = ({ n, go }) => {
  const { icon, color } = NOTIF_META[n.kind];
  const isUnread = new Date(n.created_at).getTime() > getLastReadAt();
  return (
    <button
      type="button"
      onClick={() => go(n.to)}
      className={`w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-[#F2F2F7] transition-colors border-b border-[#E5E5EA] last:border-0 ${
        isUnread ? 'bg-[#007AFF]/[0.05]' : ''
      }`}
    >
      <IosIcon icon={icon} color={color} size="row" />
      <span className="flex-1 min-w-0">
        <span className="flex items-center gap-1.5">
          <span className="text-[14px] font-semibold text-[#1C1C1E] truncate">{n.title}</span>
          {isUnread && <span className="w-1.5 h-1.5 rounded-full bg-[#007AFF] shrink-0" aria-label="Unread" />}
        </span>
        <span className="block text-[13px] text-[#3C3C43] truncate mt-0.5">{n.detail}</span>
        <span className="block text-[12px] text-[#6B7280] mt-0.5 tabular-nums">{timeAgo(n.created_at)}</span>
      </span>
    </button>
  );
};

export const AdminLayout: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [activeUser, setActiveUser] = useState(StorageService.getActiveUser());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [admin, setAdmin] = useState<AdminRecord | null>(getCachedAdmin());
  const [editOpen, setEditOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const supportMode = useSupportModeActive();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const { items: notifications, unread, isLoading: notifsLoading } = useAdminNotifications();

  const actualRole = normalizeRole(admin?.role);
  const effectiveRole = supportMode ? 'support' : getEffectiveRole(admin?.role);
  const inSupportMode = effectiveRole === 'support';

  const accessibleNav = NAV_ITEMS.filter((item) => canAccessSection(effectiveRole, item.section));
  const searchMatches = searchQuery.trim()
    ? accessibleNav.filter((item) =>
        item.label.toLowerCase().includes(searchQuery.trim().toLowerCase()),
      )
    : accessibleNav.slice(0, 6);

  const toggleSupportMode = (on: boolean) => {
    setSupportMode(on);
  };

  useEffect(() => {
    setDrawerOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [drawerOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const onDown = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) setSearchOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [searchOpen]);

  useEffect(() => {
    if (!notifOpen) return;
    const onDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [notifOpen]);
  const displayName =
    admin?.display_name?.trim() ||
    admin?.email
      ?.split('@')[0]
      .replace(/[._]/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase()) ||
    activeUser?.email?.split('@')[0] ||
    'Admin';
  const avatarUrl = admin?.avatar_url || null;

  useEffect(() => {
    setActiveUser(StorageService.getActiveUser());
    const user = StorageService.getActiveUser();
    if (user) verifyAdmin(user.email, user.id).then(setAdmin);
  }, []);

  const handleLogout = () => {
    setSupportMode(false);
    StorageService.logout();
    navigate('/login');
  };

  return (
    <div className="ios-admin min-h-screen bg-[#F2F2F7] text-[#1C1C1E] font-sans">
      {/* Mobile scrim */}
      {drawerOpen && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 z-40 bg-black/35 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar (Left fixed on desktop; Left slide-in drawer on mobile) */}
      <aside
        className={`ios-glass-panel fixed inset-y-0 left-0 w-[280px] lg:w-[264px] border-r flex flex-col z-50 transition-transform duration-200 lg:translate-x-0 ${
          drawerOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Admin sidebar"
      >
        <div className="px-5 pt-5 pb-4 border-b border-black/[0.06] flex items-center justify-between gap-2">
          <div>
            <LinkOsLogo size="md" tone="dark" />
            <p className="mt-1 text-[12px] font-medium text-[#6B7280]">
              Admin workspace
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close admin menu"
            className="lg:hidden w-9 h-9 rounded-full bg-white/80 border border-white/90 hover:bg-white flex items-center justify-center text-[#1C1C1E] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4" aria-label="Admin navigation">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => canAccessSection(effectiveRole, item.section));
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.title}>
                <p className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B7280]">
                  {group.title}
                </p>
                <div className="space-y-0.5">
                  {visibleItems.map(({ label, icon, color, to, chevron }) => (
                    <NavLink
                      key={label}
                      to={to || '/admin'}
                      end={to === '/admin' || to === '/admin/templates'}
                      onClick={to ? () => setDrawerOpen(false) : (e) => e.preventDefault()}
                      className={({ isActive }) =>
                        `ios-nav-item flex items-center gap-3 px-2.5 py-2 rounded-xl text-[14px] font-medium transition-colors ${
                          isActive && to
                            ? 'bg-[#007AFF] text-white'
                            : 'text-[#1C1C1E] hover:bg-[#F2F2F7]'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <IosIcon icon={icon} color={color} size="row" />
                          <span className="flex-1 truncate">{label}</span>
                          {chevron && (
                            <ChevronRight
                              className={`w-4 h-4 shrink-0 ${isActive && to ? 'text-white/80' : 'text-[#C7C7CC]'}`}
                              aria-hidden="true"
                            />
                          )}
                        </>
                      )}
                    </NavLink>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Pro card */}
        <div className="px-3 pb-3">
          <div className="rounded-2xl bg-[#F2F2F7] border border-[#E5E5EA] p-4">
            <div className="flex items-center gap-3">
              <IosIcon icon={Crown} color="orange" size="feature" />
              <div>
                <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E] leading-tight">
                  <LinkosBrand /> Pro
                </p>
                <p className="text-[12px] text-[#6B7280]">Manage, Grow, Scale</p>
              </div>
            </div>
            <Link
              to="/"
              onClick={() => setDrawerOpen(false)}
              className="mt-3 flex items-center justify-center gap-1.5 w-full h-9 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-[14px] font-semibold text-white transition-colors"
            >
              View Site
              <ExternalLink className="w-3.5 h-3.5 text-white" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="px-5 pb-4 pt-1 border-t border-[#E5E5EA]">
          <p className="text-[12px] text-[#6B7280] mt-3">Linkos Admin · v1.0.0</p>
          <p className="text-[12px] text-[#8E8E93] mt-0.5">Built for local businesses</p>
        </div>
      </aside>

      {/* Main */}
      <div className="lg:ml-[264px] min-h-screen flex flex-col">
        {/* Topbar — Mobile Menu + Logo Left, Search Center, Actions Right */}
        <header className="ios-glass-nav sticky top-0 z-30 h-16 flex items-center gap-2.5 px-3 sm:gap-4 sm:px-6">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open admin menu"
            className="lg:hidden w-10 h-10 shrink-0 rounded-xl border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] shadow-2xs flex items-center justify-center text-[#1C1C1E] transition-colors"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>
          <div className="lg:hidden shrink-0">
            <LinkOsLogo size="sm" tone="dark" />
          </div>
          <div className="hidden sm:block relative flex-1 max-w-md" ref={searchBoxRef}>
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8E8E93] pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchMatches[0]?.to) {
                  navigate(searchMatches[0].to);
                  setSearchOpen(false);
                  setSearchQuery('');
                }
              }}
              placeholder="Jump to users, businesses, pages..."
              aria-label="Search admin panel"
              className="w-full h-10 pl-10 pr-3 sm:pr-16 rounded-xl bg-[#F2F2F7] border border-[#E5E5EA] text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition-colors"
            />
            <kbd className="hidden sm:block absolute right-3 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-md bg-white border border-[#E5E5EA] text-[11px] font-medium text-[#6B7280] pointer-events-none">
              Ctrl K
            </kbd>

            {searchOpen && (
              <div
                role="listbox"
                aria-label="Quick navigation results"
                className="ios-glass-popover absolute left-0 right-0 top-12 rounded-2xl overflow-hidden z-50"
              >
                {searchMatches.length === 0 ? (
                  <p className="px-4 py-4 text-[13px] text-[#6B7280]">No matching admin section</p>
                ) : (
                  <ul className="p-1.5 max-h-72 overflow-y-auto divide-y divide-[#F2F2F7]">
                    {searchMatches.map((item) => (
                      <li key={item.label}>
                        <button
                          type="button"
                          onClick={() => {
                            if (item.to) navigate(item.to);
                            setSearchOpen(false);
                            setSearchQuery('');
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[14px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors text-left"
                        >
                          <IosIcon icon={item.icon} color={item.color} size="compact" />
                          <span className="flex-1 truncate">{item.label}</span>
                          <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              title="View Home Landing Page"
              className="inline-flex items-center gap-2 px-2.5 h-9 rounded-xl border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] text-[14px] font-medium text-[#1C1C1E] transition-colors whitespace-nowrap shrink-0"
            >
              <IosIcon icon={Home} color="blue" size="compact" />
              <span className="hidden md:inline">Home</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/studio')}
              title="Open Interactive Hairline & Astryx Studio"
              aria-label="Open Interactive Studio"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 h-9 rounded-xl border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] text-[13px] font-medium text-[#1C1C1E] transition-colors whitespace-nowrap shrink-0"
            >
              <IosIcon icon={Layers} color="purple" size="compact" />
              <span className="hidden xl:inline">Studio</span>
            </button>
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ''}`}
                aria-expanded={notifOpen}
                onClick={() => {
                  const next = !notifOpen;
                  setNotifOpen(next);
                  if (next && unread > 0) markAllRead(notifications);
                }}
                className="relative w-9 h-9 rounded-full flex items-center justify-center text-[#6B7280] hover:text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors cursor-pointer"
              >
                <Bell className="w-[18px] h-[18px]" aria-hidden="true" />
                {unread > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#FF3B30] ring-2 ring-white flex items-center justify-center text-[10px] font-bold text-white tabular-nums">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  role="dialog"
                  aria-label="Notifications panel"
                  className="ios-glass-popover absolute right-0 top-11 w-[320px] sm:w-[360px] rounded-2xl overflow-hidden z-50"
                >
                  <div className="flex items-center justify-between px-4 py-3 border-b border-[#E5E5EA]">
                    <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Notifications</p>
                    {unread > 0 && (
                      <button
                        type="button"
                        onClick={() => markAllRead(notifications)}
                        className="inline-flex items-center gap-1 text-[13px] font-medium text-[#007AFF] hover:underline transition-colors cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-[360px] overflow-y-auto">
                    {notifsLoading && notifications.length === 0 ? (
                      <p className="px-4 py-6 text-center text-[14px] text-[#6B7280]">Loading…</p>
                    ) : notifications.length === 0 ? (
                      <p className="px-4 py-6 text-center text-[14px] text-[#6B7280]">No notifications yet</p>
                    ) : (
                      notifications.map((n) => (
                        <NotifRow
                          key={n.id}
                          n={n}
                          go={(to) => {
                            setNotifOpen(false);
                            navigate(to);
                          }}
                        />
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className="relative flex items-center gap-2 sm:gap-2.5 pl-2 sm:ml-1 sm:border-l border-[#E5E5EA]">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-label="Open profile menu"
                aria-expanded={profileOpen}
                className="flex items-center gap-2.5 shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40"
              >
                {avatarUrl?.trim() ? (
                  <img
                    src={avatarUrl.trim()}
                    alt=""
                    aria-hidden="true"
                    className="w-9 h-9 rounded-full object-cover ring-2 ring-[#007AFF]/25"
                  />
                ) : (
                  <span className="w-9 h-9 rounded-full bg-[#007AFF]/12 ring-2 ring-[#007AFF]/25 flex items-center justify-center text-[13px] font-semibold text-[#007AFF]">
                    {displayName.charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="hidden md:block leading-tight text-left">
                  <p className="text-[14px] font-semibold text-[#1C1C1E]">{displayName}</p>
                  <p className="text-[12px] text-[#6B7280] capitalize">
                    {inSupportMode ? 'Support Mode' : admin?.role || 'Super Admin'}
                  </p>
                </div>
              </button>

              {profileOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    aria-hidden="true"
                    onClick={() => setProfileOpen(false)}
                  />
                  <div
                    role="menu"
                    aria-label="Profile menu"
                    className="ios-glass-popover absolute right-0 top-full z-50 mt-2 w-68 rounded-2xl overflow-hidden"
                  >
                    <div className="px-4 pt-4 pb-3">
                      <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#111827] truncate">
                        {displayName}
                      </p>
                      <p className="text-[13px] text-[#6B7280] truncate">{admin?.email || activeUser?.email}</p>
                    </div>
                    <div className="h-px bg-[#E5E5EA]" aria-hidden="true" />
                    <div className="p-1.5 space-y-0.5">
                      {actualRole !== 'support' && (
                        <div className="flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[#F2F2F7] transition-colors">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <IosIcon icon={Headset} color="teal" size="compact" />
                            <span className="text-[14px] font-medium text-[#1C1C1E] truncate">
                              Support Mode
                            </span>
                          </div>
                          <Switch
                            label="Toggle support mode"
                            isLabelHidden
                            value={supportMode}
                            onChange={(checked) => {
                              toggleSupportMode(checked);
                              setProfileOpen(false);
                            }}
                          />
                        </div>
                      )}
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileOpen(false);
                          setEditOpen(true);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[14px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
                      >
                        <IosIcon icon={Pencil} color="blue" size="compact" />
                        <span className="flex-1 text-left">Edit Profile</span>
                        <ChevronRight className="w-4 h-4 text-[#C7C7CC]" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[14px] font-medium text-[#FF3B30] hover:bg-[#FF3B30]/10 transition-colors"
                      >
                        <IosIcon icon={LogOut} color="red" size="compact" />
                        <span className="flex-1 text-left">Log Out</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 overflow-x-clip">
          {inSupportMode && (
            <div
              role="status"
              className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl bg-[#007AFF]/8 border border-[#007AFF]/25 px-4 py-3"
            >
              <IosIcon icon={Headset} color="teal" size="row" />
              <div className="flex-1 min-w-[200px]">
                <p className="text-[14px] font-semibold text-[#1C1C1E] flex items-center gap-2">
                  Support Mode
                  <span className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#007AFF]">
                    · Limited access
                  </span>
                </p>
                <p className="text-[13px] text-[#3C3C43] mt-0.5">
                  You can only view users, preview businesses, and handle inquiries.
                </p>
              </div>
              {actualRole !== 'support' && (
                <button
                  type="button"
                  onClick={() => toggleSupportMode(false)}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#E5E5EA] bg-white text-[14px] font-semibold text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                  Turn Off
                </button>
              )}
            </div>
          )}
          <ScrollAnimation
            key={location.pathname}
            direction="down"
            distance={20}
            viewport={{ once: true, amount: 0.01, margin: '0px 0px 0px 0px' }}
          >
            {children}
          </ScrollAnimation>
        </main>
      </div>

      <AdminEditProfileModal
        open={editOpen}
        admin={admin}
        onClose={() => setEditOpen(false)}
        onSaved={(updated) => setAdmin(updated)}
      />
    </div>
  );
};
