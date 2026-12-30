import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { resolveAvatarUrl } from '../../lib/avatars';
import { AnimatePresence, motion } from 'motion/react';
import { authDrawer } from '../../lib/authDrawerStore';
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
  Moon,
  Sun,
  SlidersHorizontal,
  ExternalLink,
} from 'lucide-react';
import { Switch } from '@astryxdesign/core/Switch';
import { LinkOsLogo } from './LinkOsLogo';
import { IosIcon, type IosIconColor } from './IosIcon';
import { StorageService, useActiveUser } from '../../lib/storage';
import { getCachedAdmin, useIsAdmin } from '../../lib/adminAuth';
import { getEffectiveRole, useSupportModeActive } from '../../lib/supportMode';
import { useAppTheme } from '../../lib/appTheme';
import { useNavProfile } from '../../hooks/useNavProfile';
import { displaySlugUrl, fullSlugUrl } from '../../lib/siteConfig';
import { triggerHaptic } from '../../lib/haptics';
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

const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const DRAWER_SPRING = { type: 'spring' as const, stiffness: 380, damping: 36, mass: 0.85 };
const TAB_PILL_SPRING = { type: 'spring' as const, stiffness: 460, damping: 34 };
const ICON_POP_SPRING = { type: 'spring' as const, stiffness: 460, damping: 28 };

export interface MenuDrawerProps {
  open: boolean;
  onClose: () => void;
  initialTab?: 'public' | 'workspace';
  pausedWebsiteCount?: number;
  onShare?: () => void;
  onRequestLogout?: () => void;
}

type DrawerSectionTab = 'workspace' | 'explore';

interface MenuItem {
  id?: string;
  label: string;
  subtitle?: string;
  icon: React.ElementType;
  color: IosIconColor;
  to: string;
  exact?: boolean;
  query?: string;
  badgeText?: string;
  locked?: boolean;
  lockedFeatureKey?: PlanFeatureKey;
  onSelect?: () => void;
}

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
  notifications: { icon: Bell, color: 'red' },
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

const ROW_SEPARATOR = (
  <span
    aria-hidden="true"
    className="d21-row-sep pointer-events-none absolute bottom-0 right-0 left-[60px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
  />
);

const ItemRow: React.FC<{
  item: MenuItem;
  currentPlanId: PlanTier;
  onClose: () => void;
}> = ({ item, currentPlanId, onClose }) => {
  const location = useLocation();
  const active = !item.locked && !item.onSelect && isNavPathActive(location.pathname, location.search, item);

  if (item.onSelect) {
    return (
      <button
        type="button"
        onClick={item.onSelect}
        className="group relative flex items-center gap-3 w-full px-4 py-[11px] last:[&>.d21-row-sep]:hidden transition-colors hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045] text-left cursor-pointer"
      >
        <IosIcon icon={item.icon} color={item.color} size="row" />
        <span className="flex-1 min-w-0">
          <span className="block text-[15px] tracking-[-0.012em] truncate text-[#17181c] dark:text-[#f4f4f5] font-medium">
            {item.label}
          </span>
          {item.subtitle && (
            <span className="block text-[12px] text-[#646b78] dark:text-[#8e8e93] truncate mt-0.5">
              {item.subtitle}
            </span>
          )}
        </span>
        {item.badgeText && (
          <span className="text-[12.5px] font-medium text-[#007AFF] dark:text-[#0A84FF] shrink-0">
            {item.badgeText}
          </span>
        )}
        <ChevronRight
          className="w-[16px] h-[16px] text-[#9aa1ad] dark:text-[#52525b] group-hover:translate-x-0.5 transition-transform shrink-0"
          strokeWidth={1.9}
          aria-hidden="true"
        />
        {ROW_SEPARATOR}
      </button>
    );
  }

  if (item.locked && item.lockedFeatureKey) {
    const featureKey = item.lockedFeatureKey;
    return (
      <button
        type="button"
        onClick={() => {
          triggerHaptic('selection');
          onClose();
          planDrawer.openForFeature(featureKey, {
            currentPlan: currentPlanId,
            source: 'menu-drawer',
          });
        }}
        className="group relative flex items-center gap-3 w-full px-4 py-[11px] last:[&>.d21-row-sep]:hidden transition-colors hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045] text-left cursor-pointer"
      >
        <IosIcon icon={item.icon} color={item.color} size="row" />
        <span className="text-[15px] tracking-[-0.012em] flex-1 truncate text-[#17181c] dark:text-[#f4f4f5] font-medium">
          {item.label}
        </span>
        <Lock className="w-3.5 h-3.5 shrink-0 text-[#FF9500]" aria-label="Upgrade plan required" />
        {ROW_SEPARATOR}
      </button>
    );
  }

  return (
    <Link
      to={item.to}
      onClick={() => {
        triggerHaptic('selection');
        onClose();
      }}
      aria-current={active ? 'page' : undefined}
      className={`group relative flex items-center gap-3 w-full px-4 py-[11px] last:[&>.d21-row-sep]:hidden transition-colors ${
        active
          ? 'bg-[#007AFF]/[0.07] dark:bg-[#0A84FF]/[0.14]'
          : 'hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045]'
      }`}
    >
      <IosIcon icon={item.icon} color={item.color} size="row" />
      <span className="flex-1 min-w-0">
        <span
          className={`block text-[15px] tracking-[-0.012em] truncate ${
            active
              ? 'text-[#007AFF] dark:text-[#0A84FF] font-semibold'
              : 'text-[#17181c] dark:text-[#f4f4f5] font-medium'
          }`}
        >
          {item.label}
        </span>
      </span>
      {item.badgeText ? (
        <span className="text-[13px] font-medium text-[#FF9500] tabular-nums shrink-0">
          {item.badgeText}
        </span>
      ) : (
        <ChevronRight
          className={`w-[16px] h-[16px] transition-[color,transform] duration-200 shrink-0 ${
            active
              ? 'text-[#007AFF] dark:text-[#0A84FF] translate-x-0.5'
              : 'text-[#9aa1ad] dark:text-[#52525b] group-hover:translate-x-0.5'
          }`}
          strokeWidth={1.9}
          aria-hidden="true"
        />
      )}
      {ROW_SEPARATOR}
    </Link>
  );
};

const SectionGroup: React.FC<{
  label: string;
  items: MenuItem[];
  currentPlanId: PlanTier;
  onClose: () => void;
  delay?: number;
  trailingRow?: React.ReactNode;
}> = ({ label, items, currentPlanId, onClose, delay = 0, trailingRow }) => (
  <motion.div
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.2, delay, ease: SMOOTH_EASE }}
    className="space-y-1.5"
  >
    <p className="px-4 text-[13px] font-medium tracking-[-0.01em] text-[#646b78] dark:text-[#8e8e93]">
      {label}
    </p>
    <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] overflow-hidden">
      {items.map((item) => (
        <ItemRow
          key={(item.id || item.to) + item.label}
          item={item}
          currentPlanId={currentPlanId}
          onClose={onClose}
        />
      ))}
      {trailingRow}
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
  const { isDark, toggleTheme } = useAppTheme();
  const role = resolveNavRole(Boolean(activeUser), admin);
  const surface = resolveNavSurface(location.pathname);
  const profile = useNavProfile(activeUser);
  const { entitlements } = usePlanEntitlements(profile);
  const { lifecycle, badge } = buildNavPlanBadge(profile, pausedWebsiteCount);
  const effectiveAdminRole = supportMode ? 'support' : getEffectiveRole(getCachedAdmin()?.role);

  const defaultTab: DrawerSectionTab =
    initialTab === 'public'
      ? 'explore'
      : initialTab === 'workspace'
        ? 'workspace'
        : surface === 'public'
          ? 'explore'
          : 'workspace';

  const [activeTab, setActiveTab] = useState<DrawerSectionTab>(defaultTab);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      setConfirmLogout(false);
      return;
    }
    setActiveTab(defaultTab);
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
  }, [open, onClose, defaultTab]);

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
  const avatarSrc = resolveAvatarUrl(
    profile?.avatar_url,
    profile?.user_id || email || username || displayName,
  );

  const handleCopyLink = () => {
    if (!username) return;
    navigator.clipboard.writeText(fullSlugUrl(username));
    triggerHaptic('success');
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
  };

  const handlePlanCardClick = () => {
    triggerHaptic('selection');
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
          source: 'unified-menu-drawer',
        });
        return;
      }
      navigate('/dashboard/settings');
      return;
    }
    navigate('/pricing');
  };

  const handleSignOutClick = () => {
    triggerHaptic('selection');
    if (onRequestLogout) {
      onClose();
      onRequestLogout();
      return;
    }
    setConfirmLogout(true);
  };

  const handleSignOutConfirm = () => {
    triggerHaptic('warning');
    setConfirmLogout(false);
    onClose();
    StorageService.logout();
    navigate('/');
  };

  const browseItems: MenuItem[] = PUBLIC_PRIMARY_LINKS.map((l) => ({
    id: l.id,
    label: l.label,
    icon: PRIMARY_META[l.id]?.icon || Home,
    color: PRIMARY_META[l.id]?.color || 'blue',
    to: l.to,
    exact: l.exact,
  }));

  const learnItems: MenuItem[] = resourceGroups.learn.map((r) => ({
    id: r.id,
    label: r.label,
    icon: RESOURCE_META[r.id]?.icon || BookOpen,
    color: RESOURCE_META[r.id]?.color || 'teal',
    to: r.to,
    exact: r.exact,
  }));

  const supportItems: MenuItem[] = resourceGroups.support.map((r) => ({
    id: r.id,
    label: r.label,
    icon: RESOURCE_META[r.id]?.icon || HelpCircle,
    color: RESOURCE_META[r.id]?.color || 'teal',
    to: r.to,
    exact: r.exact,
  }));

  const adminNavGroups = getAdminNavGroups(effectiveAdminRole).map((group) => ({
    title: group.title,
    items: group.items.map<MenuItem>((item) => ({
      id: item.id,
      label: item.label,
      icon: ADMIN_ITEM_META[item.id]?.icon || ShieldCheck,
      color: ADMIN_ITEM_META[item.id]?.color || 'blue',
      to: item.to,
      exact: item.exact,
    })),
  }));

  // Deduplicate dashboard items inside MenuDrawer:
  // - New Website is already the primary blue quick-action button right below the profile card
  // - Edit Profile is already accessible by tapping the profile card
  // - Notifications & Settings & Billing live cleanly inside the unified Account & Preferences group
  const rawDashboardGroups = getDashboardNavGroups();
  const mapDashboardItem = (item: (typeof rawDashboardGroups)[number]['items'][number]): MenuItem => {
    const meta = DASHBOARD_ITEM_META[item.id] || { icon: LayoutDashboard, color: 'blue' as IosIconColor };
    const locked =
      item.featureKey === 'booking_whatsapp'
        ? !entitlements.canUseBookingAndWhatsappCta
        : item.featureKey === 'basic_analytics'
          ? !entitlements.canUseAnalytics
          : false;
    return {
      id: item.id,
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
  };

  const buildGroup = rawDashboardGroups.find((g) => g.id === 'build');
  const storeGroup = rawDashboardGroups.find((g) => g.id === 'store');
  const growthGroup = rawDashboardGroups.find((g) => g.id === 'growth');

  const pagesAndSitesItems = (buildGroup?.items || [])
    .filter((i) => i.id !== 'new-website')
    .map(mapDashboardItem);

  const storeItems = (storeGroup?.items || []).map(mapDashboardItem);

  const growthItems = (growthGroup?.items || [])
    .filter((i) => i.id === 'analytics' || i.id === 'qr')
    .map(mapDashboardItem);

  const accountItems: MenuItem[] = [
    ...(growthGroup?.items || [])
      .filter((i) => i.id === 'notifications' || i.id === 'settings')
      .map(mapDashboardItem),
    {
      id: 'preferences',
      label: 'General & Haptics',
      icon: SlidersHorizontal,
      color: 'blue',
      to: '/dashboard/settings?tab=preferences',
      query: 'tab=preferences',
    },
    {
      id: 'plan',
      label: badge.label,
      subtitle: badge.needsAttention
        ? 'Tap to renew & restore sites'
        : lifecycle.effectivePlan === 'pro'
          ? 'All Pro features unlocked'
          : 'Unlock Pro sites & tools',
      badgeText: badge.needsAttention
        ? 'Renew'
        : badge.recommendedTier
          ? 'Upgrade'
          : undefined,
      icon: Crown,
      color: badge.needsAttention
        ? 'orange'
        : lifecycle.effectivePlan === 'pro'
          ? 'green'
          : 'blue',
      to: '/dashboard/settings',
      onSelect: handlePlanCardClick,
    },
  ];

  const darkModeRow = (
    <div className="relative flex items-center gap-3 px-4 py-[11px] last:[&>.d21-row-sep]:hidden">
      <IosIcon
        icon={isDark ? Moon : Sun}
        color={isDark ? 'indigo' : 'orange'}
        size="row"
      />
      <span className="flex-1 text-[15px] font-medium tracking-[-0.012em] text-[#17181c] dark:text-[#f4f4f5]">
        Dark Mode
      </span>
      <div className="shrink-0 d21-ios-switch">
        <Switch
          label="Dark Mode"
          isLabelHidden
          value={isDark}
          onChange={() => {
            triggerHaptic('selection');
            toggleTheme();
          }}
          size="md"
        />
      </div>
      {ROW_SEPARATOR}
    </div>
  );

  const showWorkspaceTab = role !== 'guest' && activeTab === 'workspace';
  const showExploreTab = role === 'guest' || activeTab === 'explore';

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[100]"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          data-testid="mobile-menu-drawer"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: SMOOTH_EASE }}
            onClick={onClose}
            className="absolute inset-0 bg-black/45 dark:bg-black/68 backdrop-blur-sm"
          />

          {/* Slide-Over Panel Styled with Account Settings Architecture */}
          <motion.div
            ref={scrollContainerRef}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={DRAWER_SPRING}
            className="absolute right-0 top-0 h-full w-full max-w-sm bg-[#f7f8fa] dark:bg-[#000000] border-l border-[#e5e8ed] dark:border-white/[0.08] overflow-y-auto overscroll-contain shadow-[-16px_0_48px_rgba(16,21,36,0.18)]"
          >
            {/* Sticky Header */}
            <div className="sticky top-0 z-20 flex items-center justify-between px-4 py-3.5 bg-[#f7f8fa]/92 dark:bg-[#000000]/92 backdrop-blur-xl border-b border-[#e5e8ed]/80 dark:border-white/[0.07]">
              <Link
                to={role === 'member' && surface === 'dashboard' ? '/dashboard' : '/'}
                onClick={() => {
                  triggerHaptic('selection');
                  onClose();
                }}
                aria-label="Linkos home"
                className="transition-opacity hover:opacity-80"
              >
                <LinkOsLogo size="md" tone={isDark ? 'light' : 'dark'} />
              </Link>
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={() => {
                  triggerHaptic('selection');
                  onClose();
                }}
                aria-label="Close menu"
                className="d21-settings-card w-9 h-9 rounded-full bg-white dark:bg-[#141416] hover:bg-[#ebedf2] dark:hover:bg-white/[0.12] flex items-center justify-center text-[#17181c] dark:text-[#f4f4f5] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
              >
                <X className="w-[18px] h-[18px]" aria-hidden="true" />
              </motion.button>
            </div>

            <div className="flex flex-col px-4 pt-4 pb-[max(2.25rem,env(safe-area-inset-bottom))] space-y-4">
              {/* Guest: Primary Auth Card */}
              {role === 'guest' && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, ease: SMOOTH_EASE }}
                  className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] p-4 space-y-3"
                >
                  <div>
                    <p className="text-[16px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white leading-tight">
                      Welcome to Linkos
                    </p>
                    <p className="text-[13px] text-[#646b78] dark:text-[#8e8e93] mt-1 leading-snug">
                      Build your business page, showcase products, and accept orders in minutes.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Link
                      to="/signup"
                      onClick={() => {
                        triggerHaptic('medium');
                        onClose();
                      }}
                      className="flex items-center justify-center gap-2 w-full h-11 rounded-[13px] bg-[#007AFF] hover:bg-[#0066D6] active:scale-[0.985] text-white text-[14.5px] font-semibold transition-[background-color,transform]"
                    >
                      Create Your Free Page
                      <ArrowRight className="w-4 h-4 text-white" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        onClose();
                        authDrawer.open();
                      }}
                      className="flex items-center justify-center gap-2 w-full h-10 rounded-[13px] bg-[#f7f8fa] dark:bg-white/[0.06] hover:bg-[#ebedf2] dark:hover:bg-white/[0.1] active:scale-[0.985] text-[#17181c] dark:text-[#f4f4f5] text-[14px] font-semibold transition-[background-color,transform] cursor-pointer"
                    >
                      <LogIn className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" aria-hidden="true" />
                      Log In
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Signed-In: Account Card + Quick Actions + Segmented Switch */}
              {role !== 'guest' && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, ease: SMOOTH_EASE }}
                  className="space-y-2.5"
                >
                  <div className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] overflow-hidden">
                    <Link
                      to={role === 'admin' ? '/admin' : '/dashboard/profile'}
                      onClick={() => {
                        triggerHaptic('selection');
                        onClose();
                      }}
                      className="group relative flex items-center gap-3.5 px-4 py-3.5 last:[&>.d21-row-sep]:hidden hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045] transition-colors"
                    >
                      <img
                        src={avatarSrc}
                        alt={displayName}
                        className="w-12 h-12 rounded-full object-cover ring-1 ring-black/[0.08] dark:ring-white/15 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[16px] font-semibold tracking-[-0.015em] text-[#17181c] dark:text-white truncate leading-tight">
                          {displayName}
                        </p>
                        <p className="text-[13px] text-[#646b78] dark:text-[#8e8e93] truncate mt-0.5 flex items-center gap-1.5">
                          <span>{username ? `@${username}` : email || 'View profile'}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-medium ${
                              role === 'admin'
                                ? 'text-[#FF9500]'
                                : badge.needsAttention
                                  ? 'text-[#FF9500]'
                                  : 'text-[#007AFF] dark:text-[#0A84FF]'
                            }`}
                          >
                            {role === 'admin' ? 'Admin' : badge.label}
                          </span>
                        </p>
                      </div>
                      <ChevronRight
                        className="w-[16px] h-[16px] text-[#9aa1ad] dark:text-[#52525b] group-hover:translate-x-0.5 transition-transform shrink-0"
                        strokeWidth={1.9}
                        aria-hidden="true"
                      />
                      <span
                        aria-hidden="true"
                        className="d21-row-sep pointer-events-none absolute bottom-0 right-0 left-[68px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
                      />
                    </Link>

                    {role === 'member' && username && (
                      <div className="flex items-center gap-2 px-4 py-2.5">
                        <p className="font-mono text-[12px] font-medium text-[#646b78] dark:text-[#8e8e93] truncate flex-1">
                          {displaySlugUrl(username)}
                        </p>
                        <button
                          type="button"
                          onClick={handleCopyLink}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] active:scale-95 px-2.5 h-8 text-[12px] font-semibold text-[#007AFF] dark:text-[#0A84FF] shrink-0 cursor-pointer transition-[background-color,transform]"
                        >
                          <AnimatePresence mode="wait" initial={false}>
                            {copied ? (
                              <motion.span
                                key="copied"
                                initial={{ scale: 0.7, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.7, opacity: 0 }}
                                transition={ICON_POP_SPRING}
                                className="inline-flex items-center gap-1 text-[#15803D] dark:text-[#30D158]"
                              >
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Copied</span>
                              </motion.span>
                            ) : (
                              <motion.span
                                key="copy"
                                initial={{ scale: 0.7, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.7, opacity: 0 }}
                                transition={ICON_POP_SPRING}
                                className="inline-flex items-center gap-1"
                              >
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Copy</span>
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </button>
                        {onShare && (
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic('selection');
                              onClose();
                              onShare();
                            }}
                            aria-label="Share live page"
                            className="w-8 h-8 rounded-xl bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] active:scale-95 flex items-center justify-center text-[#17181c] dark:text-[#f4f4f5] shrink-0 cursor-pointer transition-[background-color,transform]"
                          >
                            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Quick Actions */}
                  <div className="grid grid-cols-2 gap-2">
                    {role === 'admin' ? (
                      <>
                        <Link
                          to="/admin"
                          onClick={() => {
                            triggerHaptic('medium');
                            onClose();
                          }}
                          className="flex items-center justify-center gap-1.5 h-10 rounded-[14px] bg-[#007AFF] hover:bg-[#0066D6] text-white text-[13.5px] font-semibold transition-colors"
                        >
                          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                          <span>Admin Panel</span>
                        </Link>
                        <Link
                          to="/"
                          onClick={() => {
                            triggerHaptic('selection');
                            onClose();
                          }}
                          className="d21-settings-card flex items-center justify-center gap-1.5 h-10 rounded-[14px] bg-white dark:bg-[#141416] hover:bg-[#ebedf2] dark:hover:bg-white/[0.08] text-[#17181c] dark:text-[#f4f4f5] text-[13.5px] font-semibold transition-colors"
                        >
                          <Home className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" aria-hidden="true" />
                          <span>Public Home</span>
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link
                          to="/dashboard/websites/new"
                          onClick={() => {
                            triggerHaptic('medium');
                            onClose();
                          }}
                          className="flex items-center justify-center gap-1.5 h-10 rounded-[14px] bg-[#007AFF] hover:bg-[#0066D6] text-white text-[13.5px] font-semibold transition-colors"
                        >
                          <PlusCircle className="w-4 h-4" aria-hidden="true" />
                          <span>New Website</span>
                        </Link>
                        {username ? (
                          <a
                            href={`/${username}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              triggerHaptic('selection');
                              onClose();
                            }}
                            className="d21-settings-card flex items-center justify-center gap-1.5 h-10 rounded-[14px] bg-white dark:bg-[#141416] hover:bg-[#ebedf2] dark:hover:bg-white/[0.08] text-[#17181c] dark:text-[#f4f4f5] text-[13.5px] font-semibold transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" aria-hidden="true" />
                            <span>Live Page</span>
                          </a>
                        ) : (
                          <Link
                            to="/dashboard"
                            onClick={() => {
                              triggerHaptic('selection');
                              onClose();
                            }}
                            className="d21-settings-card flex items-center justify-center gap-1.5 h-10 rounded-[14px] bg-white dark:bg-[#141416] hover:bg-[#ebedf2] dark:hover:bg-white/[0.08] text-[#17181c] dark:text-[#f4f4f5] text-[13.5px] font-semibold transition-colors"
                          >
                            <LayoutDashboard className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" aria-hidden="true" />
                            <span>Dashboard</span>
                          </Link>
                        )}
                      </>
                    )}
                  </div>

                  {/* Apple iOS Segmented Switcher — Separates Workspace vs Explore & Help */}
                  <div
                    role="tablist"
                    aria-label="Menu section"
                    className="grid grid-cols-2 p-1 rounded-[14px] bg-[#ebedf2] dark:bg-[#1c1c1e] ring-1 ring-black/[0.04] dark:ring-white/[0.06]"
                  >
                    {(
                      [
                        { id: 'workspace', label: role === 'admin' ? 'Admin' : 'Workspace' },
                        { id: 'explore', label: 'Explore & Help' },
                      ] as const
                    ).map((tab) => {
                      const selected = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => {
                            if (activeTab !== tab.id) {
                              triggerHaptic('selection');
                              setActiveTab(tab.id);
                            }
                          }}
                          className={`relative h-8 rounded-[10px] text-[13px] tracking-[-0.01em] transition-colors cursor-pointer ${
                            selected
                              ? 'text-[#17181c] dark:text-white font-semibold'
                              : 'text-[#646b78] dark:text-[#8e8e93] font-medium hover:text-[#17181c] dark:hover:text-white'
                          }`}
                        >
                          {selected && (
                            <motion.span
                              layoutId="menu-drawer-segment-pill"
                              transition={TAB_PILL_SPRING}
                              aria-hidden="true"
                              className="absolute inset-0 rounded-[10px] bg-white dark:bg-[#2c2c2e] shadow-[0_1px_3px_rgba(0,0,0,0.08)] dark:shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
                            />
                          )}
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {/* TAB 1: WORKSPACE / ADMIN SECTIONS */}
              {showWorkspaceTab && (
                <div className="space-y-4">
                  {role === 'admin' && (
                    <>
                      {adminNavGroups.map((group, idx) => (
                        <nav key={group.title} aria-label={group.title}>
                          <SectionGroup
                            label={group.title}
                            items={group.items}
                            currentPlanId={entitlements.planId}
                            onClose={onClose}
                            delay={idx * 0.02}
                          />
                        </nav>
                      ))}
                      <SectionGroup
                        label="Appearance"
                        items={[]}
                        currentPlanId={entitlements.planId}
                        onClose={onClose}
                        delay={0.08}
                        trailingRow={darkModeRow}
                      />
                    </>
                  )}

                  {role === 'member' && (
                    <>
                      <nav aria-label="Pages and Sites">
                        <SectionGroup
                          label="Pages & Sites"
                          items={pagesAndSitesItems}
                          currentPlanId={entitlements.planId}
                          onClose={onClose}
                          delay={0.01}
                        />
                      </nav>
                      <nav aria-label="Store and Customers">
                        <SectionGroup
                          label="Store & Customers"
                          items={storeItems}
                          currentPlanId={entitlements.planId}
                          onClose={onClose}
                          delay={0.03}
                        />
                      </nav>
                      <nav aria-label="Growth">
                        <SectionGroup
                          label="Growth & Sharing"
                          items={growthItems}
                          currentPlanId={entitlements.planId}
                          onClose={onClose}
                          delay={0.05}
                        />
                      </nav>
                      <nav aria-label="Account and Preferences">
                        <SectionGroup
                          label="Account & Preferences"
                          items={accountItems}
                          currentPlanId={entitlements.planId}
                          onClose={onClose}
                          delay={0.07}
                          trailingRow={darkModeRow}
                        />
                      </nav>
                    </>
                  )}
                </div>
              )}

              {/* TAB 2 (or Guest Default): EXPLORE & HELP */}
              {showExploreTab && (
                <div className="space-y-4">
                  <nav aria-label="Browse Linkos">
                    <SectionGroup
                      label="Browse Linkos"
                      items={browseItems}
                      currentPlanId={entitlements.planId}
                      onClose={onClose}
                      delay={0.01}
                    />
                  </nav>

                  <nav aria-label="Learn and Guides">
                    <SectionGroup
                      label="Learn & Guides"
                      items={learnItems}
                      currentPlanId={entitlements.planId}
                      onClose={onClose}
                      delay={0.03}
                    />
                  </nav>

                  <nav aria-label="Support and Policies">
                    <SectionGroup
                      label="Support & Policies"
                      items={supportItems}
                      currentPlanId={entitlements.planId}
                      onClose={onClose}
                      delay={0.05}
                    />
                  </nav>

                  <SectionGroup
                    label="Appearance"
                    items={
                      role === 'member'
                        ? [
                            {
                              id: 'preferences',
                              label: 'General & Haptics',
                              icon: SlidersHorizontal,
                              color: 'blue',
                              to: '/dashboard/settings?tab=preferences',
                              query: 'tab=preferences',
                            },
                          ]
                        : []
                    }
                    currentPlanId={entitlements.planId}
                    onClose={onClose}
                    delay={0.07}
                    trailingRow={darkModeRow}
                  />

                  {role === 'guest' && (
                    <SectionGroup
                      label="Membership"
                      items={[
                        {
                          id: 'go-pro',
                          label: 'Go Pro',
                          subtitle: 'Unlock custom domains and unlimited catalogs',
                          icon: Crown,
                          color: 'blue',
                          to: '/pricing',
                          onSelect: handlePlanCardClick,
                        },
                      ]}
                      currentPlanId={entitlements.planId}
                      onClose={onClose}
                      delay={0.09}
                    />
                  )}
                </div>
              )}

              {/* Signed-In Sign Out Row */}
              {role !== 'guest' && (
                <AnimatePresence mode="wait" initial={false}>
                  {confirmLogout ? (
                    <motion.div
                      key="confirm-logout"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.16, ease: SMOOTH_EASE }}
                      className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] p-4 space-y-3"
                    >
                      <p className="text-[14px] font-semibold text-[#17181c] dark:text-white">
                        Sign out of Linkos?
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic('selection');
                            setConfirmLogout(false);
                          }}
                          className="flex-1 h-9 rounded-xl bg-[#f7f8fa] dark:bg-white/10 text-[13px] font-semibold text-[#17181c] dark:text-white cursor-pointer active:scale-[0.98] transition-transform"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleSignOutConfirm}
                          className="flex-1 h-9 rounded-xl bg-[#FF3B30] hover:bg-[#e0332a] text-[13px] font-semibold text-white cursor-pointer active:scale-[0.98] transition-[background-color,transform]"
                        >
                          Sign Out
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="signout-btn"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.14 }}
                      className="d21-settings-card rounded-[18px] bg-white dark:bg-[#141416] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={handleSignOutClick}
                        className="w-full flex items-center gap-3 px-4 py-3 text-[15px] font-medium tracking-[-0.012em] text-[#FF3B30] hover:bg-[#FF3B30]/[0.07] transition-colors text-left cursor-pointer"
                      >
                        <IosIcon icon={LogOut} color="red" size="row" />
                        <span className="flex-1">Sign Out</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
