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

  if (profile.is_suspended || (totalWebsites > 0 && suspendedWebsites === totalWebsites)) {
    return {
      status: 'suspended',
      label: 'Suspended',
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
      label: `${suspendedWebsites}/${totalWebsites} Suspended`,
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
    label: 'Draft',
    tone: 'slate',
    totalWebsites,
    suspendedWebsites,
    liveWebsites,
    draftWebsites,
  };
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
