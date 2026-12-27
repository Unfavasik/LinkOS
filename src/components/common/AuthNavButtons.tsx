import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useActiveUser } from '../../lib/storage';
import { useIsAdmin } from '../../lib/adminAuth';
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
 * - Signed-in Member / Admin (md+): single clean AccountMenuPopover pill
 *   (no duplicate Dashboard pill beside Avatar menu). On mobile (< md),
 *   PublicNavbar renders a single Avatar trigger opening the unified MenuDrawer.
 */
export const AuthNavButtons: React.FC<AuthNavButtonsProps> = ({
  pausedWebsiteCount: pausedWebsiteCountProp,
  onShare,
  onRequestLogout,
}) => {
  const user = useActiveUser();
  const isAdmin = useIsAdmin();
  const role = resolveNavRole(Boolean(user), isAdmin);
  const profile = useNavProfile(user);
  const fetchedPausedCount = usePausedWebsiteCount(role);
  const pausedWebsiteCount = pausedWebsiteCountProp ?? fetchedPausedCount;

  if (role === 'admin' || role === 'member') {
    return (
      <div className="hidden md:flex items-center shrink-0">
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
        className="ios-glass-pill inline-flex !h-9 sm:!h-10 items-center !rounded-xl px-3 sm:px-4 text-[13px] sm:text-[14px] font-medium tracking-normal text-[#1C1C1E] whitespace-nowrap shrink-0"
      >
        Log In
      </Link>
      <Link
        to="/signup"
        className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-4 py-2 text-[14px] font-semibold tracking-normal text-white transition-colors whitespace-nowrap shrink-0"
      >
        Create Free Page <ArrowRight className="w-4 h-4 text-white" aria-hidden="true" />
      </Link>
    </div>
  );
};
