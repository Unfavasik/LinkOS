import { mutate } from 'swr';

export const CACHE_KEYS = {
  systemMaintenance: 'system-maintenance',
  systemFeatureFlags: 'system-feature-flags',
  publicPlanCatalog: 'public-plan-catalog',
  adminPlanCatalog: 'admin-plan-catalog',
  templateOverrides: 'template-overrides',
  adminTemplates: 'admin-templates',
  publishedGuides: 'published-guides',
  adminGuides: 'admin-guides',
  aboutTeam: 'about-team',
  adminAboutTeam: 'admin-about-team',
  dashboardAnnouncements: 'dashboard-announcements',
  myWebsites: 'my-websites',
  adminStats: 'admin-stats',
} as const;

export function myWebsitesKey(userId?: string | null): readonly [string, string] | string {
  return userId ? (['my-websites', userId] as const) : 'my-websites';
}

export async function invalidatePublicCatalogCaches(): Promise<void> {
  await Promise.allSettled([
    mutate(CACHE_KEYS.publicPlanCatalog),
    mutate(CACHE_KEYS.adminPlanCatalog),
    mutate(CACHE_KEYS.templateOverrides),
    mutate(CACHE_KEYS.adminTemplates),
    mutate(CACHE_KEYS.publishedGuides),
    mutate(CACHE_KEYS.adminGuides),
    mutate(CACHE_KEYS.aboutTeam),
    mutate(CACHE_KEYS.adminAboutTeam),
  ]);
}

export async function invalidateSystemSettingsCaches(): Promise<void> {
  await Promise.allSettled([
    mutate(CACHE_KEYS.systemMaintenance),
    mutate(CACHE_KEYS.systemFeatureFlags),
  ]);
}

export async function invalidateWebsiteCaches(): Promise<void> {
  await Promise.allSettled([
    mutate(
      (key) =>
        key === CACHE_KEYS.myWebsites ||
        (Array.isArray(key) && (key[0] === 'my-websites' || key[0] === 'public-slug' || key[0] === 'public-domain' || key[0] === 'website-analytics')),
    ),
  ]);
}

export async function invalidateUserSessionCaches(): Promise<void> {
  await mutate(
    (key) => {
      if (key === CACHE_KEYS.myWebsites) return true;
      if (Array.isArray(key)) {
        const prefix = String(key[0] || '');
        return (
          prefix === 'nav-profile' ||
          prefix === 'my-websites' ||
          prefix === 'website-analytics' ||
          prefix === 'cafe-tables' ||
          prefix === 'user-notifications' ||
          prefix === 'public-feedback-board' ||
          prefix === 'my-feedback' ||
          prefix === 'my-tickets'
        );
      }
      return false;
    },
    undefined,
    { revalidate: false },
  );
}
