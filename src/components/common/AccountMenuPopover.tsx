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
import { resolveAvatarUrl } from '../../lib/avatars';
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
import { triggerHaptic } from '../../lib/haptics';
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
  const avatarSrc = resolveAvatarUrl(
    avatarUrl?.trim() || profile?.avatar_url,
    profile?.user_id || email || username || displayName,
  );

  const handleCopy = () => {
    if (!username) return;
    navigator.clipboard.writeText(fullSlugUrl(username));
    triggerHaptic('success');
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
        onClick={() => {
          triggerHaptic('selection');
          setOpen((prev) => !prev);
        }}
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
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 5, scale: 0.96 }}
            transition={{ duration: 0.18, ease: SMOOTH_EASE }}
            role="menu"
            aria-label={menuAriaLabel}
            data-testid={`account-menu-popover-${surface}`}
            className="d21-settings-card origin-top-right bg-[#f7f8fa] dark:bg-[#0b0b0e] border border-[#e5e8ed] dark:border-white/[0.1] absolute right-0 top-full mt-2.5 w-[296px] rounded-[20px] p-2.5 space-y-2 z-[90] shadow-[0_20px_48px_rgba(16,21,36,0.18)]"
          >
            {/* Identity + Live URL Grouped Card */}
            <div className="d21-settings-card rounded-[16px] bg-white dark:bg-[#141416] overflow-hidden">
              <div className="relative flex items-center gap-3 px-3.5 py-3 last:[&>.d21-row-sep]:hidden">
                <img
                  src={avatarSrc}
                  alt={displayName}
                  className="w-10 h-10 rounded-full object-cover ring-1 ring-black/[0.08] dark:ring-white/15 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[14.5px] font-semibold tracking-[-0.012em] text-[#17181c] dark:text-white truncate leading-tight">
                    {displayName}
                  </p>
                  <p className="text-[12px] text-[#646b78] dark:text-[#8e8e93] truncate mt-0.5 flex items-center gap-1.5">
                    <span>{username ? `@${username}` : email || 'Signed in'}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-medium capitalize ${
                        role === 'admin'
                          ? 'text-[#FF9500]'
                          : badge.needsAttention
                            ? 'text-[#FF9500]'
                            : 'text-[#007AFF] dark:text-[#0A84FF]'
                      }`}
                    >
                      {role === 'admin' ? (roleSubtitle || 'Admin') : badge.label}
                    </span>
                  </p>
                </div>
                {role === 'member' && username && (
                  <span
                    aria-hidden="true"
                    className="d21-row-sep pointer-events-none absolute bottom-0 right-0 left-[64px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
                  />
                )}
              </div>

              {role === 'member' && username && (
                <div className="flex items-center justify-between gap-2 px-3.5 py-2">
                  <span className="font-mono text-[11.5px] font-medium text-[#646b78] dark:text-[#8e8e93] truncate">
                    {displaySlugUrl(username)}
                  </span>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#f7f8fa] dark:bg-white/[0.08] hover:bg-[#ebedf2] dark:hover:bg-white/[0.14] px-2.5 h-7 text-[11.5px] font-semibold text-[#007AFF] dark:text-[#0A84FF] shrink-0 cursor-pointer active:scale-95 transition-[background-color,transform]"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {copied ? (
                        <motion.span
                          key="copied"
                          initial={{ scale: 0.7, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.7, opacity: 0 }}
                          transition={{ duration: 0.12 }}
                          className="inline-flex items-center gap-1 text-[#15803D] dark:text-[#30D158]"
                        >
                          <Check className="w-3 h-3" />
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
            </div>

            {/* Optional Admin Controls Slot */}
            {adminControlsSlot && (
              <div className="d21-settings-card rounded-[16px] bg-white dark:bg-[#141416] p-1.5">
                {adminControlsSlot}
              </div>
            )}

            {/* Primary Navigation Group */}
            <div className="d21-settings-card rounded-[16px] bg-white dark:bg-[#141416] overflow-hidden">
              {onEditProfile && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    triggerHaptic('selection');
                    setOpen(false);
                    onEditProfile();
                  }}
                  className="group relative w-full flex items-center gap-2.5 px-3.5 py-2.5 last:[&>.d21-row-sep]:hidden text-[14px] font-medium text-[#17181c] dark:text-[#f4f4f5] hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045] transition-colors text-left cursor-pointer"
                >
                  <IosIcon icon={UserCog} color="blue" size="compact" />
                  <span className="flex-1">Edit Profile</span>
                  <ChevronRight className="w-4 h-4 text-[#9aa1ad] dark:text-[#52525b] group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                  <span
                    aria-hidden="true"
                    className="d21-row-sep pointer-events-none absolute bottom-0 right-0 left-[52px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
                  />
                </button>
              )}
              {menuItems.map((item) => {
                const meta = ACCOUNT_ITEM_META[item.id] || { icon: LayoutDashboard, color: 'blue' as IosIconColor };
                const sep = (
                  <span
                    aria-hidden="true"
                    className="d21-row-sep pointer-events-none absolute bottom-0 right-0 left-[52px] h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
                  />
                );
                if (item.action === 'share' && onShare) {
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        triggerHaptic('selection');
                        setOpen(false);
                        onShare();
                      }}
                      className="group relative w-full flex items-center gap-2.5 px-3.5 py-2.5 last:[&>.d21-row-sep]:hidden text-[14px] font-medium text-[#17181c] dark:text-[#f4f4f5] hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045] transition-colors text-left cursor-pointer"
                    >
                      <IosIcon icon={meta.icon} color={meta.color} size="compact" />
                      <span className="flex-1">{item.label}</span>
                      <ChevronRight className="w-4 h-4 text-[#9aa1ad] dark:text-[#52525b] group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                      {sep}
                    </button>
                  );
                }
                const showPausedBadge = item.id === 'websites' && pausedWebsiteCount > 0;
                return (
                  <Link
                    key={item.id}
                    to={item.to}
                    role="menuitem"
                    onClick={() => {
                      triggerHaptic('selection');
                      setOpen(false);
                    }}
                    className={`group relative flex items-center gap-2.5 px-3.5 py-2.5 last:[&>.d21-row-sep]:hidden text-[14px] transition-colors ${
                      item.highlight
                        ? 'font-semibold text-[#007AFF] dark:text-[#0A84FF] bg-[#007AFF]/[0.06] dark:bg-[#0A84FF]/[0.14] hover:bg-[#007AFF]/[0.1] dark:hover:bg-[#0A84FF]/[0.2]'
                        : 'font-medium text-[#17181c] dark:text-[#f4f4f5] hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045]'
                    }`}
                  >
                    <IosIcon icon={meta.icon} color={meta.color} size="compact" />
                    <span className="flex-1 truncate">{item.label}</span>
                    {showPausedBadge ? (
                      <span className="text-[11.5px] font-semibold text-[#FF9500] tabular-nums shrink-0">
                        {pausedWebsiteCount} paused
                      </span>
                    ) : (
                      <ChevronRight
                        className={`w-4 h-4 transition-transform group-hover:translate-x-0.5 ${
                          item.highlight
                            ? 'text-[#007AFF] dark:text-[#0A84FF]'
                            : 'text-[#9aa1ad] dark:text-[#52525b]'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    {sep}
                  </Link>
                );
              })}
            </div>

            {/* Plan Action Group */}
            {role === 'member' && (
              <div className="d21-settings-card rounded-[16px] bg-white dark:bg-[#141416] overflow-hidden">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    triggerHaptic('selection');
                    handlePlanAction();
                  }}
                  className={`group w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[14px] font-semibold transition-colors text-left cursor-pointer ${
                    badge.needsAttention
                      ? 'text-[#B45309] dark:text-[#FFB845] hover:bg-[#FF9500]/[0.08]'
                      : badge.recommendedTier
                        ? 'text-[#007AFF] dark:text-[#0A84FF] hover:bg-[#007AFF]/[0.06]'
                        : 'text-[#17181c] dark:text-[#f4f4f5] hover:bg-[#f7f8fa] dark:hover:bg-white/[0.045]'
                  }`}
                >
                  <IosIcon
                    icon={Sparkles}
                    color={badge.needsAttention ? 'orange' : badge.recommendedTier ? 'blue' : 'green'}
                    size="compact"
                  />
                  <span className="flex-1 truncate">{badge.actionLabel}</span>
                  <ChevronRight className="w-4 h-4 opacity-60 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Sign Out Group */}
            <div className="d21-settings-card rounded-[16px] bg-white dark:bg-[#141416] overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                {confirmLogout ? (
                  <motion.div
                    key="confirm-logout"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.14, ease: SMOOTH_EASE }}
                    className="p-3 space-y-2"
                  >
                    <p className="text-[12.5px] font-semibold text-[#17181c] dark:text-white px-0.5">
                      Sign out of Linkos?
                    </p>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('selection');
                          setConfirmLogout(false);
                        }}
                        className="flex-1 h-8 rounded-lg bg-[#f7f8fa] dark:bg-white/10 text-[12px] font-semibold text-[#17181c] dark:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          triggerHaptic('warning');
                          handleConfirmSignOut();
                        }}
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
                    onClick={() => {
                      triggerHaptic('selection');
                      handleLogoutClick();
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[14px] font-medium text-[#FF3B30] hover:bg-[#FF3B30]/[0.07] transition-colors text-left cursor-pointer"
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
