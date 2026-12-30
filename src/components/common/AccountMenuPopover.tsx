import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import {
  LayoutDashboard,
  Globe,
  Plus,
  Package,
  UserCog,
  Settings,
  Share2,
  Copy,
  Check,
  Home,
  ShieldCheck,
  ChevronDown,
  Users,
  CreditCard,
  Headset,
  Bell,
  Sun,
  Moon,
  Monitor,
  X,
} from 'lucide-react';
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
import { useAppTheme, type AppThemePreference } from '../../lib/appTheme';
import type { Profile } from '../../types';

const SHEET_SPRING = { type: 'spring' as const, stiffness: 390, damping: 36, mass: 0.85 };
const BACKDROP_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const THEME_PILL_SPRING = { type: 'spring' as const, stiffness: 460, damping: 32, mass: 0.6 };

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

const ACCOUNT_ITEM_ICONS: Record<string, React.ElementType> = {
  'admin-center': ShieldCheck,
  'admin-users': Users,
  'admin-plans': CreditCard,
  'admin-support': Headset,
  'visit-public': Home,
  dashboard: LayoutDashboard,
  websites: Globe,
  'new-website': Plus,
  notifications: Bell,
  products: Package,
  profile: UserCog,
  settings: Settings,
  share: Share2,
};

const THEME_OPTIONS: ReadonlyArray<{
  id: AppThemePreference;
  label: string;
  icon: React.ElementType;
}> = [
  { id: 'light', label: 'Light mode', icon: Sun },
  { id: 'dark', label: 'Dark mode', icon: Moon },
  { id: 'system', label: 'System theme', icon: Monitor },
];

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
  const triggerRef = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { preference, setTheme } = useAppTheme();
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
    if (!open) {
      setConfirmLogout(false);
      return undefined;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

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

  const settingsPath = role === 'admin' ? '/admin/settings' : '/dashboard/settings';
  const profilePath = role === 'admin' ? '/admin' : '/dashboard/profile';
  const planSubtitle =
    role === 'admin'
      ? roleSubtitle || 'Admin'
      : lifecycle.effectivePlan === 'free'
        ? 'Personal'
        : `${planDisplayName(lifecycle.effectivePlan)} plan`;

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
    if (role === 'admin') {
      navigate('/admin');
      return;
    }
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

  const primaryCtaLabel =
    role === 'admin'
      ? 'Admin Panel'
      : lifecycle.status === 'expired' || pausedWebsiteCount > 0
        ? 'Renew Plan'
        : badge.recommendedTier
          ? 'Upgrade'
          : 'Manage Plan';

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

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 90 || info.velocity.y > 500) {
      setOpen(false);
    }
  };

  // Keep Account Settings in top gear button & Edit Profile in profile row;
  // show clean navigation actions inside the vertical list.
  const drawerItems = menuItems.filter((item) => item.id !== 'settings');

  const drawerPortal =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {open && (
              <div
                className="fixed inset-0 z-[110] flex items-end justify-center sm:p-5"
                role="dialog"
                aria-modal="true"
                aria-label={menuAriaLabel ?? 'Account menu'}
                data-testid={`account-menu-popover-${surface}`}
              >
                {/* Dimmed backdrop */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22, ease: BACKDROP_EASE }}
                  onClick={() => setOpen(false)}
                  className="absolute inset-0 bg-black/50 dark:bg-black/65 backdrop-blur-[2px]"
                />

                {/* Bottom sheet drawer */}
                <motion.div
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={SHEET_SPRING}
                  drag="y"
                  dragConstraints={{ top: 0, bottom: 0 }}
                  dragElastic={{ top: 0, bottom: 0.45 }}
                  onDragEnd={handleDragEnd}
                  className="relative z-10 w-full sm:max-w-[420px] max-h-[90svh] overflow-y-auto rounded-t-[26px] sm:rounded-[26px] bg-white dark:bg-[#141416] shadow-[0_0_0_1px_rgba(16,21,36,0.08),0_-16px_48px_rgba(17,27,51,0.16)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_-18px_60px_rgba(0,0,0,0.72)] touch-pan-y"
                >
                  <div className="px-5 pt-5 pb-[max(1.1rem,env(safe-area-inset-bottom))]">
                    {/* Header: Account + Circular Close */}
                    <div className="flex items-center justify-between mb-5">
                      <h2 className="d21-display text-[19px] font-semibold tracking-[-0.025em] text-[#17181c] dark:text-white leading-none">
                        Account
                      </h2>
                      <button
                        type="button"
                        onClick={() => setOpen(false)}
                        aria-label="Close account menu"
                        className="w-9 h-9 rounded-full bg-[#f7f8fa] dark:bg-white/[0.09] hover:bg-[#edf0f4] dark:hover:bg-white/[0.15] active:scale-95 shadow-[0_0_0_1px_rgba(16,21,36,0.07)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)] flex items-center justify-center text-[#17181c] dark:text-[#e5e5ea] transition-[background-color,transform] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b8cf2]/60"
                      >
                        <X className="w-[17px] h-[17px]" strokeWidth={1.9} aria-hidden="true" />
                      </button>
                    </div>

                    {/* Profile Row + Gear Settings Icon */}
                    <div className="flex items-center gap-3.5 mb-3.5">
                      {onEditProfile ? (
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic('selection');
                            setOpen(false);
                            onEditProfile();
                          }}
                          className="flex items-center gap-3.5 min-w-0 flex-1 rounded-2xl -mx-1.5 px-1.5 py-1 hover:bg-[#f7f8fa] dark:hover:bg-white/[0.05] transition-colors text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b8cf2]/50"
                        >
                          <img
                            src={avatarSrc}
                            alt={displayName}
                            className="w-11 h-11 rounded-full object-cover ring-1 ring-[#101524]/[0.08] dark:ring-white/[0.14] shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="d21-display text-[15.5px] font-semibold tracking-[-0.02em] text-[#17181c] dark:text-white truncate leading-tight">
                              {displayName}
                            </p>
                            <p className="text-[13px] text-[#646b78] dark:text-[#8e8e93] truncate mt-0.5 leading-tight">
                              {username ? `@${username} · ` : ''}
                              {planSubtitle}
                            </p>
                          </div>
                        </button>
                      ) : (
                        <Link
                          to={profilePath}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-3.5 min-w-0 flex-1 rounded-2xl -mx-1.5 px-1.5 py-1 hover:bg-[#f7f8fa] dark:hover:bg-white/[0.05] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b8cf2]/50"
                        >
                          <img
                            src={avatarSrc}
                            alt={displayName}
                            className="w-11 h-11 rounded-full object-cover ring-1 ring-[#101524]/[0.08] dark:ring-white/[0.14] shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="d21-display text-[15.5px] font-semibold tracking-[-0.02em] text-[#17181c] dark:text-white truncate leading-tight">
                              {displayName}
                            </p>
                            <p className="text-[13px] text-[#646b78] dark:text-[#8e8e93] truncate mt-0.5 leading-tight">
                              {username ? `@${username} · ` : ''}
                              {planSubtitle}
                            </p>
                          </div>
                        </Link>
                      )}

                      <Link
                        to={settingsPath}
                        onClick={() => setOpen(false)}
                        aria-label="Account settings"
                        className="w-9 h-9 rounded-full hover:bg-[#f7f8fa] dark:hover:bg-white/[0.08] active:scale-95 flex items-center justify-center text-[#646b78] dark:text-[#a1a1aa] hover:text-[#17181c] dark:hover:text-white transition-[background-color,color,transform] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b8cf2]/50"
                      >
                        <Settings className="w-[19px] h-[19px]" strokeWidth={1.75} aria-hidden="true" />
                      </Link>
                    </div>

                    {/* Compact Live URL Copy Strip */}
                    {role === 'member' && username && (
                      <div className="mb-3.5 flex items-center justify-between gap-2 rounded-2xl bg-[#f7f8fa] dark:bg-white/[0.05] px-3.5 py-2 shadow-[inset_0_0_0_1px_rgba(16,21,36,0.05)] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
                        <span className="font-mono text-[12px] font-medium text-[#646b78] dark:text-[#98989D] truncate">
                          {displaySlugUrl(username)}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopy}
                          className="inline-flex items-center gap-1 rounded-full bg-white dark:bg-white/[0.09] hover:bg-[#edf0f4] dark:hover:bg-white/[0.15] px-2.5 h-7 text-[11.5px] font-semibold text-[#007AFF] dark:text-[#0A84FF] shadow-[0_1px_2px_rgba(0,0,0,0.05)] shrink-0 cursor-pointer active:scale-95 transition-[background-color,transform]"
                        >
                          {copied ? (
                            <>
                              <Check className="w-3 h-3 text-[#30D158]" />
                              <span className="text-[#15803D] dark:text-[#30D158]">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    {/* Optional Admin Controls Slot */}
                    {adminControlsSlot && (
                      <div className="mb-3.5 rounded-2xl bg-[#f7f8fa] dark:bg-white/[0.05] p-1.5">
                        {adminControlsSlot}
                      </div>
                    )}

                    {/* Primary Full-Width Blue Pill CTA */}
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('selection');
                        handlePlanAction();
                      }}
                      className="d21-btn-primary w-full h-11 rounded-full active:scale-[0.985] text-white text-[14.5px] font-semibold tracking-[-0.01em] cursor-pointer mb-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b8cf2] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#141416]"
                    >
                      <span className="relative z-10">{primaryCtaLabel}</span>
                    </button>

                    {/* Clean Vertical Action List */}
                    <nav aria-label="Account actions" className="space-y-0.5 -mx-2">
                      {drawerItems.map((item) => {
                        const Icon = ACCOUNT_ITEM_ICONS[item.id] || LayoutDashboard;
                        if (item.action === 'share' && onShare) {
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                triggerHaptic('selection');
                                setOpen(false);
                                onShare();
                              }}
                              className="w-full flex items-center gap-3.5 px-2.5 py-[10.5px] rounded-xl text-[15px] font-medium tracking-[-0.012em] text-[#17181c] dark:text-[#f4f4f5] hover:bg-[#f7f8fa] dark:hover:bg-white/[0.06] active:bg-[#eff1f5] dark:active:bg-white/[0.09] transition-colors text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b8cf2]/50"
                            >
                              <span className="w-6 flex items-center justify-center shrink-0" aria-hidden="true">
                                <Icon className="w-[19px] h-[19px] text-[#3C3C43] dark:text-[#A1A1AA]" strokeWidth={1.75} />
                              </span>
                              <span className="truncate">{item.label}</span>
                            </button>
                          );
                        }

                        const showPausedBadge = item.id === 'websites' && pausedWebsiteCount > 0;
                        return (
                          <Link
                            key={item.id}
                            to={item.to}
                            onClick={() => {
                              triggerHaptic('selection');
                              setOpen(false);
                            }}
                            className="flex items-center gap-3.5 px-2.5 py-[10.5px] rounded-xl text-[15px] font-medium tracking-[-0.012em] text-[#17181c] dark:text-[#f4f4f5] hover:bg-[#f7f8fa] dark:hover:bg-white/[0.06] active:bg-[#eff1f5] dark:active:bg-white/[0.09] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b8cf2]/50"
                          >
                            <span className="w-6 flex items-center justify-center shrink-0" aria-hidden="true">
                              <Icon
                                className={`w-[19px] h-[19px] ${
                                  item.id === 'admin-center'
                                    ? 'text-[#0A84FF]'
                                    : 'text-[#3C3C43] dark:text-[#A1A1AA]'
                                }`}
                                strokeWidth={1.75}
                              />
                            </span>
                            <span className="flex-1 truncate">{item.label}</span>
                            {showPausedBadge && (
                              <span className="text-[11.5px] font-semibold text-[#FF9500] tabular-nums shrink-0">
                                {pausedWebsiteCount} paused
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </nav>

                    {/* Footer Divider: 3-Way Theme Toggle + Log out */}
                    <div className="mt-3 pt-3.5 border-t border-[#e5e8ed] dark:border-white/[0.08]">
                      {confirmLogout ? (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13.5px] font-semibold text-[#17181c] dark:text-white">
                            Sign out of Linkos?
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic('selection');
                                setConfirmLogout(false);
                              }}
                              className="h-8 rounded-full px-3.5 bg-[#f7f8fa] dark:bg-white/10 text-[12.5px] font-semibold text-[#17181c] dark:text-white cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                triggerHaptic('warning');
                                handleConfirmSignOut();
                              }}
                              className="h-8 rounded-full px-3.5 bg-[#FF3B30] hover:bg-[#e0332a] text-[12.5px] font-semibold text-white cursor-pointer"
                            >
                              Log out
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-3">
                          <div
                            role="group"
                            aria-label="Theme preference"
                            className="inline-flex items-center rounded-full bg-[#f7f8fa] dark:bg-white/[0.06] shadow-[inset_0_0_0_1px_rgba(16,21,36,0.06)] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] p-1 gap-0.5"
                          >
                            {THEME_OPTIONS.map((opt) => {
                              const Icon = opt.icon;
                              const active = preference === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  aria-pressed={active}
                                  aria-label={opt.label}
                                  title={opt.label}
                                  onClick={(e) => setTheme(opt.id, e)}
                                  className={`relative w-9 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b8cf2]/60 ${
                                    active
                                      ? 'text-[#17181c] dark:text-white'
                                      : 'text-[#646b78] dark:text-[#8e8e93] hover:text-[#17181c] dark:hover:text-[#e4e4e7]'
                                  }`}
                                >
                                  {active && (
                                    <motion.span
                                      layoutId="account-menu-drawer-theme-pill"
                                      transition={THEME_PILL_SPRING}
                                      aria-hidden="true"
                                      className="absolute inset-0 rounded-full bg-white dark:bg-white/[0.15] shadow-[0_1px_3px_rgba(17,27,51,0.12),0_0_0_1px_rgba(16,21,36,0.05)] dark:shadow-none dark:border dark:border-white/[0.08]"
                                    />
                                  )}
                                  <Icon className="relative z-10 w-[16px] h-[16px]" strokeWidth={1.85} aria-hidden="true" />
                                </button>
                              );
                            })}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic('selection');
                              handleLogoutClick();
                            }}
                            className="px-3 py-1.5 rounded-xl text-[14.5px] font-medium text-[#646b78] dark:text-[#a1a1aa] hover:text-[#FF3B30] dark:hover:text-[#FF6961] hover:bg-[#FF3B30]/[0.07] dark:hover:bg-[#FF453A]/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B30]/40"
                          >
                            Log out
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )
      : null;

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          triggerHaptic('selection');
          setOpen((prev) => !prev);
        }}
        aria-expanded={open}
        aria-haspopup="dialog"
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

      {drawerPortal}
    </div>
  );
};
