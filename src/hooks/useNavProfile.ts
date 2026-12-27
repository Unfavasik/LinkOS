import { useMemo } from 'react';
import useSWR from 'swr';
import { StorageService, type ActiveUser } from '../lib/storage';
import { fetchMyWebsites } from '../lib/websites';
import type { NavViewerRole } from '../lib/navigationFlow';
import type { Profile } from '../types';

export function navProfileKey(userId: string | undefined | null): readonly [string, string] | null {
  return userId ? (['nav-profile', userId] as const) : null;
}

/**
 * Shared SWR-backed profile reader for navigation chrome (PublicNavbar,
 * AuthNavButtons, MenuDrawer, DashboardLayout) so avatar, name, handle, and
 * plan badge stay synchronized without duplicate Supabase fetches.
 */
export function useNavProfile(user: ActiveUser | null): Profile | null {
  const cached = user ? StorageService.findLocalProfile(user) : null;
  const { data } = useSWR(
    navProfileKey(user?.id),
    async () => {
      const remote = await StorageService.getCurrentUserProfile();
      return remote ?? null;
    },
    {
      fallbackData: cached ?? undefined,
      revalidateOnFocus: false,
      dedupingInterval: 15_000,
    },
  );
  if (!user) return null;
  return data ?? cached ?? null;
}

/**
 * Shared SWR-backed count of plan-paused websites for signed-in members.
 * Returns 0 for guests and admins without firing a network request.
 */
export function usePausedWebsiteCount(role: NavViewerRole): number {
  const { data: myWebsites = [] } = useSWR(
    role === 'member' ? 'my-websites' : null,
    fetchMyWebsites,
    {
      revalidateOnFocus: false,
      dedupingInterval: 15_000,
    },
  );
  return useMemo(
    () => (role === 'member' ? myWebsites.filter((w) => w.plan_paused).length : 0),
    [myWebsites, role],
  );
}
