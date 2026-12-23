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
} from 'lucide-react';
import { IosIcon } from './IosIcon';
import { StorageService } from '../../lib/storage';
import { displaySlugUrl, fullSlugUrl } from '../../lib/siteConfig';
import { buildNavPlanBadge, type NavSurface, type NavViewerRole } from '../../lib/navigationFlow';
import { planDrawer } from '../../lib/planDrawerStore';
import { planDisplayName } from '../../lib/planLimits';
import type { Profile } from '../../types';

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export interface AccountMenuPopoverProps {
  role: NavViewerRole;
  surface: NavSurface;
  profile: Profile | null;
  fallbackEmail?: string;
  fallbackUsername?: string;
  pausedWebsiteCount?: number;
  showLabel?: boolean;
  onShare?: () => void;
  onRequestLogout?: () => void;
}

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
  fallbackEmail,
  fallbackUsername,
  pausedWebsiteCount = 0,
  showLabel = false,
  onShare,
  onRequestLogout,
}) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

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
      if (e.key === 'Escape') setOpen(false);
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
  const avatarSrc = profile?.avatar_url?.trim() || '/images/default-avatar.png';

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
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Open account menu"
        data-testid={`account-menu-trigger-${surface}`}
        className={`group relative inline-flex items-center gap-2 rounded-full p-0.5 ${
          showLabel ? 'pr-3' : 'pr-2'
        } border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 ${
          open
            ? 'bg-white border-[#007AFF]/40 shadow-sm'
            : 'bg-white/85 border-white/95 hover:bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
        }`}
      >
        <span className="relative w-8 h-8 rounded-full overflow-hidden bg-[#007AFF]/10 shrink-0 ring-1 ring-black/[0.06]">
          <img
            src={avatarSrc}
            alt={`${displayName} avatar`}
            className="w-full h-full object-cover"
          />
          {badge.needsAttention && role === 'member' && (
            <span
              aria-hidden="true"
              className={`absolute top-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white ${
                badge.tone === 'red' ? 'bg-[#FF3B30]' : 'bg-[#FF9500]'
              }`}
            />
          )}
        </span>
        {showLabel && (
          <span className="hidden md:flex flex-col items-start leading-tight max-w-[116px]">
            <span className="text-[13px] font-semibold text-[#1C1C1E] truncate w-full text-left">
              {shortLabel}
            </span>
            <span
              className={`text-[10.5px] font-medium truncate ${
                role === 'admin'
                  ? 'text-[#B45309]'
                  : badge.needsAttention
                    ? badge.tone === 'red'
                      ? 'text-[#C8231B]'
                      : 'text-[#B45309]'
                    : 'text-[#6B7280]'
              }`}
            >
              {role === 'admin' ? 'Admin' : badge.label}
            </span>
          </span>
        )}
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#6B7280] transition-transform duration-200 ${
            open ? 'rotate-180 text-[#007AFF]' : 'group-hover:text-[#1C1C1E]'
          }`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.18, ease: SMOOTH_EASE }}
            role="menu"
            data-testid={`account-menu-popover-${surface}`}
            className="ios-glass-popover !bg-white/96 backdrop-blur-xl border border-black/[0.08] absolute right-0 top-full mt-2.5 w-72 rounded-2xl p-2 z-[90] shadow-[0_18px_44px_rgba(11,27,54,0.18)]"
          >
            {/* Identity Header */}
            <div className="flex items-center gap-3 px-2.5 py-2.5 rounded-xl bg-white/80 border border-black/[0.05]">
              <img
                src={avatarSrc}
                alt={displayName}
                className="w-10 h-10 rounded-full object-cover ring-1 ring-black/[0.08] shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-[#1C1C1E] truncate leading-tight">
                  {displayName}
                </p>
                <p className="text-[12px] text-[#6B7280] truncate mt-0.5">
                  {username ? `@${username}` : email || 'Signed in'}
                </p>
                <div className="mt-1.5 inline-flex items-center gap-1.5">
                  {role === 'admin' ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FF9500]/15 border border-[#FF9500]/30 px-2 py-0.5 text-[11px] font-semibold text-[#B45309]">
                      <ShieldCheck className="w-3 h-3" />
                      Admin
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

            {/* Quick Live URL copy bar for signed-in members */}
            {role === 'member' && username && (
              <div className="mt-2 flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[#F2F2F7]/90 border border-black/[0.04]">
                <span className="font-mono text-[11.5px] font-medium text-[#3C3C43] truncate">
                  {displaySlugUrl(username)}
                </span>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-[#007AFF] shadow-2xs shrink-0 cursor-pointer"
                >
                  {copied ? <Check className="w-3 h-3 text-[#34C759]" /> : <Copy className="w-3 h-3" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}

            {/* Context-Aware Primary Navigation */}
            <div className="mt-2 space-y-0.5">
              {role === 'admin' ? (
                <>
                  <Link
                    to="/admin"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13.5px] font-medium text-[#1C1C1E] hover:bg-white/85 transition-colors"
                  >
                    <IosIcon icon={ShieldCheck} color="orange" size="compact" />
                    <span className="flex-1">Admin Control Center</span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" />
                  </Link>
                  <Link
                    to="/admin/users"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13.5px] font-medium text-[#1C1C1E] hover:bg-white/85 transition-colors"
                  >
                    <IosIcon icon={Users} color="blue" size="compact" />
                    <span className="flex-1">Users & Accounts</span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" />
                  </Link>
                  <Link
                    to="/admin/plans"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13.5px] font-medium text-[#1C1C1E] hover:bg-white/85 transition-colors"
                  >
                    <IosIcon icon={CreditCard} color="green" size="compact" />
                    <span className="flex-1">Plans & Subscriptions</span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" />
                  </Link>
                </>
              ) : surface === 'public' ? (
                <>
                  <Link
                    to="/dashboard"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13.5px] font-semibold text-[#007AFF] bg-[#007AFF]/[0.06] hover:bg-[#007AFF]/10 transition-colors"
                  >
                    <IosIcon icon={LayoutDashboard} color="blue" size="compact" />
                    <span className="flex-1">Go to Dashboard</span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#007AFF]/70" />
                  </Link>
                  <Link
                    to="/dashboard/websites"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13.5px] font-medium text-[#1C1C1E] hover:bg-white/85 transition-colors"
                  >
                    <IosIcon icon={Globe} color="teal" size="compact" />
                    <span className="flex-1">My Websites</span>
                    {pausedWebsiteCount > 0 ? (
                      <span className="rounded-full bg-[#FF9500]/15 px-1.5 py-0.5 text-[10.5px] font-semibold text-[#B45309] tabular-nums">
                        {pausedWebsiteCount} paused
                      </span>
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" />
                    )}
                  </Link>
                  <Link
                    to="/dashboard/websites/new"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13.5px] font-medium text-[#1C1C1E] hover:bg-white/85 transition-colors"
                  >
                    <IosIcon icon={PlusCircle} color="green" size="compact" />
                    <span className="flex-1">Create New Website</span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" />
                  </Link>
                  <Link
                    to="/dashboard/products"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13.5px] font-medium text-[#1C1C1E] hover:bg-white/85 transition-colors"
                  >
                    <IosIcon icon={Package} color="orange" size="compact" />
                    <span className="flex-1">Products & Catalog</span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" />
                  </Link>
                  <Link
                    to="/dashboard/settings"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13.5px] font-medium text-[#1C1C1E] hover:bg-white/85 transition-colors"
                  >
                    <IosIcon icon={Settings} color="gray" size="compact" />
                    <span className="flex-1">Account Settings</span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" />
                  </Link>
                </>
              ) : (
                <>
                  {onShare && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setOpen(false);
                        onShare();
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13.5px] font-medium text-[#1C1C1E] hover:bg-white/85 transition-colors text-left cursor-pointer"
                    >
                      <IosIcon icon={Share2} color="blue" size="compact" />
                      <span className="flex-1">Share & QR Code</span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" />
                    </button>
                  )}
                  <Link
                    to="/dashboard/profile"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13.5px] font-medium text-[#1C1C1E] hover:bg-white/85 transition-colors"
                  >
                    <IosIcon icon={UserCog} color="indigo" size="compact" />
                    <span className="flex-1">Edit Profile</span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" />
                  </Link>
                  <Link
                    to="/dashboard/settings"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13.5px] font-medium text-[#1C1C1E] hover:bg-white/85 transition-colors"
                  >
                    <IosIcon icon={Settings} color="gray" size="compact" />
                    <span className="flex-1">Account Settings</span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" />
                  </Link>
                  <Link
                    to="/"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13.5px] font-medium text-[#1C1C1E] hover:bg-white/85 transition-colors"
                  >
                    <IosIcon icon={Home} color="teal" size="compact" />
                    <span className="flex-1">Visit Public Site</span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" />
                  </Link>
                </>
              )}
            </div>

            {/* Plan Upgrade / Renewal CTA for members */}
            {role === 'member' && (
              <div className="mt-2 pt-2 border-t border-black/[0.06]">
                <button
                  type="button"
                  role="menuitem"
                  onClick={handlePlanAction}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13.5px] font-semibold transition-colors text-left cursor-pointer ${
                    badge.needsAttention
                      ? 'bg-[#FF9500]/12 text-[#B45309] hover:bg-[#FF9500]/18'
                      : badge.recommendedTier
                        ? 'bg-[#007AFF]/10 text-[#007AFF] hover:bg-[#007AFF]/15'
                        : 'text-[#1C1C1E] hover:bg-white/85'
                  }`}
                >
                  <IosIcon
                    icon={Sparkles}
                    color={badge.needsAttention ? 'orange' : badge.recommendedTier ? 'blue' : 'green'}
                    size="compact"
                  />
                  <span className="flex-1 truncate">{badge.actionLabel}</span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                </button>
              </div>
            )}

            {/* Sign Out (consistent confirmation across all surfaces) */}
            <div className="mt-1.5 pt-1.5 border-t border-black/[0.06]">
              {confirmLogout ? (
                <div className="rounded-xl bg-[#FFF5F5] border border-[#FF3B30]/20 p-2.5 space-y-2">
                  <p className="text-[12.5px] font-semibold text-[#1C1C1E] px-0.5">
                    Sign out of Linkos?
                  </p>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConfirmLogout(false)}
                      className="flex-1 h-8 rounded-lg bg-white border border-black/[0.08] text-[12px] font-semibold text-[#1C1C1E] cursor-pointer"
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
                </div>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogoutClick}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13.5px] font-medium text-[#FF3B30] hover:bg-[#FF3B30]/10 transition-colors text-left cursor-pointer"
                >
                  <IosIcon icon={LogOut} color="red" size="compact" />
                  <span className="flex-1">Sign Out</span>
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
