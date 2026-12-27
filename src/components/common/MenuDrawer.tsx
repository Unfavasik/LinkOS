import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  Home,
  LayoutGrid,
  Tag,
  Sparkles,
  BookOpen,
  ChevronRight,
  PlusCircle,
  Globe,
  Package,
  ShoppingBag,
  Users,
  BarChart3,
  QrCode as QrIcon,
  Ticket,
  LayoutTemplate,
  Bookmark,
  Bell,
  UserCog,
  Layers,
  LayoutDashboard,
  Info,
  HelpCircle,
  LogIn,
  ShieldCheck,
  Crown,
  ArrowRight,
  Headset,
  MessageSquareHeart,
  LifeBuoy,
  Scale,
  LogOut,
  Settings,
  CreditCard,
  Copy,
  Check,
  Share2,
  Lock,
  Megaphone,
  Store,
  FileText,
  ClipboardList,
  Inbox,
  GraduationCap,
  Trash2,
} from 'lucide-react';
import { LinkOsLogo } from './LinkOsLogo';
import { IosIcon, type IosIconColor } from './IosIcon';
import { StorageService, useActiveUser } from '../../lib/storage';
import { getCachedAdmin, useIsAdmin } from '../../lib/adminAuth';
import { getEffectiveRole, useSupportModeActive } from '../../lib/supportMode';
import { useNavProfile } from '../../hooks/useNavProfile';
import { displaySlugUrl, fullSlugUrl } from '../../lib/siteConfig';
import {
  PUBLIC_PRIMARY_LINKS,
  buildNavPlanBadge,
  getAdminNavGroups,
  getDashboardNavGroups,
  getPublicResourceLinks,
  isNavPathActive,
  resolveNavRole,
  resolveNavSurface,
} from '../../lib/navigationFlow';
import { planDrawer } from '../../lib/planDrawerStore';
import {
  planDisplayName,
  usePlanEntitlements,
  type PlanFeatureKey,
  type PlanTier,
} from '../../lib/planLimits';

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export interface MenuDrawerProps {
  open: boolean;
  onClose: () => void;
  initialTab?: 'public' | 'workspace';
  pausedWebsiteCount?: number;
  onShare?: () => void;
  onRequestLogout?: () => void;
}

interface MenuItem {
  label: string;
  icon: React.ElementType;
  color: IosIconColor;
  to: string;
  exact?: boolean;
  query?: string;
  badgeText?: string;
  locked?: boolean;
  lockedFeatureKey?: PlanFeatureKey;
}

const BADGE_STYLES = {
  red: 'bg-[#FF3B30]/12 text-[#C8231B] border-[#FF3B30]/20',
  amber: 'bg-[#FF9500]/14 text-[#B45309] border-[#FF9500]/25',
  green: 'bg-[#34C759]/14 text-[#15803D] border-[#34C759]/25',
  blue: 'bg-[#007AFF]/12 text-[#007AFF] border-[#007AFF]/20',
  neutral: 'bg-black/[0.05] text-[#6B7280] border-black/[0.08]',
} as const;

const PRIMARY_META: Record<string, { icon: React.ElementType; color: IosIconColor }> = {
  home: { icon: Home, color: 'blue' },
  templates: { icon: LayoutGrid, color: 'purple' },
  features: { icon: Sparkles, color: 'indigo' },
  pricing: { icon: Tag, color: 'green' },
};

const RESOURCE_META: Record<string, { icon: React.ElementType; color: IosIconColor }> = {
  resources: { icon: BookOpen, color: 'teal' },
  studio: { icon: Layers, color: 'purple' },
  help: { icon: HelpCircle, color: 'teal' },
  announcements: { icon: Megaphone, color: 'orange' },
  about: { icon: Info, color: 'gray' },
  contact: { icon: Headset, color: 'green' },
  tickets: { icon: LifeBuoy, color: 'indigo' },
  feedback: { icon: MessageSquareHeart, color: 'orange' },
  legal: { icon: Scale, color: 'gray' },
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
  notifications: { icon: Bell, color: 'orange' },
  settings: { icon: Settings, color: 'gray' },
};

const ADMIN_ITEM_META: Record<string, { icon: React.ElementType; color: IosIconColor }> = {
  dashboard: { icon: LayoutDashboard, color: 'blue' },
  users: { icon: Users, color: 'teal' },
  businesses: { icon: Store, color: 'blue' },
  pages: { icon: FileText, color: 'blue' },
  domains: { icon: Globe, color: 'teal' },
  templates: { icon: LayoutGrid, color: 'purple' },
  'templates-pro': { icon: Crown, color: 'orange' },
  plans: { icon: CreditCard, color: 'green' },
  orders: { icon: ClipboardList, color: 'green' },
  'qr-codes': { icon: QrIcon, color: 'teal' },
  inquiries: { icon: Inbox, color: 'teal' },
  support: { icon: Headset, color: 'teal' },
  feedback: { icon: MessageSquareHeart, color: 'purple' },
  reviews: { icon: BarChart3, color: 'orange' },
  announcements: { icon: Megaphone, color: 'orange' },
  notifications: { icon: Bell, color: 'orange' },
  guides: { icon: GraduationCap, color: 'indigo' },
  team: { icon: Users, color: 'blue' },
  analytics: { icon: BarChart3, color: 'orange' },
  deletions: { icon: Trash2, color: 'red' },
  settings: { icon: Settings, color: 'gray' },
  'manage-admins': { icon: ShieldCheck, color: 'red' },
};

const ItemRow: React.FC<{
  item: MenuItem;
  currentPlanId: PlanTier;
  onClose: () => void;
}> = ({ item, currentPlanId, onClose }) => {
  const location = useLocation();
  const active = !item.locked && isNavPathActive(location.pathname, location.search, item);

  if (item.locked && item.lockedFeatureKey) {
    const featureKey = item.lockedFeatureKey;
    return (
      <button
        type="button"
        onClick={() => {
          onClose();
          planDrawer.openForFeature(featureKey, {
            currentPlan: currentPlanId,
            source: 'menu-drawer',
          });
        }}
        className="group flex items-center gap-3 w-full px-3.5 py-2.5 transition-colors hover:bg-white/75 text-left cursor-pointer active:scale-[0.99]"
      >
        <IosIcon icon={item.icon} color={item.color} size="row" />
        <span className="text-[15px] tracking-normal flex-1 truncate text-[#1C1C1E] font-medium">
          {item.label}
        </span>
        <Lock className="w-3.5 h-3.5 shrink-0 text-[#FF9500]" aria-label="Upgrade plan required" />
      </button>
    );
  }

  return (
    <Link
      to={item.to}
      onClick={onClose}
      aria-current={active ? 'page' : undefined}
      className={`group flex items-center gap-3 w-full px-3.5 py-2.5 transition-colors active:scale-[0.99] ${
        active ? 'bg-[#007AFF]/10' : 'hover:bg-white/75'
      }`}
    >
      <IosIcon icon={item.icon} color={item.color} size="row" />
      <span
        className={`text-[15px] tracking-normal flex-1 truncate ${
          active ? 'text-[#007AFF] font-semibold' : 'text-[#1C1C1E] font-medium'
        }`}
      >
        {item.label}
      </span>
      {item.badgeText ? (
        <span className="rounded-full bg-[#FF9500]/15 border border-[#FF9500]/25 px-2 py-0.5 text-[10.5px] font-semibold text-[#B45309] tabular-nums shrink-0">
          {item.badgeText}
        </span>
      ) : (
        <ChevronRight
          className={`w-4 h-4 transition-[color,transform] shrink-0 ${
            active
              ? 'text-[#007AFF]'
              : 'text-[#C7C7CC] group-hover:text-[#007AFF] group-hover:translate-x-0.5'
          }`}
          aria-hidden="true"
        />
      )}
    </Link>
  );
};

const SectionGroup: React.FC<{
  label: string;
  items: MenuItem[];
  currentPlanId: PlanTier;
  onClose: () => void;
  delay: number;
}> = ({ label, items, currentPlanId, onClose, delay }) => (
  <motion.div
    initial={{ opacity: 0, x: 14 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration: 0.22, delay, ease: SMOOTH_EASE }}
  >
    <p className="px-2 mb-1.5 text-[11px] font-medium text-[#6B7280]">
      {label}
    </p>
    <div className="rounded-2xl bg-white/80 border border-white/90 overflow-hidden divide-y divide-black/[0.06]">
      {items.map((item) => (
        <ItemRow
          key={item.to + item.label}
          item={item}
          currentPlanId={currentPlanId}
          onClose={onClose}
        />
      ))}
    </div>
  </motion.div>
);

export const MenuDrawer: React.FC<MenuDrawerProps> = ({
  open,
  onClose,
  initialTab,
  pausedWebsiteCount = 0,
  onShare,
  onRequestLogout,
}) => {
  const location = useLocation();
  const admin = useIsAdmin();
  const supportMode = useSupportModeActive();
  const activeUser = useActiveUser();
  const navigate = useNavigate();
  const role = resolveNavRole(Boolean(activeUser), admin);
  const surface = resolveNavSurface(location.pathname);
  const profile = useNavProfile(activeUser);
  const { entitlements } = usePlanEntitlements(profile);
  const { lifecycle, badge } = buildNavPlanBadge(profile, pausedWebsiteCount);
  const effectiveAdminRole = supportMode ? 'support' : getEffectiveRole(getCachedAdmin()?.role);

  const defaultTab: 'public' | 'workspace' =
    initialTab ?? (surface === 'public' ? 'public' : 'workspace');

  const [activeTab, setActiveTab] = useState<'public' | 'workspace'>(defaultTab);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) {
      setConfirmLogout(false);
      return;
    }
    setActiveTab(initialTab ?? (surface === 'public' ? 'public' : 'workspace'));
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, initialTab, surface]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const resourceGroups = getPublicResourceLinks(role);
  const username = profile?.username?.trim() || activeUser?.username?.trim() || '';
  const email = profile?.email?.trim() || activeUser?.email?.trim() || '';
  const displayName =
    profile?.business_name?.trim() ||
    username ||
    (role === 'admin' ? 'Administrator' : 'My Account');
  const avatarSrc = profile?.avatar_url?.trim() || '/images/default-avatar.png';

  const handleCopyLink = () => {
    if (!username) return;
    navigator.clipboard.writeText(fullSlugUrl(username));
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
  };

  const exploreItems: MenuItem[] = [
    ...PUBLIC_PRIMARY_LINKS.map((l) => ({
      label: l.label,
      icon: PRIMARY_META[l.id]?.icon || Home,
      color: PRIMARY_META[l.id]?.color || 'blue',
      to: l.to,
      exact: l.exact,
    })),
    ...resourceGroups.learn.map((r) => ({
      label: r.label,
      icon: RESOURCE_META[r.id]?.icon || BookOpen,
      color: RESOURCE_META[r.id]?.color || 'teal',
      to: r.to,
      exact: r.exact,
    })),
  ];

  const supportItems: MenuItem[] = resourceGroups.support.map((r) => ({
    label: r.label,
    icon: RESOURCE_META[r.id]?.icon || HelpCircle,
    color: RESOURCE_META[r.id]?.color || 'teal',
    to: r.to,
    exact: r.exact,
  }));

  const adminNavGroups = getAdminNavGroups(effectiveAdminRole).map((group) => ({
    title: group.title,
    items: group.items.map<MenuItem>((item) => ({
      label: item.label,
      icon: ADMIN_ITEM_META[item.id]?.icon || ShieldCheck,
      color: ADMIN_ITEM_META[item.id]?.color || 'blue',
      to: item.to,
      exact: item.exact,
    })),
  }));

  const memberNavGroups = getDashboardNavGroups().map((group) => ({
    title: group.title,
    items: group.items.map<MenuItem>((item) => {
      const meta = DASHBOARD_ITEM_META[item.id] || { icon: LayoutDashboard, color: 'blue' as IosIconColor };
      const locked =
        item.featureKey === 'booking_whatsapp'
          ? !entitlements.canUseBookingAndWhatsappCta
          : item.featureKey === 'basic_analytics'
            ? !entitlements.canUseAnalytics
            : false;
      return {
        label: item.label,
        icon: meta.icon,
        color: meta.color,
        to: item.to,
        exact: item.exact,
        query: item.query,
        badgeText:
          item.id === 'websites' && pausedWebsiteCount > 0
            ? `${pausedWebsiteCount} paused`
            : undefined,
        locked,
        lockedFeatureKey: item.featureKey,
      };
    }),
  }));

  const handlePlanCardClick = () => {
    onClose();
    if (role === 'member') {
      if (badge.recommendedTier) {
        planDrawer.open({
          title:
            lifecycle.status === 'expired'
              ? `Renew ${planDisplayName(badge.recommendedTier)} & Restore Sites`
              : `Upgrade to ${planDisplayName(badge.recommendedTier)}`,
          description:
            lifecycle.status === 'expired'
              ? 'Renew your plan to restore all paused websites and Pro features immediately.'
              : 'Unlock more websites, unlimited products, premium templates, and priority support.',
          currentPlan: lifecycle.effectivePlan,
          requiredPlan: badge.recommendedTier,
          source: 'public-menu-drawer',
        });
        return;
      }
      navigate('/dashboard/settings');
      return;
    }
    navigate('/pricing');
  };

  const handleSignOutClick = () => {
    if (onRequestLogout) {
      onClose();
      onRequestLogout();
      return;
    }
    setConfirmLogout(true);
  };

  const handleSignOutConfirm = () => {
    setConfirmLogout(false);
    onClose();
    StorageService.logout();
    navigate('/');
  };

  const showPublicTab = role === 'guest' || activeTab === 'public';

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[100]"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: SMOOTH_EASE }}
            onClick={onClose}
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
              {/* Header */}
              <div className="flex items-center justify-between px-1 mb-4">
                <Link
                  to={role === 'member' && surface === 'dashboard' ? '/dashboard' : '/'}
                  onClick={onClose}
                  aria-label="Linkos home"
                >
                  <LinkOsLogo size="md" tone="dark" />
                </Link>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={onClose}
                  aria-label="Close menu"
                  className="w-9 h-9 rounded-full bg-white/80 border border-white/90 hover:bg-white flex items-center justify-center text-[#1C1C1E] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </motion.button>
              </div>

              {/* Guest: Primary Auth Card at Top */}
              {role === 'guest' && (
                <div className="mb-4 rounded-2xl bg-white/85 border border-white/95 p-3.5 space-y-2.5">
                  <div>
                    <p className="text-[14.5px] font-semibold text-[#1C1C1E] leading-tight">
                      Welcome to Linkos
                    </p>
                    <p className="text-[12.5px] text-[#6B7280] mt-0.5 leading-snug">
                      Build your business page, showcase products, and accept orders in minutes.
                    </p>
                  </div>
                  <div className="space-y-2 pt-0.5">
                    <Link
                      to="/signup"
                      onClick={onClose}
                      className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[14.5px] font-semibold tracking-normal transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                    >
                      Create Your Free Page
                      <ArrowRight className="w-4 h-4 text-white" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/login"
                      onClick={onClose}
                      className="flex items-center justify-center gap-2 w-full py-2 rounded-xl bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1C1C1E] text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                    >
                      <LogIn className="w-4 h-4 text-[#007AFF]" aria-hidden="true" />
                      Log In
                    </Link>
                  </div>
                </div>
              )}

              {/* Signed-In: Clickable Identity Card + Quick Copy Bar + Tabbed Switcher */}
              {role !== 'guest' && (
                <div className="mb-4 space-y-2.5">
                  <Link
                    to={role === 'admin' ? '/admin' : '/dashboard/profile'}
                    onClick={onClose}
                    className="group flex items-center gap-3 rounded-2xl bg-white/85 border border-white/95 hover:bg-white px-3.5 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                  >
                    <img
                      src={avatarSrc}
                      alt={displayName}
                      className="w-10 h-10 rounded-full object-cover ring-1 ring-black/[0.08] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <p className="text-[14.5px] font-semibold text-[#1C1C1E] truncate leading-tight">
                          {displayName}
                        </p>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap shrink-0 ${
                            role === 'admin'
                              ? 'bg-[#FF9500]/14 text-[#B45309] border-[#FF9500]/25'
                              : BADGE_STYLES[badge.tone]
                          }`}
                        >
                          {role === 'admin' ? 'Admin' : badge.label}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#6B7280] truncate mt-0.5">
                        {username ? `@${username}` : email || 'View profile'}
                      </p>
                    </div>
                    <ChevronRight
                      className="w-4 h-4 text-[#C7C7CC] group-hover:text-[#007AFF] shrink-0"
                      aria-hidden="true"
                    />
                  </Link>

                  {role === 'member' && username && (
                    <div className="flex items-center gap-1.5 rounded-2xl bg-white/85 border border-white/95 pl-3.5 pr-2 py-2">
                      <span className="w-2 h-2 rounded-full bg-[#34C759] shrink-0" aria-hidden="true" />
                      <p className="font-mono text-[12.5px] font-semibold text-[#1C1C1E] truncate flex-1">
                        {displaySlugUrl(username)}
                      </p>
                      <button
                        type="button"
                        onClick={handleCopyLink}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#007AFF]/10 hover:bg-[#007AFF]/16 px-2.5 py-1.5 text-[12px] font-semibold text-[#007AFF] shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-[#34C759]" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                        <span>{copied ? 'Copied' : 'Copy'}</span>
                      </button>
                      {onShare && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onShare();
                          }}
                          aria-label="Share live page"
                          className="w-8 h-8 rounded-xl bg-black/[0.04] hover:bg-black/[0.08] flex items-center justify-center text-[#3C3C43] shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                        >
                          <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* True Tabbed Switcher: swaps visible menu group without navigating away */}
                  <div
                    role="tablist"
                    aria-label="Menu section switcher"
                    className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-black/[0.05] border border-white/80"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'public'}
                      onClick={() => setActiveTab('public')}
                      className={`flex items-center justify-center gap-1.5 h-9 rounded-xl text-[13px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 ${
                        activeTab === 'public'
                          ? 'bg-white font-semibold text-[#007AFF] shadow-2xs'
                          : 'font-medium text-[#3C3C43] hover:text-[#111827] hover:bg-white/60'
                      }`}
                    >
                      <Home className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Public Site</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'workspace'}
                      onClick={() => setActiveTab('workspace')}
                      className={`flex items-center justify-center gap-1.5 h-9 rounded-xl text-[13px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 ${
                        activeTab === 'workspace'
                          ? 'bg-white font-semibold text-[#007AFF] shadow-2xs'
                          : 'font-medium text-[#3C3C43] hover:text-[#111827] hover:bg-white/60'
                      }`}
                    >
                      {role === 'admin' ? (
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <LayoutDashboard className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{role === 'admin' ? 'Admin Panel' : 'Dashboard'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Active Tab Panel Content */}
              <div className="space-y-4">
                {showPublicTab ? (
                  <>
                    <nav aria-label="Explore and Learn">
                      <SectionGroup
                        label="Explore & Learn"
                        items={exploreItems}
                        currentPlanId={entitlements.planId}
                        onClose={onClose}
                        delay={0.03}
                      />
                    </nav>

                    <nav aria-label="Support and Policies">
                      <SectionGroup
                        label="Support"
                        items={supportItems}
                        currentPlanId={entitlements.planId}
                        onClose={onClose}
                        delay={0.07}
                      />
                    </nav>
                  </>
                ) : role === 'admin' ? (
                  adminNavGroups.map((group, idx) => (
                    <nav key={group.title} aria-label={group.title}>
                      <SectionGroup
                        label={group.title}
                        items={group.items}
                        currentPlanId={entitlements.planId}
                        onClose={onClose}
                        delay={0.02 + idx * 0.03}
                      />
                    </nav>
                  ))
                ) : (
                  memberNavGroups.map((group, idx) => (
                    <nav key={group.title} aria-label={group.title}>
                      <SectionGroup
                        label={group.title}
                        items={group.items}
                        currentPlanId={entitlements.planId}
                        onClose={onClose}
                        delay={0.02 + idx * 0.03}
                      />
                    </nav>
                  ))
                )}

                {/* Lifecycle-Aware Plan Card (Hidden for Admin) */}
                {role !== 'admin' && (
                  <button
                    type="button"
                    onClick={handlePlanCardClick}
                    className={`group flex items-center gap-3.5 w-full rounded-2xl border px-4 py-3.5 text-left transition-colors cursor-pointer ${
                      badge.needsAttention
                        ? 'bg-[#FFF7ED] border-[#FDBA74]/70 hover:bg-[#FFEDD5]'
                        : 'bg-white/80 border-white/90 hover:bg-white'
                    }`}
                  >
                    <IosIcon
                      icon={Crown}
                      color={
                        badge.needsAttention
                          ? 'orange'
                          : lifecycle.effectivePlan === 'pro'
                            ? 'green'
                            : 'blue'
                      }
                      size="feature"
                    />
                    <span className="flex-1 min-w-0">
                      <span className="block text-[14.5px] font-semibold tracking-[-0.01em] text-[#1C1C1E] truncate">
                        {role === 'member' ? badge.label : 'Go Pro'}
                      </span>
                      <span className="block text-[12.5px] leading-snug text-[#6B7280] mt-0.5">
                        {role === 'member'
                          ? badge.needsAttention
                            ? 'Tap to renew and restore full benefits.'
                            : lifecycle.effectivePlan === 'pro'
                              ? 'All Pro features unlocked. Manage anytime.'
                              : 'Unlock more websites & unlimited products.'
                          : 'Unlock custom domains and unlimited catalogs.'}
                      </span>
                    </span>
                    <ChevronRight
                      className="w-4 h-4 text-[#C7C7CC] group-hover:text-[#007AFF] group-hover:translate-x-0.5 transition-[color,transform] shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                )}

                {/* Signed-In Sign Out Action (delegates to host modal when provided, else inline confirm) */}
                {role !== 'guest' &&
                  (confirmLogout ? (
                    <div className="rounded-2xl bg-white/90 border border-[#FF3B30]/25 p-3 space-y-2.5">
                      <p className="text-[13.5px] font-semibold text-[#1C1C1E] px-1">
                        Sign out of Linkos?
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmLogout(false)}
                          className="flex-1 h-9 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] text-[13px] font-semibold text-[#1C1C1E] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleSignOutConfirm}
                          className="flex-1 h-9 rounded-xl bg-[#FF3B30] hover:bg-[#e0332a] text-[13px] font-semibold text-white cursor-pointer"
                        >
                          Sign Out
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-white/80 border border-white/90 p-1.5">
                      <button
                        type="button"
                        onClick={handleSignOutClick}
                        className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-[14px] font-medium text-[#FF3B30] hover:bg-[#FF3B30]/10 transition-colors text-left cursor-pointer"
                      >
                        <IosIcon icon={LogOut} color="red" size="row" />
                        <span className="flex-1">Sign Out</span>
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
