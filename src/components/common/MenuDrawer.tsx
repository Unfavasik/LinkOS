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
  Moon,
  Sun,
  ExternalLink,
} from 'lucide-react';
import { LinkOsLogo } from './LinkOsLogo';
import { IosIcon, type IosIconColor } from './IosIcon';
import { StorageService, useActiveUser } from '../../lib/storage';
import { getCachedAdmin, useIsAdmin } from '../../lib/adminAuth';
import { getEffectiveRole, useSupportModeActive } from '../../lib/supportMode';
import { useAppTheme } from '../../lib/appTheme';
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

const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const DRAWER_SPRING = { type: 'spring' as const, stiffness: 380, damping: 36, mass: 0.85 };
const ICON_POP_SPRING = { type: 'spring' as const, stiffness: 460, damping: 28 };

export interface MenuDrawerProps {
  open: boolean;
  onClose: () => void;
  /** @deprecated Public and workspace sections are now unified in one menu. Kept for backwards compatibility. */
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
  red: 'bg-[#FF3B30]/12 text-[#C8231B] dark:text-[#FF6961] border-[#FF3B30]/20 dark:border-[#FF3B30]/30',
  amber: 'bg-[#FF9500]/14 text-[#B45309] dark:text-[#FFB845] border-[#FF9500]/25 dark:border-[#FF9500]/30',
  green: 'bg-[#34C759]/14 text-[#15803D] dark:text-[#4CD964] border-[#34C759]/25 dark:border-[#34C759]/30',
  blue: 'bg-[#007AFF]/12 text-[#007AFF] dark:text-[#5AC8FA] border-[#007AFF]/20 dark:border-[#007AFF]/30',
  neutral: 'bg-black/[0.05] dark:bg-white/[0.1] text-[#6B7280] dark:text-[#AEAEB2] border-black/[0.08] dark:border-white/[0.12]',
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
        className="group ios-nav-item flex items-center gap-3 w-full px-3.5 py-2.5 transition-colors hover:bg-white/75 dark:hover:bg-white/[0.08] text-left cursor-pointer"
      >
        <IosIcon icon={item.icon} color={item.color} size="row" />
        <span className="text-[14.5px] tracking-normal flex-1 truncate text-[#1C1C1E] dark:text-[#F5F5F7] font-medium">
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
      className={`group ios-nav-item flex items-center gap-3 w-full px-3.5 py-2.5 transition-colors ${
        active
          ? 'bg-[#007AFF]/[0.11] dark:bg-[#007AFF]/20'
          : 'hover:bg-white/75 dark:hover:bg-white/[0.08]'
      }`}
    >
      <IosIcon icon={item.icon} color={item.color} size="row" />
      <span
        className={`text-[14.5px] tracking-normal flex-1 truncate ${
          active
            ? 'text-[#007AFF] dark:text-[#5AC8FA] font-semibold'
            : 'text-[#1C1C1E] dark:text-[#F5F5F7] font-medium'
        }`}
      >
        {item.label}
      </span>
      {item.badgeText ? (
        <span className="rounded-full bg-[#FF9500]/15 border border-[#FF9500]/25 px-2 py-0.5 text-[10.5px] font-semibold text-[#B45309] dark:text-[#FFB845] tabular-nums shrink-0">
          {item.badgeText}
        </span>
      ) : (
        <ChevronRight
          className={`w-4 h-4 transition-[color,transform] duration-200 shrink-0 ${
            active
              ? 'text-[#007AFF] dark:text-[#5AC8FA] translate-x-0.5'
              : 'text-[#C7C7CC] dark:text-[#636366] group-hover:text-[#007AFF] group-hover:translate-x-0.5'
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
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.24, delay, ease: SMOOTH_EASE }}
  >
    <p className="px-2 mb-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280] dark:text-[#98989D]">
      {label}
    </p>
    <div className="rounded-2xl bg-white/85 dark:bg-white/[0.06] border border-white/95 dark:border-white/[0.09] overflow-hidden divide-y divide-black/[0.05] dark:divide-white/[0.07]">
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

  const [confirmLogout, setConfirmLogout] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) {
      setConfirmLogout(false);
      return;
    }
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
  }, [open, onClose]);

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

  const primaryQuickLinks: MenuItem[] = PUBLIC_PRIMARY_LINKS.map((l) => ({
    label: l.label,
    icon: PRIMARY_META[l.id]?.icon || Home,
    color: PRIMARY_META[l.id]?.color || 'blue',
    to: l.to,
    exact: l.exact,
  }));

  const learnItems: MenuItem[] = resourceGroups.learn.map((r) => ({
    label: r.label,
    icon: RESOURCE_META[r.id]?.icon || BookOpen,
    color: RESOURCE_META[r.id]?.color || 'teal',
    to: r.to,
    exact: r.exact,
  }));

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

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[100]"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          {/* Frosted Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: SMOOTH_EASE }}
            onClick={onClose}
            className="absolute inset-0 bg-[#0B1B36]/36 dark:bg-black/58 backdrop-blur-sm"
          />

          {/* Single Unified Slide-Over Glass Sheet */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={DRAWER_SPRING}
            className="ios-glass-panel absolute right-0 top-0 h-full w-full max-w-sm border-l overflow-y-auto overscroll-contain"
          >
            <div className="flex flex-col min-h-full px-4 pt-5 pb-[max(2rem,env(safe-area-inset-bottom))]">
              {/* Header */}
              <div className="flex items-center justify-between px-1 mb-4">
                <Link
                  to={role === 'member' && surface === 'dashboard' ? '/dashboard' : '/'}
                  onClick={onClose}
                  aria-label="Linkos home"
                  className="transition-opacity hover:opacity-80"
                >
                  <LinkOsLogo size="md" tone="dark" />
                </Link>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={onClose}
                  aria-label="Close menu"
                  className="w-9 h-9 rounded-full bg-white/85 dark:bg-white/[0.1] border border-white/95 dark:border-white/[0.14] hover:bg-white dark:hover:bg-white/[0.18] flex items-center justify-center text-[#1C1C1E] dark:text-[#F5F5F7] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </motion.button>
              </div>

              {/* Guest: Primary Auth Card */}
              {role === 'guest' && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, ease: SMOOTH_EASE }}
                  className="mb-4 rounded-2xl bg-white/85 dark:bg-white/[0.06] border border-white/95 dark:border-white/[0.1] p-3.5 space-y-2.5"
                >
                  <div>
                    <p className="text-[15px] font-semibold text-[#1C1C1E] dark:text-white leading-tight">
                      Welcome to Linkos
                    </p>
                    <p className="text-[12.5px] text-[#6B7280] dark:text-[#98989D] mt-0.5 leading-snug">
                      Build your business page, showcase products, and accept orders in minutes.
                    </p>
                  </div>
                  <div className="space-y-2 pt-0.5">
                    <Link
                      to="/signup"
                      onClick={onClose}
                      className="flex items-center justify-center gap-2 w-full h-10 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] active:scale-[0.985] text-white text-[14px] font-semibold tracking-normal transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                    >
                      Create Your Free Page
                      <ArrowRight className="w-4 h-4 text-white" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/login"
                      onClick={onClose}
                      className="flex items-center justify-center gap-2 w-full h-10 rounded-xl bg-[#F2F2F7] dark:bg-white/[0.08] hover:bg-[#E5E5EA] dark:hover:bg-white/[0.14] active:scale-[0.985] text-[#1C1C1E] dark:text-[#F5F5F7] text-[14px] font-semibold transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                    >
                      <LogIn className="w-4 h-4 text-[#007AFF]" aria-hidden="true" />
                      Log In
                    </Link>
                  </div>
                </motion.div>
              )}

              {/* Signed-In: Identity Card + Live Link Bar + Quick Actions */}
              {role !== 'guest' && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, ease: SMOOTH_EASE }}
                  className="mb-4 space-y-2.5"
                >
                  <Link
                    to={role === 'admin' ? '/admin' : '/dashboard/profile'}
                    onClick={onClose}
                    className="group ios-nav-item flex items-center gap-3 rounded-2xl bg-white/85 dark:bg-white/[0.06] border border-white/95 dark:border-white/[0.1] hover:bg-white dark:hover:bg-white/[0.1] px-3.5 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                  >
                    <img
                      src={avatarSrc}
                      alt={displayName}
                      className="w-10 h-10 rounded-full object-cover ring-1 ring-black/[0.08] dark:ring-white/15 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <p className="text-[14.5px] font-semibold text-[#1C1C1E] dark:text-white truncate leading-tight">
                          {displayName}
                        </p>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap shrink-0 ${
                            role === 'admin'
                              ? 'bg-[#FF9500]/14 text-[#B45309] dark:text-[#FFB845] border-[#FF9500]/25'
                              : BADGE_STYLES[badge.tone]
                          }`}
                        >
                          {role === 'admin' ? 'Admin' : badge.label}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#6B7280] dark:text-[#98989D] truncate mt-0.5">
                        {username ? `@${username}` : email || 'View profile'}
                      </p>
                    </div>
                    <ChevronRight
                      className="w-4 h-4 text-[#C7C7CC] dark:text-[#636366] group-hover:text-[#007AFF] group-hover:translate-x-0.5 transition-[color,transform] shrink-0"
                      aria-hidden="true"
                    />
                  </Link>

                  {role === 'member' && username && (
                    <div className="flex items-center gap-1.5 rounded-2xl bg-white/85 dark:bg-white/[0.06] border border-white/95 dark:border-white/[0.1] pl-3.5 pr-2 py-2">
                      <span className="w-2 h-2 rounded-full bg-[#34C759] shrink-0" aria-hidden="true" />
                      <p className="font-mono text-[12px] font-semibold text-[#1C1C1E] dark:text-[#E5E5EA] truncate flex-1">
                        {displaySlugUrl(username)}
                      </p>
                      <button
                        type="button"
                        onClick={handleCopyLink}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#007AFF]/10 hover:bg-[#007AFF]/18 active:scale-95 px-2.5 py-1.5 text-[12px] font-semibold text-[#007AFF] dark:text-[#5AC8FA] shrink-0 cursor-pointer transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                      >
                        <AnimatePresence mode="wait" initial={false}>
                          {copied ? (
                            <motion.span
                              key="copied"
                              initial={{ scale: 0.7, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              exit={{ scale: 0.7, opacity: 0 }}
                              transition={ICON_POP_SPRING}
                              className="inline-flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5 text-[#34C759]" aria-hidden="true" />
                              <span className="text-[#15803D] dark:text-[#4CD964]">Copied</span>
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
                            onClose();
                            onShare();
                          }}
                          aria-label="Share live page"
                          className="w-8 h-8 rounded-xl bg-black/[0.04] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] active:scale-95 flex items-center justify-center text-[#3C3C43] dark:text-[#E5E5EA] shrink-0 cursor-pointer transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                        >
                          <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Quick Jump Row (single unified entry to Workspace & Live Page) */}
                  <div className="grid grid-cols-2 gap-2">
                    {role === 'admin' ? (
                      <>
                        <Link
                          to="/admin"
                          onClick={onClose}
                          className="ios-nav-item flex items-center justify-center gap-1.5 h-10 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[13px] font-semibold transition-colors"
                        >
                          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                          <span>Admin Panel</span>
                        </Link>
                        <Link
                          to="/"
                          onClick={onClose}
                          className="ios-nav-item flex items-center justify-center gap-1.5 h-10 rounded-xl bg-white/88 dark:bg-white/[0.08] border border-white/95 dark:border-white/[0.1] hover:bg-white dark:hover:bg-white/[0.14] text-[#1C1C1E] dark:text-[#F5F5F7] text-[13px] font-semibold transition-colors"
                        >
                          <Home className="w-4 h-4 text-[#007AFF]" aria-hidden="true" />
                          <span>Public Home</span>
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link
                          to="/dashboard/websites/new"
                          onClick={onClose}
                          className="ios-nav-item flex items-center justify-center gap-1.5 h-10 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[13px] font-semibold transition-colors"
                        >
                          <PlusCircle className="w-4 h-4" aria-hidden="true" />
                          <span>New Website</span>
                        </Link>
                        {username ? (
                          <a
                            href={`/${username}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={onClose}
                            className="ios-nav-item flex items-center justify-center gap-1.5 h-10 rounded-xl bg-white/88 dark:bg-white/[0.08] border border-white/95 dark:border-white/[0.1] hover:bg-white dark:hover:bg-white/[0.14] text-[#1C1C1E] dark:text-[#F5F5F7] text-[13px] font-semibold transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-[#007AFF]" aria-hidden="true" />
                            <span>Live Page</span>
                          </a>
                        ) : (
                          <Link
                            to="/dashboard"
                            onClick={onClose}
                            className="ios-nav-item flex items-center justify-center gap-1.5 h-10 rounded-xl bg-white/88 dark:bg-white/[0.08] border border-white/95 dark:border-white/[0.1] hover:bg-white dark:hover:bg-white/[0.14] text-[#1C1C1E] dark:text-[#F5F5F7] text-[13px] font-semibold transition-colors"
                          >
                            <LayoutDashboard className="w-4 h-4 text-[#007AFF]" aria-hidden="true" />
                            <span>Dashboard</span>
                          </Link>
                        )}
                      </>
                    )}
                  </div>
                </motion.div>
              )}

              {/* UNIFIED Menu Sections — Workspace + Public Explore + Support all in ONE list */}
              <div className="space-y-4">
                {role === 'admin' &&
                  adminNavGroups.map((group, idx) => (
                    <nav key={group.title} aria-label={group.title}>
                      <SectionGroup
                        label={group.title}
                        items={group.items}
                        currentPlanId={entitlements.planId}
                        onClose={onClose}
                        delay={0.02 + idx * 0.025}
                      />
                    </nav>
                  ))}

                {role === 'member' &&
                  memberNavGroups.map((group, idx) => (
                    <nav key={group.title} aria-label={group.title}>
                      <SectionGroup
                        label={group.title}
                        items={group.items}
                        currentPlanId={entitlements.planId}
                        onClose={onClose}
                        delay={0.02 + idx * 0.025}
                      />
                    </nav>
                  ))}

                {/* Unified Public Explore Section — Compact 2x2 Quick Grid + Learn Links */}
                <motion.nav
                  aria-label="Explore Linkos"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.24,
                    delay: role === 'guest' ? 0.03 : 0.1,
                    ease: SMOOTH_EASE,
                  }}
                >
                  <p className="px-2 mb-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280] dark:text-[#98989D]">
                    Explore Linkos
                  </p>
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    {primaryQuickLinks.map((item) => {
                      const active = isNavPathActive(location.pathname, location.search, item);
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={onClose}
                          aria-current={active ? 'page' : undefined}
                          className={`group ios-nav-item flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 transition-colors ${
                            active
                              ? 'bg-[#007AFF]/[0.12] dark:bg-[#007AFF]/20 border-[#007AFF]/30 text-[#007AFF] dark:text-[#5AC8FA]'
                              : 'bg-white/85 dark:bg-white/[0.06] border-white/95 dark:border-white/[0.09] hover:bg-white dark:hover:bg-white/[0.1] text-[#1C1C1E] dark:text-[#F5F5F7]'
                          }`}
                        >
                          <IosIcon icon={item.icon} color={item.color} size="compact" />
                          <span className={`text-[13.5px] truncate ${active ? 'font-semibold' : 'font-medium'}`}>
                            {item.label}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                  <div className="rounded-2xl bg-white/85 dark:bg-white/[0.06] border border-white/95 dark:border-white/[0.09] overflow-hidden divide-y divide-black/[0.05] dark:divide-white/[0.07]">
                    {learnItems.map((item) => (
                      <ItemRow
                        key={item.to + item.label}
                        item={item}
                        currentPlanId={entitlements.planId}
                        onClose={onClose}
                      />
                    ))}
                  </div>
                </motion.nav>

                <nav aria-label="Support and Policies">
                  <SectionGroup
                    label="Support & Policies"
                    items={supportItems}
                    currentPlanId={entitlements.planId}
                    onClose={onClose}
                    delay={role === 'guest' ? 0.06 : 0.13}
                  />
                </nav>

                {/* Appearance Row — Accessible on Mobile & Desktop right inside the Unified Menu */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, delay: role === 'guest' ? 0.08 : 0.15, ease: SMOOTH_EASE }}
                  className="rounded-2xl bg-white/85 dark:bg-white/[0.06] border border-white/95 dark:border-white/[0.09] p-1"
                >
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isDark}
                    onClick={(e) => toggleTheme(e)}
                    className="ios-nav-item w-full flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-white/75 dark:hover:bg-white/[0.08] text-left cursor-pointer"
                  >
                    <IosIcon
                      icon={isDark ? Moon : Sun}
                      color={isDark ? 'indigo' : 'orange'}
                      size="row"
                    />
                    <span className="flex-1 text-[14.5px] font-medium text-[#1C1C1E] dark:text-[#F5F5F7]">
                      Dark Mode
                    </span>
                    <span
                      aria-hidden="true"
                      className={`ios-switch-track shrink-0 ${
                        isDark ? 'bg-[#34C759]' : 'bg-[#D1D1D6]'
                      }`}
                    >
                      <span
                        className={`ios-switch-thumb ${
                          isDark ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </span>
                  </button>
                </motion.div>

                {/* Lifecycle-Aware Plan Card (Hidden for Admin) */}
                {role !== 'admin' && (
                  <button
                    type="button"
                    onClick={handlePlanCardClick}
                    className={`group ios-nav-item flex items-center gap-3.5 w-full rounded-2xl border px-4 py-3.5 text-left transition-colors cursor-pointer ${
                      badge.needsAttention
                        ? 'bg-[#FFF7ED] dark:bg-[#FF9500]/12 border-[#FDBA74]/70 dark:border-[#FF9500]/30 hover:bg-[#FFEDD5] dark:hover:bg-[#FF9500]/18'
                        : 'bg-white/85 dark:bg-white/[0.06] border-white/95 dark:border-white/[0.09] hover:bg-white dark:hover:bg-white/[0.1]'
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
                      <span className="block text-[14.5px] font-semibold tracking-[-0.01em] text-[#1C1C1E] dark:text-white truncate">
                        {role === 'member' ? badge.label : 'Go Pro'}
                      </span>
                      <span className="block text-[12px] leading-snug text-[#6B7280] dark:text-[#98989D] mt-0.5">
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
                      className="w-4 h-4 text-[#C7C7CC] dark:text-[#636366] group-hover:text-[#007AFF] group-hover:translate-x-0.5 transition-[color,transform] shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                )}

                {/* Signed-In Sign Out Action */}
                {role !== 'guest' && (
                  <AnimatePresence mode="wait" initial={false}>
                    {confirmLogout ? (
                      <motion.div
                        key="confirm-logout"
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.16, ease: SMOOTH_EASE }}
                        className="rounded-2xl bg-white/90 dark:bg-[#2C1A1A]/90 border border-[#FF3B30]/25 p-3 space-y-2.5"
                      >
                        <p className="text-[13.5px] font-semibold text-[#1C1C1E] dark:text-white px-1">
                          Sign out of Linkos?
                        </p>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmLogout(false)}
                            className="flex-1 h-9 rounded-xl border border-[#E5E5EA] dark:border-white/15 bg-[#F2F2F7] dark:bg-white/10 text-[13px] font-semibold text-[#1C1C1E] dark:text-white cursor-pointer active:scale-[0.98] transition-transform"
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
                        className="rounded-2xl bg-white/85 dark:bg-white/[0.06] border border-white/95 dark:border-white/[0.09] p-1"
                      >
                        <button
                          type="button"
                          onClick={handleSignOutClick}
                          className="ios-nav-item w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-[14.5px] font-medium text-[#FF3B30] hover:bg-[#FF3B30]/10 transition-colors text-left cursor-pointer"
                        >
                          <IosIcon icon={LogOut} color="red" size="row" />
                          <span className="flex-1">Sign Out</span>
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
