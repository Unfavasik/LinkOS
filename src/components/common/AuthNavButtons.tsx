import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Bell, Moon, Plus, Sun } from 'lucide-react';
import { useActiveUser } from '../../lib/storage';
import { useIsAdmin } from '../../lib/adminAuth';
import { useAppTheme } from '../../lib/appTheme';
import { useUserNotifications } from '../../lib/userNotifications';
import { resolveNavRole } from '../../lib/navigationFlow';
import { useNavProfile, usePausedWebsiteCount } from '../../hooks/useNavProfile';
import { AccountMenuPopover } from './AccountMenuPopover';

export interface AuthNavButtonsProps {
  pausedWebsiteCount?: number;
  onShare?: () => void;
  onRequestLogout?: () => void;
}

/**
 * Unified Public Header Right-Side Controls:
 * - Guest: Log In (visible on mobile & desktop) + Create Free Page (sm+)
 * - Signed-in Member (md+): unified utility cluster (+ New Site, Theme toggle, Notifications bell, AccountMenuPopover)
 * - Signed-in Admin (md+): Theme toggle + AccountMenuPopover
 *   On mobile (< md), PublicNavbar renders a single Avatar trigger opening the unified MenuDrawer.
 */
export const AuthNavButtons: React.FC<AuthNavButtonsProps> = ({
  pausedWebsiteCount: pausedWebsiteCountProp,
  onShare,
  onRequestLogout,
}) => {
  const navigate = useNavigate();
  const user = useActiveUser();
  const isAdmin = useIsAdmin();
  const role = resolveNavRole(Boolean(user), isAdmin);
  const profile = useNavProfile(user);
  const fetchedPausedCount = usePausedWebsiteCount(role);
  const pausedWebsiteCount = pausedWebsiteCountProp ?? fetchedPausedCount;
  const { isDark, toggleTheme } = useAppTheme();
  const { unread: notifUnread } = useUserNotifications();

  if (role === 'admin' || role === 'member') {
    return (
      <div className="hidden md:flex items-center gap-1.5 sm:gap-2 shrink-0">
        {role === 'member' && (
          <>
            <Link
              to="/dashboard/websites/new"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[13px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
            >
              <Plus className="w-4 h-4 text-white" aria-hidden="true" />
              <span>New Site</span>
            </Link>

            <button
              type="button"
              aria-label="Notifications"
              onClick={() => navigate('/dashboard/notifications')}
              className="relative w-9 h-9 rounded-xl border border-white/85 dark:border-white/15 bg-white/70 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 flex items-center justify-center text-[#3C3C43] dark:text-[#E5E5EA] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
            >
              <Bell className="w-[18px] h-[18px]" aria-hidden="true" />
              {notifUnread > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#FF3B30] text-[10px] font-semibold text-white flex items-center justify-center tabular-nums ring-2 ring-white">
                  {notifUnread > 9 ? '9+' : notifUnread}
                </span>
              )}
            </button>
          </>
        )}

        <button
          type="button"
          onClick={toggleTheme}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="w-9 h-9 rounded-xl border border-white/85 dark:border-white/15 bg-white/70 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 flex items-center justify-center text-[#3C3C43] dark:text-[#E5E5EA] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
        >
          {isDark ? <Sun className="w-[18px] h-[18px]" aria-hidden="true" /> : <Moon className="w-[18px] h-[18px]" aria-hidden="true" />}
        </button>

        <AccountMenuPopover
          role={role}
          surface="public"
          profile={profile}
          fallbackEmail={user?.email}
          fallbackUsername={user?.username}
          pausedWebsiteCount={pausedWebsiteCount}
          onShare={onShare}
          onRequestLogout={onRequestLogout}
          showLabel
        />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 shrink-0">
      <Link
        to="/login"
        className="ios-glass-pill inline-flex !h-9 sm:!h-10 items-center !rounded-xl px-3 sm:px-4 text-[13px] sm:text-[14px] font-medium tracking-normal text-[#1C1C1E] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
      >
        Log In
      </Link>
      <Link
        to="/signup"
        className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-4 py-2 text-[14px] font-semibold tracking-normal text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
      >
        Create Free Page <ArrowRight className="w-4 h-4 text-white" aria-hidden="true" />
      </Link>
    </div>
  );
};
