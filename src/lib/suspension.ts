export interface ModerationProfileLike {
  is_published?: boolean | null;
  is_suspended?: boolean | null;
}

export interface ModerationWebsiteLike {
  id: string;
  status?: 'draft' | 'live' | string | null;
  is_suspended?: boolean | null;
}

export interface BusinessModerationSummary {
  status: 'suspended' | 'partial_suspended' | 'live' | 'draft';
  scope: 'user' | 'site' | 'none';
  label: string;
  tone: 'red' | 'amber' | 'green' | 'slate';
  totalWebsites: number;
  suspendedWebsites: number;
  liveWebsites: number;
  draftWebsites: number;
}

export function isSiteEffectivelySuspended(
  site: Pick<ModerationWebsiteLike, 'is_suspended'>,
  profile?: Pick<ModerationProfileLike, 'is_suspended'> | null,
): boolean {
  return Boolean(site.is_suspended || profile?.is_suspended);
}

export function computeBusinessModerationSummary(
  profile: ModerationProfileLike,
  websites: ModerationWebsiteLike[],
): BusinessModerationSummary {
  const totalWebsites = websites.length;
  const suspendedWebsites = websites.filter((w) =>
    isSiteEffectivelySuspended(w, profile),
  ).length;
  const liveWebsites = websites.filter(
    (w) => !isSiteEffectivelySuspended(w, profile) && w.status === 'live',
  ).length;
  const draftWebsites = websites.filter(
    (w) => !isSiteEffectivelySuspended(w, profile) && w.status !== 'live',
  ).length;

  if (profile.is_suspended) {
    return {
      status: 'suspended',
      scope: 'user',
      label: 'User Suspended',
      tone: 'red',
      totalWebsites,
      suspendedWebsites,
      liveWebsites,
      draftWebsites,
    };
  }

  if (totalWebsites > 0 && suspendedWebsites === totalWebsites) {
    return {
      status: 'suspended',
      scope: 'site',
      label: 'Site Suspended',
      tone: 'red',
      totalWebsites,
      suspendedWebsites,
      liveWebsites,
      draftWebsites,
    };
  }

  if (suspendedWebsites > 0) {
    return {
      status: 'partial_suspended',
      scope: 'site',
      label: `${suspendedWebsites}/${totalWebsites} Sites Suspended`,
      tone: 'amber',
      totalWebsites,
      suspendedWebsites,
      liveWebsites,
      draftWebsites,
    };
  }

  if (profile.is_published || liveWebsites > 0) {
    return {
      status: 'live',
      scope: 'none',
      label: 'Live',
      tone: 'green',
      totalWebsites,
      suspendedWebsites,
      liveWebsites,
      draftWebsites,
    };
  }

  return {
    status: 'draft',
    scope: 'none',
    label: 'Draft',
    tone: 'slate',
    totalWebsites,
    suspendedWebsites,
    liveWebsites,
    draftWebsites,
  };
}

export interface AccountHeroStatus {
  status: 'live' | 'suspended';
  label: 'Live' | 'User Suspended';
  tone: 'green' | 'red';
}

/**
 * Account-level badge for the Admin User Detail hero card.
 * Shows "User Suspended" ONLY when the user's account itself is locked/suspended,
 * never merely because individual websites are suspended.
 */
export function computeAccountHeroStatus(
  profile?: Pick<ModerationProfileLike, 'is_suspended'> | null,
): AccountHeroStatus {
  if (profile?.is_suspended) {
    return { status: 'suspended', label: 'User Suspended', tone: 'red' };
  }
  return { status: 'live', label: 'Live', tone: 'green' };
}

/**
 * Counts websites that are individually suspended (`website.is_suspended === true`).
 */
export function countSuspendedWebsites(
  websites: Array<Pick<ModerationWebsiteLike, 'is_suspended'>>,
): number {
  return websites.filter((w) => Boolean(w.is_suspended)).length;
}

export function areAllWebsitesSelected(
  websites: Pick<ModerationWebsiteLike, 'id'>[],
  selectedIds: ReadonlySet<string> | string[],
): boolean {
  if (websites.length === 0) return false;
  const set = selectedIds instanceof Set ? selectedIds : new Set(selectedIds);
  return websites.every((w) => set.has(w.id));
}

export function toggleAllWebsitesSelection(
  websites: Pick<ModerationWebsiteLike, 'id'>[],
  selectedIds: ReadonlySet<string> | string[],
): string[] {
  if (websites.length === 0) return [];
  if (areAllWebsitesSelected(websites, selectedIds)) {
    return [];
  }
  return websites.map((w) => w.id);
}

export function toggleSingleWebsiteSelection(
  selectedIds: string[],
  websiteId: string,
): string[] {
  if (selectedIds.includes(websiteId)) {
    return selectedIds.filter((id) => id !== websiteId);
  }
  return [...selectedIds, websiteId];
}

export function partitionSelectedWebsitesByState(
  websites: ModerationWebsiteLike[],
  selectedIds: ReadonlySet<string> | string[],
): { toSuspendIds: string[]; toUnsuspendIds: string[] } {
  const set = selectedIds instanceof Set ? selectedIds : new Set(selectedIds);
  const toSuspendIds: string[] = [];
  const toUnsuspendIds: string[] = [];
  for (const site of websites) {
    if (!set.has(site.id)) continue;
    if (site.is_suspended) toUnsuspendIds.push(site.id);
    else toSuspendIds.push(site.id);
  }
  return { toSuspendIds, toUnsuspendIds };
}

export type AdminPlanId = 'pro' | 'starter' | 'free';

export interface AdminPlanVisualTheme {
  planId: AdminPlanId;
  label: 'Pro' | 'Starter' | 'Free';
  badgeTone: 'amber' | 'blue' | 'slate';
  cardClass: string;
  heroBannerClass: string;
  tableRowClass: string;
  avatarRingClass: string;
}

export function normalizeAdminPlanId(plan: string | null | undefined): AdminPlanId {
  const clean = (plan || 'free').trim().toLowerCase();
  if (clean === 'pro') return 'pro';
  if (clean === 'starter') return 'starter';
  return 'free';
}

export function getAdminPlanVisualTheme(plan: string | null | undefined): AdminPlanVisualTheme {
  const planId = normalizeAdminPlanId(plan);

  if (planId === 'pro') {
    return {
      planId: 'pro',
      label: 'Pro',
      badgeTone: 'amber',
      cardClass: 'admin-plan-card--pro border border-[#F59E0B]/50',
      heroBannerClass: 'admin-plan-hero--pro',
      tableRowClass: 'admin-plan-row--pro',
      avatarRingClass: 'ring-4 ring-[#FEF3C7] bg-[#F59E0B]',
    };
  }

  if (planId === 'starter') {
    return {
      planId: 'starter',
      label: 'Starter',
      badgeTone: 'blue',
      cardClass: 'admin-plan-card--starter border border-[#007AFF]/40',
      heroBannerClass: 'admin-plan-hero--starter',
      tableRowClass: 'admin-plan-row--starter',
      avatarRingClass: 'ring-4 ring-[#DBEAFE] bg-[#007AFF]',
    };
  }

  return {
    planId: 'free',
    label: 'Free',
    badgeTone: 'slate',
    cardClass: 'bg-white border border-[#E5E5EA] shadow-[0_1px_2px_rgba(0,0,0,0.03)]',
    heroBannerClass: 'bg-[#F2F2F7] border-b border-[#E5E5EA]',
    tableRowClass: 'bg-white hover:bg-[#F2F2F7]/60',
    avatarRingClass: 'ring-4 ring-white bg-[#8E8E93]',
  };
}

