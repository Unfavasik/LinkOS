import useSWR from 'swr';
import { StorageService, type ActiveUser } from '../lib/storage';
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
