import { canAccessSection, type AdminRole, type AdminSection } from './adminPermissions';
import {
  evaluatePlanLifecycle,
  type PlanLifecycleProfileInput,
  type PlanLifecycleSnapshot,
} from './planLifecycle';
import type { PlanTier } from '../types';

function formatTierName(tier: PlanTier): string {
  if (tier === 'pro') return 'Pro';
  if (tier === 'starter') return 'Starter';
  return 'Free';
}

export type NavViewerRole = 'guest' | 'member' | 'admin';
export type NavSurface = 'public' | 'dashboard' | 'admin';

export interface NavPlanBadge {
  label: string;
  tone: 'blue' | 'green' | 'amber' | 'red' | 'neutral';
  needsAttention: boolean;
  actionLabel: string;
  recommendedTier: Exclude<PlanTier, 'free'> | null;
}

export interface NavRouteItem {
  id: string;
  label: string;
  to: string;
  exact?: boolean;
  query?: string;
  requiresAuth?: boolean;
  description?: string;
}

export interface DashboardNavItem extends NavRouteItem {
  featureKey?: 'booking_whatsapp' | 'basic_analytics';
}

export interface DashboardNavGroup {
  id: 'build' | 'store' | 'growth';
  title: string;
  items: DashboardNavItem[];
}

export interface AdminNavItem extends NavRouteItem {
  section: AdminSection;
  chevron?: boolean;
}

export interface AdminNavGroup {
  id: 'overview' | 'catalog' | 'engagement' | 'system';
  title: string;
  items: AdminNavItem[];
}

export interface AccountMenuItem extends NavRouteItem {
  action?: 'share';
  highlight?: boolean;
  section?: AdminSection;
}

export interface MobileDockTab {
  id: string;
  label: string;
  to?: string;
  action?: 'open-menu';
  isPrimaryAction?: boolean;
  matchKeys: string[];
}

export const PUBLIC_PRIMARY_LINKS: NavRouteItem[] = [
  { id: 'home', label: 'Home', to: '/', exact: true },
  { id: 'templates', label: 'Templates', to: '/templates' },
  { id: 'features', label: 'Features', to: '/features' },
  { id: 'pricing', label: 'Pricing', to: '/pricing' },
];

export const PUBLIC_RESOURCE_LEARN_LINKS: NavRouteItem[] = [
  {
    id: 'resources',
    label: 'Resources & Guides',
    description: 'Playbooks & local growth tips',
    to: '/resources',
  },
  {
    id: 'studio',
    label: 'Interactive Studio',
    description: 'Explore components & live themes',
    to: '/studio',
  },
  {
    id: 'help',
    label: 'Help Center',
    description: 'Answers, setup guides & FAQs',
    to: '/help',
  },
  {
    id: 'announcements',
    label: "What's New",
    description: 'Product updates & releases',
    to: '/announcements',
  },
  {
    id: 'about',
    label: 'About Linkos',
    description: 'Our story, mission & team',
    to: '/about',
  },
];

export const PUBLIC_RESOURCE_SUPPORT_LINKS: NavRouteItem[] = [
  {
    id: 'contact',
    label: 'Contact Support',
    description: 'Reach our merchant team',
    to: '/help/contact',
  },
  {
    id: 'tickets',
    label: 'My Support Tickets',
    description: 'Track your open requests',
    to: '/help/tickets',
    requiresAuth: true,
  },
  {
    id: 'feedback',
    label: 'Feedback',
    description: 'Suggest features or improvements',
    to: '/help/feedback',
  },
  {
    id: 'legal',
    label: 'Terms & Policies',
    description: 'Privacy, terms & merchant policies',
    to: '/legal',
  },
];

export function resolveNavRole(isLoggedIn: boolean, isAdmin: boolean): NavViewerRole {
  if (!isLoggedIn) return 'guest';
  if (isAdmin) return 'admin';
  return 'member';
}

export function resolveNavSurface(pathname: string): NavSurface {
  if (pathname.startsWith('/admin')) return 'admin';
  if (pathname.startsWith('/dashboard')) return 'dashboard';
  return 'public';
}

export function isNavPathActive(
  pathname: string,
  search: string,
  item: { to: string; exact?: boolean; query?: string },
): boolean {
  const cleanTo = item.to.split('?')[0];
  if (item.exact || cleanTo === '/') {
    return pathname === cleanTo;
  }

  const baseMatch = pathname === cleanTo || pathname.startsWith(`${cleanTo}/`);
  if (!baseMatch) return false;

  if (item.query) {
    return search.includes(item.query);
  }
  if (cleanTo === '/dashboard/templates' && search.includes('view=saved')) {
    return false;
  }
  if (cleanTo === '/dashboard/websites' && pathname.startsWith('/dashboard/websites/new')) {
    return false;
  }
  return true;
}

export function getPublicResourceLinks(role: NavViewerRole): {
  learn: NavRouteItem[];
  support: NavRouteItem[];
} {
  const isMember = role === 'member';
  return {
    learn: PUBLIC_RESOURCE_LEARN_LINKS,
    support: PUBLIC_RESOURCE_SUPPORT_LINKS.filter(
      (item) => !item.requiresAuth || isMember,
    ),
  };
}

export function getDashboardNavGroups(): DashboardNavGroup[] {
  return [
    {
      id: 'build',
      title: 'Build',
      items: [
        { id: 'overview', label: 'Overview', to: '/dashboard', exact: true },
        { id: 'websites', label: 'My Websites', to: '/dashboard/websites' },
        { id: 'new-website', label: 'New Website', to: '/dashboard/websites/new' },
        { id: 'templates', label: 'Templates', to: '/dashboard/templates' },
        {
          id: 'saved-templates',
          label: 'Saved Templates',
          to: '/dashboard/templates?view=saved',
          query: 'view=saved',
        },
      ],
    },
    {
      id: 'store',
      title: 'Store & Customers',
      items: [
        { id: 'products', label: 'Products & Catalog', to: '/dashboard/products' },
        { id: 'orders', label: 'Orders & Leads', to: '/dashboard/orders' },
        {
          id: 'queue',
          label: 'Live Queue',
          to: '/dashboard/queue',
          featureKey: 'booking_whatsapp',
        },
        { id: 'customers', label: 'Customers', to: '/dashboard/customers' },
      ],
    },
    {
      id: 'growth',
      title: 'Growth & Account',
      items: [
        {
          id: 'analytics',
          label: 'Analytics',
          to: '/dashboard/analytics',
          featureKey: 'basic_analytics',
        },
        { id: 'qr', label: 'Share & QR Code', to: '/dashboard/qr' },
        { id: 'profile', label: 'Edit Profile', to: '/dashboard/profile' },
        { id: 'notifications', label: 'Notifications', to: '/dashboard/notifications' },
        { id: 'settings', label: 'Settings & Billing', to: '/dashboard/settings' },
      ],
    },
  ];
}

const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    id: 'overview',
    title: 'Overview & People',
    items: [
      { id: 'dashboard', label: 'Dashboard', to: '/admin', exact: true, section: 'dashboard' },
      { id: 'users', label: 'Users', to: '/admin/users', chevron: true, section: 'users' },
      { id: 'businesses', label: 'Businesses', to: '/admin/businesses', chevron: true, section: 'businesses' },
      { id: 'pages', label: 'Pages', to: '/admin/pages', section: 'pages' },
      { id: 'domains', label: 'Custom Domains', to: '/admin/domains', section: 'pages' },
    ],
  },
  {
    id: 'catalog',
    title: 'Catalog & Commerce',
    items: [
      { id: 'templates', label: 'Templates', to: '/admin/templates', exact: true, chevron: true, section: 'templates' },
      { id: 'templates-pro', label: 'Pro Templates', to: '/admin/templates/pro', chevron: true, section: 'templates' },
      { id: 'plans', label: 'Plans & Payments', to: '/admin/plans', section: 'plans' },
      { id: 'orders', label: 'Orders & Bookings', to: '/admin/orders', section: 'orders' },
      { id: 'qr-codes', label: 'QR Codes', to: '/admin/qr-codes', section: 'qr-codes' },
    ],
  },
  {
    id: 'engagement',
    title: 'Engagement & Content',
    items: [
      { id: 'inquiries', label: 'Inquiries / Leads', to: '/admin/inquiries', section: 'inquiries' },
      { id: 'support', label: 'Support Tickets', to: '/admin/support', section: 'inquiries' },
      { id: 'feedback', label: 'Feedback', to: '/admin/feedback', section: 'inquiries' },
      { id: 'reviews', label: 'Reviews & Reports', to: '/admin/reviews', section: 'reviews' },
      { id: 'announcements', label: 'Announcements', to: '/admin/announcements', section: 'announcements' },
      { id: 'notifications', label: 'Send Notifications', to: '/admin/notifications', section: 'announcements' },
      { id: 'guides', label: 'Guides', to: '/admin/guides', section: 'announcements' },
      { id: 'team', label: 'About Team', to: '/admin/team', section: 'team' },
    ],
  },
  {
    id: 'system',
    title: 'System & Access',
    items: [
      { id: 'analytics', label: 'Analytics', to: '/admin/analytics', section: 'analytics' },
      { id: 'deletions', label: 'Deletion Requests', to: '/admin/deletions', section: 'settings' },
      { id: 'settings', label: 'Settings', to: '/admin/settings', section: 'settings' },
      { id: 'manage-admins', label: 'Manage Admins', to: '/admin/manage-admins', section: 'manage-admins' },
    ],
  },
];

export function getAdminNavGroups(effectiveRole: AdminRole): AdminNavGroup[] {
  return ADMIN_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => canAccessSection(effectiveRole, item.section)),
  })).filter((group) => group.items.length > 0);
}

export function getAccountMenuItems(
  role: NavViewerRole,
  surface: NavSurface,
  effectiveAdminRole: AdminRole = 'admin',
): AccountMenuItem[] {
  if (role === 'guest') return [];

  if (role === 'admin') {
    const adminItems: AccountMenuItem[] = [
      {
        id: 'admin-center',
        label: 'Admin Control Center',
        to: '/admin',
        exact: true,
        section: 'dashboard',
      },
      {
        id: 'admin-users',
        label: 'Users & Accounts',
        to: '/admin/users',
        section: 'users',
      },
      {
        id: 'admin-plans',
        label: 'Plans & Subscriptions',
        to: '/admin/plans',
        section: 'plans',
      },
      {
        id: 'admin-support',
        label: 'Support Tickets',
        to: '/admin/support',
        section: 'inquiries',
      },
      {
        id: 'visit-public',
        label: 'Visit Public Site',
        to: '/',
        exact: true,
      },
    ];
    return adminItems.filter(
      (item) => !item.section || canAccessSection(effectiveAdminRole, item.section),
    );
  }

  if (surface === 'public') {
    return [
      {
        id: 'dashboard',
        label: 'Go to Dashboard',
        to: '/dashboard',
        exact: true,
        highlight: true,
      },
      { id: 'websites', label: 'My Websites', to: '/dashboard/websites' },
      { id: 'new-website', label: 'Create New Website', to: '/dashboard/websites/new' },
      { id: 'products', label: 'Products & Catalog', to: '/dashboard/products' },
      { id: 'profile', label: 'Edit Profile', to: '/dashboard/profile' },
      { id: 'settings', label: 'Account Settings', to: '/dashboard/settings' },
    ];
  }

  return [
    { id: 'new-website', label: 'New Website', to: '/dashboard/websites/new' },
    { id: 'notifications', label: 'Notifications', to: '/dashboard/notifications' },
    { id: 'share', label: 'Share & QR Code', to: '/dashboard/qr', action: 'share' },
    { id: 'profile', label: 'Edit Profile', to: '/dashboard/profile' },
    { id: 'settings', label: 'Account Settings', to: '/dashboard/settings' },
    { id: 'visit-public', label: 'Visit Public Site', to: '/', exact: true },
  ];
}

export function isRouteInPublicDockTab(
  pathname: string,
  search: string,
  tab: MobileDockTab,
): boolean {
  if (!tab.to) return false;
  if (tab.id === 'home') return pathname === '/';
  return isNavPathActive(pathname, search, { to: tab.to, exact: tab.id === 'home' });
}

export function resolveDashboardSectionTitle(pathname: string, search = ''): string {
  if (pathname === '/dashboard') return 'Overview';
  if (pathname.startsWith('/dashboard/websites/new')) return 'New Website';
  if (pathname.startsWith('/dashboard/websites')) return 'My Websites';
  if (pathname.startsWith('/dashboard/templates')) {
    return search.includes('view=saved') ? 'Saved Templates' : 'Templates';
  }
  if (pathname.startsWith('/dashboard/products')) return 'Products';
  if (pathname.startsWith('/dashboard/orders')) return 'Orders';
  if (pathname.startsWith('/dashboard/queue')) return 'Live Queue';
  if (pathname.startsWith('/dashboard/customers')) return 'Customers';
  if (pathname.startsWith('/dashboard/analytics')) return 'Analytics';
  if (pathname.startsWith('/dashboard/qr')) return 'QR & Share';
  if (pathname.startsWith('/dashboard/notifications')) return 'Notifications';
  if (pathname.startsWith('/dashboard/profile')) return 'Edit Profile';
  if (pathname.startsWith('/dashboard/delete-account')) return 'Delete Account';
  if (pathname.startsWith('/dashboard/settings')) return 'Settings';
  return 'Dashboard';
}

export function buildNavPlanBadge(
  profile: PlanLifecycleProfileInput | null | undefined,
  pausedWebsiteCount = 0,
  now: Date = new Date(),
): { lifecycle: PlanLifecycleSnapshot; badge: NavPlanBadge } {
  const lifecycle = evaluatePlanLifecycle(profile, now.getTime());

  if (lifecycle.status === 'expired' || (pausedWebsiteCount > 0 && lifecycle.effectivePlan !== 'pro')) {
    const restoreTier: Exclude<PlanTier, 'free'> =
      lifecycle.previousPlan && lifecycle.previousPlan !== 'free'
        ? lifecycle.previousPlan
        : 'pro';
    return {
      lifecycle,
      badge: {
        label:
          pausedWebsiteCount > 0
            ? `${formatTierName(restoreTier)} Expired · ${pausedWebsiteCount} Paused`
            : `${formatTierName(restoreTier)} Expired`,
        tone: 'red',
        needsAttention: true,
        actionLabel: `Renew ${formatTierName(restoreTier)}`,
        recommendedTier: restoreTier,
      },
    };
  }

  if (lifecycle.status === 'grace') {
    const tier: Exclude<PlanTier, 'free'> =
      lifecycle.effectivePlan !== 'free' ? lifecycle.effectivePlan : 'pro';
    const days = lifecycle.graceDaysRemaining ?? 1;
    return {
      lifecycle,
      badge: {
        label: `${formatTierName(tier)} · Grace (${days}d)`,
        tone: 'amber',
        needsAttention: true,
        actionLabel: `Renew ${formatTierName(tier)}`,
        recommendedTier: tier,
      },
    };
  }

  if (lifecycle.status === 'expiring_soon') {
    const tier: Exclude<PlanTier, 'free'> =
      lifecycle.effectivePlan !== 'free' ? lifecycle.effectivePlan : 'pro';
    const days = lifecycle.daysUntilExpiry ?? 1;
    return {
      lifecycle,
      badge: {
        label: `${formatTierName(tier)} · ${days}d left`,
        tone: 'amber',
        needsAttention: true,
        actionLabel: `Renew ${formatTierName(tier)}`,
        recommendedTier: tier,
      },
    };
  }

  if (lifecycle.effectivePlan === 'pro') {
    return {
      lifecycle,
      badge: {
        label: 'Pro · Active',
        tone: 'green',
        needsAttention: false,
        actionLabel: 'Manage Plan',
        recommendedTier: null,
      },
    };
  }

  if (lifecycle.effectivePlan === 'starter') {
    return {
      lifecycle,
      badge: {
        label: 'Starter · Active',
        tone: 'blue',
        needsAttention: false,
        actionLabel: 'Upgrade to Pro',
        recommendedTier: 'pro',
      },
    };
  }

  return {
    lifecycle,
    badge: {
      label: 'Free Plan',
      tone: 'neutral',
      needsAttention: false,
      actionLabel: 'Upgrade Plan',
      recommendedTier: 'starter',
    },
  };
}

export function getPublicMobileDockTabs(role: NavViewerRole): MobileDockTab[] {
  const createTarget =
    role === 'admin'
      ? '/admin/templates'
      : role === 'member'
        ? '/dashboard/websites/new'
        : '/signup';

  const rightTab: MobileDockTab =
    role === 'admin'
      ? { id: 'admin', label: 'Admin', to: '/admin', matchKeys: ['Admin', 'Admin Panel'] }
      : role === 'member'
        ? {
            id: 'dashboard',
            label: 'Dashboard',
            to: '/dashboard',
            matchKeys: ['Dashboard', 'My Account'],
          }
        : { id: 'login', label: 'Log In', to: '/login', matchKeys: ['Log In'] };

  return [
    { id: 'home', label: 'Home', to: '/', matchKeys: ['Home'] },
    { id: 'templates', label: 'Templates', to: '/templates', matchKeys: ['Templates'] },
    {
      id: 'create',
      label: 'Create',
      to: createTarget,
      isPrimaryAction: true,
      matchKeys: ['Create'],
    },
    { id: 'pricing', label: 'Pricing', to: '/pricing', matchKeys: ['Pricing'] },
    rightTab,
  ];
}

export function getDashboardMobileDockTabs(): MobileDockTab[] {
  return [
    { id: 'overview', label: 'Overview', to: '/dashboard', matchKeys: ['Overview'] },
    { id: 'sites', label: 'My Sites', to: '/dashboard/websites', matchKeys: ['My Sites'] },
    {
      id: 'create',
      label: 'New Site',
      to: '/dashboard/websites/new',
      isPrimaryAction: true,
      matchKeys: ['New Site'],
    },
    { id: 'products', label: 'Products', to: '/dashboard/products', matchKeys: ['Products'] },
    { id: 'menu', label: 'Menu', action: 'open-menu', matchKeys: ['Menu'] },
  ];
}
