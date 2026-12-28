import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  LayoutDashboard,
  Globe,
  PlusCircle,
  Package,
  UserCog,
  Settings,
  LogOut,
  Share2,
  Copy,
  Check,
  Home,
  Sparkles,
  ShieldCheck,
  ChevronDown,
  ChevronRight,
  Users,
  CreditCard,
  Headset,
  Bell,
} from 'lucide-react';
import { IosIcon, type IosIconColor } from './IosIcon';
import { StorageService } from '../../lib/storage';
import { displaySlugUrl, fullSlugUrl } from '../../lib/siteConfig';
import {
  buildNavPlanBadge,
  getAccountMenuItems,
  type NavSurface,
  type NavViewerRole,
} from '../../lib/navigationFlow';
import { getCachedAdmin } from '../../lib/adminAuth';
import { getEffectiveRole, useSupportModeActive } from '../../lib/supportMode';
import type { AdminRole } from '../../lib/adminPermissions';
import { planDrawer } from '../../lib/planDrawerStore';
import { planDisplayName } from '../../lib/planLimits';
import type { Profile } from '../../types';

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export interface AccountMenuPopoverProps {
  role: NavViewerRole;
  surface: NavSurface;
  profile: Profile | null;
  avatarUrl?: string;
  fallbackEmail?: string;
  fallbackUsername?: string;
  pausedWebsiteCount?: number;
  effectiveAdminRole?: AdminRole;
  showLabel?: boolean;
  triggerAriaLabel?: string;
  menuAriaLabel?: string;
  roleSubtitle?: string;
  onEditProfile?: () => void;
  adminControlsSlot?: React.ReactNode;
  onShare?: () => void;
  onRequestLogout?: () => void;
}

const ACCOUNT_ITEM_META: Record<string, { icon: React.ElementType; color: IosIconColor }> = {
  'admin-center': { icon: ShieldCheck, color: 'orange' },
  'admin-users': { icon: Users, color: 'blue' },
  'admin-plans': { icon: CreditCard, color: 'green' },
  'admin-support': { icon: Headset, color: 'teal' },
  'visit-public': { icon: Home, color: 'teal' },
  dashboard: { icon: LayoutDashboard, color: 'blue' },
  websites: { icon: Globe, color: 'teal' },
  'new-website': { icon: PlusCircle, color: 'green' },
  notifications: { icon: Bell, color: 'red' },
  products: { icon: Package, color: 'orange' },
  profile: { icon: UserCog, color: 'indigo' },
  settings: { icon: Settings, color: 'gray' },
  share: { icon: Share2, color: 'blue' },
};

const BADGE_STYLES = {
  red: 'bg-[#FF3B30]/12 text-[#C8231B] border-[#FF3B30]/20',
  amber: 'bg-[#FF9500]/14 text-[#B45309] border-[#FF9500]/25',
  green: 'bg-[#34C759]/14 text-[#15803D] border-[#34C759]/25',
  blue: 'bg-[#007AFF]/12 text-[#007AFF] border-[#007AFF]/20',
  neutral: 'bg-black/[0.05] text-[#6B7280] border-black/[0.08]',
} as const;

export const AccountMenuPopover: React.FC<AccountMenuPopoverProps> = ({
  role,
  surface,
  profile,
  avatarUrl,
  fallbackEmail,
  fallbackUsername,
  pausedWebsiteCount = 0,
  effectiveAdminRole,
  showLabel = false,
  triggerAriaLabel,
  menuAriaLabel,
  roleSubtitle,
  onEditProfile,
  adminControlsSlot,
  onShare,
  onRequestLogout,
}) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const supportMode = useSupportModeActive();
  const resolvedAdminRole =
    effectiveAdminRole ?? (supportMode ? 'support' : getEffectiveRole(getCachedAdmin()?.role));
  const menuItems = getAccountMenuItems(role, surface, resolvedAdminRole);

  const { lifecycle, badge } = buildNavPlanBadge(profile, pausedWebsiteCount);

  useEffect(() => {
    setOpen(false);
    setConfirmLogout(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!open) setConfirmLogout(false);
  }, [open]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (role === 'guest') return null;

  const displayName =
    profile?.business_name?.trim() ||
    profile?.username?.trim() ||
    fallbackUsername?.trim() ||
    (role === 'admin' ? 'Admin' : 'My Account');
  const shortLabel = displayName.split(/\s+/)[0].slice(0, 14) || displayName;
  const username = profile?.username?.trim() || fallbackUsername?.trim() || '';
  const email = profile?.email?.trim() || fallbackEmail?.trim() || '';
  const avatarSrc = avatarUrl?.trim() || profile?.avatar_url?.trim() || '/images/default-avatar.png';

  const handleCopy = () => {
    if (!username) return;
    navigator.clipboard.writeText(fullSlugUrl(username));
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
  };

  const handlePlanAction = () => {
    setOpen(false);
    if (badge.recommendedTier) {
      planDrawer.open({
        title:
          lifecycle.status === 'expired' || pausedWebsiteCount > 0
            ? `Renew ${planDisplayName(badge.recommendedTier)} & Restore Sites`
            : `Upgrade to ${planDisplayName(badge.recommendedTier)}`,
        description:
          pausedWebsiteCount > 0
            ? `Renew your ${planDisplayName(badge.recommendedTier)} plan to bring all ${pausedWebsiteCount} paused website${pausedWebsiteCount === 1 ? '' : 's'} back online immediately.`
            : 'Unlock more websites, unlimited products, premium templates, and priority tools.',
        currentPlan: lifecycle.effectivePlan,
        requiredPlan: badge.recommendedTier,
        source: `${surface}-account-menu`,
      });
      return;
    }
    navigate('/dashboard/settings');
  };

  const handleLogoutClick = () => {
    if (onRequestLogout) {
      setOpen(false);
      onRequestLogout();
      return;
    }
    setConfirmLogout(true);
  };

  const handleConfirmSignOut = () => {
    setConfirmLogout(false);
    setOpen(false);
    StorageService.logout();
    navigate('/');
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={triggerAriaLabel ?? 'Open account menu'}
        data-testid={`account-menu-trigger-${surface}`}
        className={`group relative inline-flex items-center gap-2 rounded-full p-0.5 ${
          showLabel ? 'pr-3' : 'pr-2'
        } border transition-[background-color,border-color,box-shadow,transform] active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 ${
          open
            ? 'bg-white dark:bg-[#2C2C2E] border-[#007AFF]/45 shadow-sm'
            : 'bg-white/85 dark:bg-white/[0.1] border-white/95 dark:border-white/[0.15] hover:bg-white dark:hover:bg-white/[0.16] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
        }`}
      >
        <span className="relative w-8 h-8 rounded-full overflow-hidden bg-[#007AFF]/10 shrink-0 ring-1 ring-black/[0.06] dark:ring-white/15">
          <img
            src={avatarSrc}
            alt={`${displayName} avatar`}
            className="w-full h-full object-cover"
          />
          {badge.needsAttention && role === 'member' && (
            <span
              aria-hidden="true"
              className={`absolute top-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-[#1C1C1E] ${
                badge.tone === 'red' ? 'bg-[#FF3B30]' : 'bg-[#FF9500]'
              }`}
            />
          )}
        </span>
        {showLabel && (
          <span className="hidden md:flex flex-col items-start leading-tight max-w-[116px]">
            <span className="text-[13px] font-semibold text-[#1C1C1E] dark:text-white truncate w-full text-left">
              {shortLabel}
            </span>
            <span
              className={`text-[10.5px] font-medium truncate capitalize ${
                role === 'admin'
                  ? 'text-[#B45309] dark:text-[#FFB845]'
                  : badge.needsAttention
                    ? badge.tone === 'red'
                      ? 'text-[#C8231B] dark:text-[#FF6961]'
                      : 'text-[#B45309] dark:text-[#FFB845]'
                    : 'text-[#6B7280] dark:text-[#98989D]'
              }`}
            >
              {role === 'admin' ? (roleSubtitle || 'Admin') : badge.label}
            </span>
          </span>
        )}
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#6B7280] dark:text-[#98989D] transition-transform duration-200 ${
            open ? 'rotate-180 text-[#007AFF]' : 'group-hover:text-[#1C1C1E] dark:group-hover:text-white'
          }`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 5, scale: 0.96 }}
            transition={{ duration: 0.18, ease: SMOOTH_EASE }}
            role="menu"
            aria-label={menuAriaLabel}
            data-testid={`account-menu-popover-${surface}`}
            className="ios-glass-popover origin-top-right bg-white/96 dark:bg-[#1C1C1E]/95 backdrop-blur-xl border border-black/[0.08] dark:border-white/15 absolute right-0 top-full mt-2.5 w-72 rounded-2xl p-2 z-[90] shadow-[0_18px_44px_rgba(11,27,54,0.18)]"
          >
            {/* Identity Header */}
            <div className="flex items-center gap-3 px-2.5 py-2.5 rounded-xl bg-white/80 dark:bg-white/[0.06] border border-black/[0.05] dark:border-white/10">
              <img
                src={avatarSrc}
                alt={displayName}
                className="w-10 h-10 rounded-full object-cover ring-1 ring-black/[0.08] shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-[#1C1C1E] dark:text-white truncate leading-tight">
                  {displayName}
                </p>
                <p className="text-[12px] text-[#6B7280] dark:text-[#98989D] truncate mt-0.5">
                  {username ? `@${username}` : email || 'Signed in'}
                </p>
                <div className="mt-1.5 inline-flex items-center gap-1.5">
                  {role === 'admin' ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FF9500]/15 border border-[#FF9500]/30 px-2 py-0.5 text-[11px] font-semibold text-[#B45309] capitalize">
                      <ShieldCheck className="w-3 h-3" />
                      {roleSubtitle || 'Admin'}
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${BADGE_STYLES[badge.tone]}`}
                    >
                      {badge.label}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Optional Admin Controls Slot (e.g. Support Mode toggle) */}
            {adminControlsSlot && (
              <div className="mt-2 pt-2 border-t border-black/[0.06] dark:border-white/10">{adminControlsSlot}</div>
            )}

            {/* Quick Live URL copy bar for signed-in members */}
            {role === 'member' && username && (
              <div className="mt-2 flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[#F2F2F7]/90 dark:bg-white/[0.06] border border-black/[0.04] dark:border-white/10">
                <span className="font-mono text-[11.5px] font-medium text-[#3C3C43] dark:text-[#E5E5EA] truncate">
                  {displaySlugUrl(username)}
                </span>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-white/[0.12] px-2 py-1 text-[11px] font-semibold text-[#007AFF] dark:text-[#5AC8FA] shadow-2xs shrink-0 cursor-pointer active:scale-95 transition-transform"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {copied ? (
                      <motion.span
                        key="copied"
                        initial={{ scale: 0.7, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.7, opacity: 0 }}
                        transition={{ duration: 0.12 }}
                        className="inline-flex items-center gap-1 text-[#15803D] dark:text-[#4CD964]"
                      >
                        <Check className="w-3 h-3 text-[#34C759]" />
                        Copied
                      </motion.span>
                    ) : (
                      <motion.span
                        key="copy"
                        initial={{ scale: 0.7, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.7, opacity: 0 }}
                        transition={{ duration: 0.12 }}
                        className="inline-flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" />
                        Copy
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>
              </div>
            )}

            {/* Context-Aware Primary Navigation */}
            <div className="mt-2 space-y-0.5">
              {onEditProfile && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    onEditProfile();
                  }}
                  className="group ios-nav-item w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13.5px] font-medium text-[#1C1C1E] dark:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.09] transition-colors text-left cursor-pointer"
                >
                  <IosIcon icon={UserCog} color="blue" size="compact" />
                  <span className="flex-1">Edit Profile</span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC] dark:text-[#636366] group-hover:text-[#007AFF] group-hover:translate-x-0.5 transition-[color,transform]" aria-hidden="true" />
                </button>
              )}
              {menuItems.map((item) => {
                const meta = ACCOUNT_ITEM_META[item.id] || { icon: LayoutDashboard, color: 'blue' as IosIconColor };
                if (item.action === 'share' && onShare) {
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setOpen(false);
                        onShare();
                      }}
                      className="group ios-nav-item w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13.5px] font-medium text-[#1C1C1E] dark:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.09] transition-colors text-left cursor-pointer"
                    >
                      <IosIcon icon={meta.icon} color={meta.color} size="compact" />
                      <span className="flex-1">{item.label}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC] dark:text-[#636366] group-hover:text-[#007AFF] group-hover:translate-x-0.5 transition-[color,transform]" aria-hidden="true" />
                    </button>
                  );
                }
                const showPausedBadge = item.id === 'websites' && pausedWebsiteCount > 0;
                return (
                  <Link
                    key={item.id}
                    to={item.to}
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className={`group ios-nav-item flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13.5px] transition-colors ${
                      item.highlight
                        ? 'font-semibold text-[#007AFF] dark:text-[#5AC8FA] bg-[#007AFF]/[0.08] dark:bg-[#007AFF]/20 hover:bg-[#007AFF]/14 dark:hover:bg-[#007AFF]/28'
                        : 'font-medium text-[#1C1C1E] dark:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.09]'
                    }`}
                  >
                    <IosIcon icon={meta.icon} color={meta.color} size="compact" />
                    <span className="flex-1">{item.label}</span>
                    {showPausedBadge ? (
                      <span className="rounded-full bg-[#FF9500]/15 px-1.5 py-0.5 text-[10.5px] font-semibold text-[#B45309] dark:text-[#FFB845] tabular-nums">
                        {pausedWebsiteCount} paused
                      </span>
                    ) : (
                      <ChevronRight
                        className={`w-3.5 h-3.5 transition-[color,transform] group-hover:translate-x-0.5 ${
                          item.highlight
                            ? 'text-[#007AFF]/70 dark:text-[#5AC8FA]'
                            : 'text-[#C7C7CC] dark:text-[#636366] group-hover:text-[#007AFF]'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                );
              })}
            </div>

            {/* Plan Upgrade / Renewal CTA for members */}
            {role === 'member' && (
              <div className="mt-2 pt-2 border-t border-black/[0.06] dark:border-white/10">
                <button
                  type="button"
                  role="menuitem"
                  onClick={handlePlanAction}
                  className={`group ios-nav-item w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13.5px] font-semibold transition-colors text-left cursor-pointer ${
                    badge.needsAttention
                      ? 'bg-[#FF9500]/12 text-[#B45309] dark:text-[#FFB845] hover:bg-[#FF9500]/18'
                      : badge.recommendedTier
                        ? 'bg-[#007AFF]/10 dark:bg-[#007AFF]/20 text-[#007AFF] dark:text-[#5AC8FA] hover:bg-[#007AFF]/16'
                        : 'text-[#1C1C1E] dark:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.09]'
                  }`}
                >
                  <IosIcon
                    icon={Sparkles}
                    color={badge.needsAttention ? 'orange' : badge.recommendedTier ? 'blue' : 'green'}
                    size="compact"
                  />
                  <span className="flex-1 truncate">{badge.actionLabel}</span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
            )}

            {/* Sign Out (consistent confirmation across all surfaces) */}
            <div className="mt-1.5 pt-1.5 border-t border-black/[0.06] dark:border-white/10">
              <AnimatePresence mode="wait" initial={false}>
                {confirmLogout ? (
                  <motion.div
                    key="confirm-logout"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.14, ease: SMOOTH_EASE }}
                    className="rounded-xl bg-[#FFF5F5] dark:bg-[#2C1A1A]/90 border border-[#FF3B30]/20 p-2.5 space-y-2"
                  >
                    <p className="text-[12.5px] font-semibold text-[#1C1C1E] dark:text-white px-0.5">
                      Sign out of Linkos?
                    </p>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmLogout(false)}
                        className="flex-1 h-8 rounded-lg bg-white dark:bg-white/10 border border-black/[0.08] dark:border-white/15 text-[12px] font-semibold text-[#1C1C1E] dark:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleConfirmSignOut}
                        className="flex-1 h-8 rounded-lg bg-[#FF3B30] hover:bg-[#e0332a] text-[12px] font-semibold text-white cursor-pointer"
                      >
                        Sign Out
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.button
                    key="logout-btn"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.12 }}
                    type="button"
                    role="menuitem"
                    onClick={handleLogoutClick}
                    className="ios-nav-item w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13.5px] font-medium text-[#FF3B30] hover:bg-[#FF3B30]/10 transition-colors text-left cursor-pointer"
                  >
                    <IosIcon icon={LogOut} color="red" size="compact" />
                    <span className="flex-1">Sign Out</span>
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
