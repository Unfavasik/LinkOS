import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, LayoutDashboard, ShieldCheck } from 'lucide-react';
import { StorageService, useActiveUser } from '../../lib/storage';
import { useIsAdmin } from '../../lib/adminAuth';
import { resolveNavRole, buildNavPlanBadge } from '../../lib/navigationFlow';
import { AccountMenuPopover } from './AccountMenuPopover';
import type { Profile } from '../../types';

/**
 * Unified Public Header Right-Side Controls:
 * - Guest: Log In + Create Free Page
 * - Member: Dashboard quick CTA (with expiry dot if needed) + interactive AccountMenuPopover
 * - Admin: Admin Panel CTA + interactive AccountMenuPopover
 */
export const AuthNavButtons: React.FC = () => {
  const user = useActiveUser();
  const isAdmin = useIsAdmin();
  const role = resolveNavRole(Boolean(user), isAdmin);
  const [profile, setProfile] = useState<Profile | null>(() =>
    user ? StorageService.findLocalProfile(user) : null,
  );

  useEffect(() => {
    if (!user) {
      setProfile(null);
      return;
    }
    let alive = true;
    const cached = StorageService.findLocalProfile(user);
    if (cached) setProfile(cached);
    StorageService.getCurrentUserProfile()
      .then((p) => {
        if (alive && p) setProfile(p);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [user?.id]);

  if (role === 'admin') {
    return (
      <div className="flex items-center gap-2 shrink-0">
        <Link
          to="/admin"
          className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#FF9500] hover:bg-[#e68600] px-3.5 py-2 text-[13.5px] font-semibold tracking-normal text-white transition-colors whitespace-nowrap shrink-0"
          aria-label="Admin Panel"
        >
          <ShieldCheck className="w-4 h-4 text-white" aria-hidden="true" />
          Admin Panel
        </Link>
        <AccountMenuPopover
          role="admin"
          surface="public"
          profile={profile}
          fallbackEmail={user?.email}
          fallbackUsername={user?.username}
        />
      </div>
    );
  }

  if (role === 'member') {
    const { badge } = buildNavPlanBadge(profile);
    return (
      <div className="flex items-center gap-2 shrink-0">
        <Link
          to="/dashboard"
          className="relative hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-3.5 py-2 text-[13.5px] font-semibold tracking-normal text-white transition-colors whitespace-nowrap shrink-0"
          aria-label="Open Dashboard"
        >
          <LayoutDashboard className="w-4 h-4 text-white" aria-hidden="true" />
          <span>Dashboard</span>
          {badge.needsAttention && (
            <span
              aria-hidden="true"
              className="w-2 h-2 rounded-full bg-[#FFD60A] ring-2 ring-[#007AFF]"
            />
          )}
        </Link>
        <AccountMenuPopover
          role="member"
          surface="public"
          profile={profile}
          fallbackEmail={user?.email}
          fallbackUsername={user?.username}
        />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 shrink-0">
      <Link
        to="/login"
        className="ios-glass-pill hidden sm:inline-flex !h-10 items-center !rounded-xl px-4 text-[14px] font-medium tracking-normal text-[#1C1C1E] whitespace-nowrap shrink-0"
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
