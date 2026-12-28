import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import {
  LayoutTemplate,
  MessageSquare,
  Monitor,
  Moon,
  PenTool,
  Plus,
  ScrollText,
  Settings,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { useAppTheme, type AppThemePreference } from '../../lib/appTheme';
import { buildNavPlanBadge, type NavViewerRole } from '../../lib/navigationFlow';
import { planDrawer } from '../../lib/planDrawerStore';
import { planDisplayName } from '../../lib/planLimits';
import { StorageService } from '../../lib/storage';
import type { Profile } from '../../types';

const SHEET_SPRING = { type: 'spring' as const, stiffness: 390, damping: 36, mass: 0.85 };
const BACKDROP_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const THEME_PILL_SPRING = { type: 'spring' as const, stiffness: 460, damping: 32, mass: 0.6 };

export interface AccountDrawerProps {
  open: boolean;
  onClose: () => void;
  role: NavViewerRole;
  profile: Profile | null;
  fallbackEmail?: string;
  fallbackUsername?: string;
  pausedWebsiteCount?: number;
  onRequestLogout?: () => void;
}

const PetalSparkIcon: React.FC = () => (
  <svg
    viewBox="0 0 24 24"
    className="w-[19px] h-[19px] shrink-0"
    aria-hidden="true"
  >
    <circle cx="12" cy="7.2" r="3.4" fill="#FF453A" />
    <circle cx="16.4" cy="10.2" r="3.4" fill="#FF9F0A" />
    <circle cx="14.7" cy="15.4" r="3.4" fill="#30D158" />
    <circle cx="9.3" cy="15.4" r="3.4" fill="#0A84FF" />
    <circle cx="7.6" cy="10.2" r="3.4" fill="#BF5AF2" />
    <circle cx="12" cy="12" r="2.1" fill="#FFD60A" />
  </svg>
);

const THEME_OPTIONS: ReadonlyArray<{
  id: AppThemePreference;
  label: string;
  icon: React.ElementType;
}> = [
  { id: 'light', label: 'Light mode', icon: Sun },
  { id: 'dark', label: 'Dark mode', icon: Moon },
  { id: 'system', label: 'System theme', icon: Monitor },
];

/**
 * Modern SaaS / 21st.dev-style bottom Account drawer opened from the navbar avatar.
 * Works seamlessly in both dark and light modes with Linkos navigation, plan upgrade CTA,
 * 3-way theme segmented toggle (light / dark / system), and sign-out action.
 */
export const AccountDrawer: React.FC<AccountDrawerProps> = ({
  open,
  onClose,
  role,
  profile,
  fallbackEmail,
  fallbackUsername,
  pausedWebsiteCount = 0,
  onRequestLogout,
}) => {
  const navigate = useNavigate();
  const { preference, resolved, setTheme, toggleTheme } = useAppTheme();
  const { lifecycle, badge } = buildNavPlanBadge(profile, pausedWebsiteCount);

  useEffect(() => {
    if (!open) return;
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

  const username = profile?.username?.trim() || fallbackUsername?.trim() || '';
  const email = profile?.email?.trim() || fallbackEmail?.trim() || '';
  const displayName =
    profile?.business_name?.trim() ||
    username ||
    (role === 'admin' ? 'Administrator' : 'My Account');
  const subtitle =
    role === 'admin'
      ? 'Admin'
      : lifecycle.effectivePlan === 'free'
        ? 'Personal'
        : `${planDisplayName(lifecycle.effectivePlan)} plan`;
  const avatarSrc = profile?.avatar_url?.trim() || '/images/default-avatar.png';
  const settingsPath = role === 'admin' ? '/admin/settings' : '/dashboard/settings';
  const profilePath = role === 'admin' ? '/admin' : '/dashboard/profile';

  const handlePrimaryCta = () => {
    onClose();
    if (role === 'admin') {
      navigate('/admin');
      return;
    }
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
        source: 'account-drawer',
      });
      return;
    }
    navigate('/dashboard/settings');
  };

  const primaryCtaLabel =
    role === 'admin'
      ? 'Admin Panel'
      : lifecycle.status === 'expired'
        ? 'Renew Plan'
        : badge.recommendedTier
          ? 'Upgrade'
          : 'Manage Plan';

  const handleSelectTheme = (
    next: AppThemePreference,
    e: React.MouseEvent<HTMLButtonElement>,
  ) => {
    if (next === 'system') {
      setTheme('system');
      return;
    }
    if (next !== resolved) {
      toggleTheme(e);
      return;
    }
    setTheme(next);
  };

  const handleLogoutClick = () => {
    onClose();
    if (onRequestLogout) {
      onRequestLogout();
      return;
    }
    StorageService.logout();
    navigate('/');
  };

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 90 || info.velocity.y > 500) {
      onClose();
    }
  };

  const actionItems =
    role === 'admin'
      ? [
          {
            label: 'Create website',
            to: '/dashboard/websites/new',
            icon: <Plus className="w-[19px] h-[19px] text-[#3C3C43] dark:text-[#A1A1AA] shrink-0" strokeWidth={1.8} />,
          },
          {
            label: 'Admin Panel',
            to: '/admin',
            icon: <ShieldCheck className="w-[19px] h-[19px] text-[#0A84FF] shrink-0" strokeWidth={1.8} />,
          },
          {
            label: 'Linkos Studio',
            to: '/studio',
            icon: <PenTool className="w-[19px] h-[19px] text-[#3C3C43] dark:text-[#A1A1AA] shrink-0" strokeWidth={1.75} />,
          },
          {
            label: 'Templates',
            to: '/templates',
            icon: <LayoutTemplate className="w-[19px] h-[19px] text-[#3C3C43] dark:text-[#A1A1AA] shrink-0" strokeWidth={1.75} />,
          },
          {
            label: 'Feedback',
            to: '/help/feedback',
            icon: <MessageSquare className="w-[19px] h-[19px] text-[#3C3C43] dark:text-[#A1A1AA] shrink-0" strokeWidth={1.75} />,
          },
          {
            label: "What's new",
            to: '/announcements',
            icon: <ScrollText className="w-[19px] h-[19px] text-[#3C3C43] dark:text-[#A1A1AA] shrink-0" strokeWidth={1.75} />,
          },
        ]
      : [
          {
            label: 'Create website',
            to: '/dashboard/websites/new',
            icon: <Plus className="w-[19px] h-[19px] text-[#3C3C43] dark:text-[#A1A1AA] shrink-0" strokeWidth={1.8} />,
          },
          {
            label: 'Dashboard',
            to: '/dashboard',
            icon: <PetalSparkIcon />,
          },
          {
            label: 'Linkos Studio',
            to: '/studio',
            icon: <PenTool className="w-[19px] h-[19px] text-[#3C3C43] dark:text-[#A1A1AA] shrink-0" strokeWidth={1.75} />,
          },
          {
            label: 'Templates',
            to: '/templates',
            icon: <LayoutTemplate className="w-[19px] h-[19px] text-[#3C3C43] dark:text-[#A1A1AA] shrink-0" strokeWidth={1.75} />,
          },
          {
            label: 'Feedback',
            to: '/help/feedback',
            icon: <MessageSquare className="w-[19px] h-[19px] text-[#3C3C43] dark:text-[#A1A1AA] shrink-0" strokeWidth={1.75} />,
          },
          {
            label: "What's new",
            to: '/announcements',
            icon: <ScrollText className="w-[19px] h-[19px] text-[#3C3C43] dark:text-[#A1A1AA] shrink-0" strokeWidth={1.75} />,
          },
        ];

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[110] flex items-end justify-center sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="account-drawer-title"
          data-testid="account-drawer"
        >
          {/* Dimmed backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: BACKDROP_EASE }}
            onClick={onClose}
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
            className="relative z-10 w-full sm:max-w-[420px] rounded-t-[26px] sm:rounded-[26px] bg-white dark:bg-[#141416] shadow-[0_0_0_1px_rgba(16,21,36,0.08),0_-16px_48px_rgba(17,27,51,0.16)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_-18px_60px_rgba(0,0,0,0.72)] overflow-hidden touch-pan-y"
          >
            <div className="px-5 pt-5 pb-[max(1.1rem,env(safe-area-inset-bottom))]">
              {/* Header: Account + Circular Close */}
              <div className="flex items-center justify-between mb-5">
                <h2
                  id="account-drawer-title"
                  className="d21-display text-[19px] font-semibold tracking-[-0.025em] text-[#17181c] dark:text-white leading-none"
                >
                  Account
                </h2>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close account drawer"
                  data-testid="account-drawer-close"
                  className="w-9 h-9 rounded-full bg-[#f7f8fa] dark:bg-white/[0.09] hover:bg-[#edf0f4] dark:hover:bg-white/[0.15] active:scale-95 shadow-[0_0_0_1px_rgba(16,21,36,0.07)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)] flex items-center justify-center text-[#17181c] dark:text-[#e5e5ea] transition-[background-color,transform] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b8cf2]/60"
                >
                  <X className="w-[17px] h-[17px]" strokeWidth={1.9} aria-hidden="true" />
                </button>
              </div>

              {/* Profile Row + Gear Settings Icon */}
              <div className="flex items-center gap-3.5 mb-4">
                <Link
                  to={profilePath}
                  onClick={onClose}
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
                      {subtitle}
                      {email ? <span className="sr-only"> ({email})</span> : null}
                    </p>
                  </div>
                </Link>
                <Link
                  to={settingsPath}
                  onClick={onClose}
                  aria-label="Account settings"
                  className="w-9 h-9 rounded-full hover:bg-[#f7f8fa] dark:hover:bg-white/[0.08] active:scale-95 flex items-center justify-center text-[#646b78] dark:text-[#a1a1aa] hover:text-[#17181c] dark:hover:text-white transition-[background-color,color,transform] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b8cf2]/50"
                >
                  <Settings className="w-[19px] h-[19px]" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              </div>

              {/* Primary Full-Width 21st Blue Pill CTA with subtle shimmer sweep */}
              <button
                type="button"
                onClick={handlePrimaryCta}
                className="d21-btn-primary w-full h-11 rounded-full active:scale-[0.985] text-white text-[14.5px] font-semibold tracking-[-0.01em] cursor-pointer mb-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b8cf2] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#141416]"
              >
                <span className="relative z-10">{primaryCtaLabel}</span>
              </button>

              {/* Clean Vertical Action List */}
              <nav aria-label="Account actions" className="space-y-0.5 -mx-2">
                {actionItems.map((item) => (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={onClose}
                    className="flex items-center gap-3.5 px-2.5 py-[11px] rounded-xl text-[15px] font-medium tracking-[-0.012em] text-[#17181c] dark:text-[#f4f4f5] hover:bg-[#f7f8fa] dark:hover:bg-white/[0.06] active:bg-[#eff1f5] dark:active:bg-white/[0.09] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b8cf2]/50"
                  >
                    <span className="w-6 flex items-center justify-center shrink-0" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </Link>
                ))}
              </nav>

              {/* Footer Divider: 3-Way Theme Toggle + Log out */}
              <div className="mt-3 pt-3.5 border-t border-[#e5e8ed] dark:border-white/[0.08] flex items-center justify-between gap-3">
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
                        onClick={(e) => handleSelectTheme(opt.id, e)}
                        className={`relative w-9 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b8cf2]/60 ${
                          active
                            ? 'text-[#17181c] dark:text-white'
                            : 'text-[#646b78] dark:text-[#8e8e93] hover:text-[#17181c] dark:hover:text-[#e4e4e7]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="account-drawer-theme-pill"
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
                  onClick={handleLogoutClick}
                  className="px-3 py-1.5 rounded-xl text-[14.5px] font-medium text-[#646b78] dark:text-[#a1a1aa] hover:text-[#FF3B30] dark:hover:text-[#FF6961] hover:bg-[#FF3B30]/[0.07] dark:hover:bg-[#FF453A]/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B30]/40"
                >
                  Log out
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
};
