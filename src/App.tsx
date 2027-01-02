import React from 'react';
import type { Session } from '@supabase/supabase-js';
import { mutate as mutateSWR, SWRConfig } from 'swr';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { withChunkReload } from './lib/chunkReload';
import { LandingPage } from './pages/LandingPage';
import { GLOBAL_SWR_CONFIG, swrOptionsFor } from './lib/cacheConfig';

const lazyNamed = <P extends object = Record<string, any>>(
  loader: () => Promise<Record<string, unknown>>,
  name: string,
) =>
  React.lazy(() =>
    withChunkReload(loader).then((m) => ({ default: m[name] as React.ComponentType<P> })),
  );

const AboutPage = React.lazy(() => withChunkReload(() => import('./pages/AboutPage')));
const PricingPage = React.lazy(() => withChunkReload(() => import('./pages/PricingPage')));
const FeaturesPage = React.lazy(() => withChunkReload(() => import('./pages/FeaturesPage')));
const DesignStudioPage = lazyNamed(() => import('./pages/DesignStudioPage'), 'DesignStudioPage');
const TemplatesGalleryPage = lazyNamed(() => import('./pages/TemplatesGalleryPage'), 'TemplatesGalleryPage');
const ResourcesPage = lazyNamed(() => import('./pages/ResourcesPage'), 'ResourcesPage');
const ResourceArticlePage = lazyNamed(() => import('./pages/ResourceArticlePage'), 'ResourceArticlePage');
const GuidesListPage = lazyNamed(() => import('./pages/GuidesListPage'), 'GuidesListPage');
const GuideArticlePage = lazyNamed(() => import('./pages/GuideArticlePage'), 'GuideArticlePage');
const HelpCenterPage = lazyNamed(() => import('./pages/HelpCenterPage'), 'HelpCenterPage');
const ContactSupportPage = lazyNamed(() => import('./pages/ContactSupportPage'), 'ContactSupportPage');
const MyTicketsPage = lazyNamed(() => import('./pages/MyTicketsPage'), 'MyTicketsPage');
const FeedbackPage = lazyNamed(() => import('./pages/FeedbackPage'), 'FeedbackPage');
const MyFeedbackPage = lazyNamed(() => import('./pages/MyFeedbackPage'), 'MyFeedbackPage');
const RecentFeedbackPage = lazyNamed(() => import('./pages/RecentFeedbackPage'), 'RecentFeedbackPage');
const AnnouncementsPage = lazyNamed(() => import('./pages/AnnouncementsPage'), 'AnnouncementsPage');

const AdminRoute = lazyNamed(() => import('./pages/admin/AdminRoute'), 'AdminRoute');
const AdminDashboardPage = lazyNamed(() => import('./pages/admin/AdminDashboardPage'), 'AdminDashboardPage');
const AdminUsersPage = lazyNamed(() => import('./pages/admin/AdminPeoplePages'), 'AdminUsersPage');
const AdminBusinessesPage = lazyNamed(() => import('./pages/admin/AdminPeoplePages'), 'AdminBusinessesPage');
const AdminPagesPage = lazyNamed(() => import('./pages/admin/AdminPeoplePages'), 'AdminPagesPage');
const AdminTemplatesPage = lazyNamed(() => import('./pages/admin/AdminCatalogPages'), 'AdminTemplatesPage');
const AdminPlansPage = lazyNamed(() => import('./pages/admin/AdminCatalogPages'), 'AdminPlansPage');
const AdminOrdersPage = lazyNamed(() => import('./pages/admin/AdminCatalogPages'), 'AdminOrdersPage');
const AdminInquiriesPage = lazyNamed(() => import('./pages/admin/AdminEngagePages'), 'AdminInquiriesPage');
const AdminReviewsPage = lazyNamed(() => import('./pages/admin/AdminEngagePages'), 'AdminReviewsPage');
const AdminQrCodesPage = lazyNamed(() => import('./pages/admin/AdminEngagePages'), 'AdminQrCodesPage');
const AdminAnnouncementsPage = lazyNamed(() => import('./pages/admin/AdminEngagePages'), 'AdminAnnouncementsPage');
const AdminNotificationsPage = lazyNamed(() => import('./pages/admin/AdminEngagePages'), 'AdminNotificationsPage');
const AdminAnalyticsPage = lazyNamed(() => import('./pages/admin/AdminSystemPages'), 'AdminAnalyticsPage');
const AdminSettingsPage = lazyNamed(() => import('./pages/admin/AdminSystemPages'), 'AdminSettingsPage');
const AdminManageAdminsPage = lazyNamed(() => import('./pages/admin/AdminManageAdminsPage'), 'AdminManageAdminsPage');
const AdminGuidesPage = lazyNamed(() => import('./pages/admin/AdminGuidesPage'), 'AdminGuidesPage');
const AdminAboutTeamPage = lazyNamed(() => import('./pages/admin/AdminAboutTeamPage'), 'AdminAboutTeamPage');
const AdminSupportTicketsPage = lazyNamed(() => import('./pages/admin/AdminSupportTicketsPage'), 'AdminSupportTicketsPage');
const AdminFeedbackPage = lazyNamed(() => import('./pages/admin/AdminFeedbackPage'), 'AdminFeedbackPage');
const AdminDomainsPage = lazyNamed(() => import('./pages/admin/AdminDomainsPage'), 'AdminDomainsPage');
const AdminDeletionsPage = lazyNamed(() => import('./pages/admin/AdminDeletionsPage'), 'AdminDeletionsPage');
const Guard = lazyNamed(() => import('./pages/admin/AdminSectionGuard'), 'AdminSectionGuard');

const TemplateDetailPage = lazyNamed(() => import('./pages/TemplateDetailPage'), 'TemplateDetailPage');
const TemplatePreviewPage = lazyNamed(() => import('./pages/TemplatePreviewPage'), 'TemplatePreviewPage');
const PublicProfilePage = lazyNamed(() => import('./pages/PublicProfilePage'), 'PublicProfilePage');
const PublicWebsitePage = lazyNamed(() => import('./pages/PublicWebsitePage'), 'PublicWebsitePage');
const LegalPage = lazyNamed(() => import('./pages/LegalPage'), 'LegalPage');
const DeleteAccountPage = lazyNamed(() => import('./pages/DeleteAccountPage'), 'DeleteAccountPage');
const MyWebsitesPage = lazyNamed(() => import('./pages/dashboard/MyWebsitesPage'), 'MyWebsitesPage');
const CreateWebsitePage = lazyNamed(() => import('./pages/dashboard/CreateWebsitePage'), 'CreateWebsitePage');
const WebsiteManagePage = lazyNamed(() => import('./pages/dashboard/WebsiteManagePage'), 'WebsiteManagePage');
const AuthPage = lazyNamed(() => import('./pages/AuthPage'), 'AuthPage');
const ResetPasswordPage = lazyNamed(() => import('./pages/ResetPasswordPage'), 'ResetPasswordPage');
const DashboardLayout = lazyNamed(() => import('./components/dashboard/DashboardLayout'), 'DashboardLayout');
const OverviewPage = lazyNamed(() => import('./pages/dashboard/OverviewPage'), 'OverviewPage');
const PageDetailPage = lazyNamed(() => import('./pages/dashboard/PageDetailPage'), 'PageDetailPage');
const EditorPage = lazyNamed(() => import('./pages/dashboard/EditorPage'), 'EditorPage');
const ProductsPage = lazyNamed(() => import('./pages/dashboard/ProductsPage'), 'ProductsPage');
const OrdersPage = lazyNamed(() => import('./pages/dashboard/OrdersPage'), 'OrdersPage');
const NotificationsPage = lazyNamed(() => import('./pages/dashboard/NotificationsPage'), 'NotificationsPage');
const QueuePage = lazyNamed(() => import('./pages/dashboard/QueuePage'), 'QueuePage');
const CustomersPage = lazyNamed(() => import('./pages/dashboard/CustomersPage'), 'CustomersPage');
const AnalyticsPage = lazyNamed(() => import('./pages/dashboard/AnalyticsPage'), 'AnalyticsPage');
const QrCodePage = lazyNamed(() => import('./pages/dashboard/QrCodePage'), 'QrCodePage');
const TemplatesPage = lazyNamed(() => import('./pages/dashboard/TemplatesPage'), 'TemplatesPage');
const SettingsPage = lazyNamed(() => import('./pages/dashboard/SettingsPage'), 'SettingsPage');
const EditProfilePage = lazyNamed(() => import('./pages/dashboard/EditProfilePage'), 'EditProfilePage');
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { StorageService, useActiveUser } from './lib/storage';
import { extractMetadataUsername } from './lib/accountUsername';
import {
  mergeActiveUserIdentity,
  readPersistedSupabaseSessionUser,
  shouldClearActiveUserOnAuthEvent,
} from './lib/authSession';
import { supabaseAuthStorage } from './lib/volatileStorage';
import { getCachedAdmin, verifyAdmin } from './lib/adminAuth';
import { RESOURCE_ARTICLES } from './data/resources';
import useSWR from 'swr';
import {
  fetchFreshMaintenanceSettings,
  fetchMaintenanceSettings,
  MaintenancePage,
  normalizeMaintenanceSettings,
} from './lib/maintenance';
import { checkForAppUpdate } from './lib/appAutoRefresh';
import { updateLiveTrafficPresence } from './lib/liveTraffic';
import { dispatchPullToRefresh } from './lib/pullToRefresh';
import { PullToRefresh } from './components/PullToRefresh';
import { IosGlassBackdrop, isPlatformGlassRoute } from './components/common/IosGlassBackdrop';
import { IosToastViewport } from './components/common/IosToastViewport';
import { NetworkStatusMonitor } from './components/common/NetworkStatusMonitor';
import { PlanUpgradeDrawer } from './components/common/PlanUpgradeDrawer';
import { AuthDrawer } from './components/auth/AuthDrawer';
import { isPlatformHost } from './lib/siteConfig';
import { NavigationScrollManager } from './components/common/NavigationScrollManager';
import { ThemeInkTransition } from './components/common/ThemeInkTransition';
import { CommandPalette } from './components/common/CommandPalette';
import { ProgressiveBlurControls } from './components/common/ProgressiveBlurControls';
import { useAppPreferences } from './lib/appPreferences';

/**
 * Listens for Supabase OAuth redirects and persists active session
 */
const AuthSynchronizer: React.FC = () => {
  React.useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const client = supabase;

    const applySessionUser = (session: Session) => {
      const user = session.user;
      const email = user.email || '';
      const prev = StorageService.getActiveUser();
      const metaUsername = extractMetadataUsername(user.user_metadata);
      const merged = mergeActiveUserIdentity(prev, {
        id: user.id,
        email,
        username: metaUsername || undefined,
        business_name:
          typeof user.user_metadata?.business_name === 'string'
            ? user.user_metadata.business_name
            : typeof user.user_metadata?.full_name === 'string'
              ? user.user_metadata.full_name
              : undefined,
      });
      StorageService.setActiveUser(merged);
      if (prev && prev.id !== user.id) {
        void mutateSWR(() => true, undefined, { revalidate: false });
      }
      window.setTimeout(() => void verifyAdmin(email, user.id), 0);
    };

    // Hydrate persisted Supabase session without wiping an active session on transient errors.
    const hydrate = async () => {
      try {
        const { data, error } = await client.auth.getSession();
        if (error) return;
        if (data.session?.user) {
          applySessionUser(data.session);
        } else if (!readPersistedSupabaseSessionUser(supabaseAuthStorage)) {
          // Only clear if browser storage also confirms there is no persisted session.
          const current = StorageService.getActiveUser();
          if (current && !current.id.startsWith('user_')) {
            StorageService.setActiveUser(null);
            void mutateSWR(() => true, undefined, { revalidate: false });
          }
        }
      } catch {
        // Offline or transient failure: preserve existing session state.
      }
    };

    void hydrate();

    const { data: authListener } = client.auth.onAuthStateChange((event, session) => {
      if (shouldClearActiveUserOnAuthEvent(event, session)) {
        StorageService.setActiveUser(null);
        void mutateSWR(() => true, undefined, { revalidate: false });
        return;
      }
      if (session?.user) {
        applySessionUser(session);
      }
    });

    const onVisibilityOrOnline = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      void hydrate();
    };
    window.addEventListener('online', onVisibilityOrOnline);
    document.addEventListener('visibilitychange', onVisibilityOrOnline);

    return () => {
      authListener?.subscription?.unsubscribe();
      window.removeEventListener('online', onVisibilityOrOnline);
      document.removeEventListener('visibilitychange', onVisibilityOrOnline);
    };
  }, []);

  return null;
};

/* Legacy /help/:slug URLs now live under Guides; old slugs map to their
   replacement guide, anything unknown falls back to the guides list. */
const LEGACY_HELP_SLUGS: Record<string, string> = {
  'create-your-first-page': 'how-to-create-your-first-business-page',
  'connect-custom-domain': 'how-to-create-your-first-business-page',
  'billing-and-payments': '10-ways-to-get-more-customers-online',
};

function AuthLegacyRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/auth${search}`} replace />;
}

function HelpSlugRedirect() {
  const { slug } = useParams();
  const mapped = LEGACY_HELP_SLUGS[slug ?? ''];
  if (mapped && RESOURCE_ARTICLES.some((article) => article.slug === mapped)) {
    return <Navigate to={`/resources/${mapped}`} replace />;
  }
  return <Navigate to={`/resources/guides/${mapped ?? ''}`.replace(/\/$/, '')} replace />;
}

const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  const { preferences } = useAppPreferences();
  const useGlobalGlass = isPlatformGlassRoute(pathname);
  const handleAppRefresh = async () => {
    // Revalidate mounted SWR caches, page-level pull-to-refresh listeners, and
    // the active Supabase session smoothly in-place without triggering a full
    // browser reload or flashing full-screen loading overlays.
    const tasks: Array<Promise<unknown>> = [
      mutateSWR(() => true),
      dispatchPullToRefresh(4500),
    ];
    if (supabase) tasks.push(supabase.auth.getSession());
    await Promise.race([
      Promise.allSettled(tasks),
      new Promise<void>((resolve) => window.setTimeout(resolve, 4500)),
    ]);
  };

  return (
    <div className={`ios-app relative min-h-screen ${useGlobalGlass ? 'ios-glass-theme' : ''}`}>
      {useGlobalGlass && <IosGlassBackdrop />}
      <div className="relative z-10 min-h-screen">{children}</div>
      <NetworkStatusMonitor />
      <PlanUpgradeDrawer />
      <AuthDrawer />
      <IosToastViewport />
      <PullToRefresh
        onRefresh={handleAppRefresh}
        disabled={!preferences.pullToRefresh}
        hapticsEnabled={preferences.haptics}
      />
      <ThemeInkTransition />
      <CommandPalette />
      <ProgressiveBlurControls />
    </div>
  );
};

const MAINTENANCE_EXEMPT_PATHS = ['/admin', '/auth', '/login', '/signup', '/reset-password', '/delete-account'];

const MaintenanceGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  const activeUser = useActiveUser();
  const activeUserKey = activeUser ? `${activeUser.id}:${activeUser.email}` : '';
  const { data: settings, mutate: mutateSettings } = useSWR(
    'system-maintenance',
    fetchMaintenanceSettings,
    {
      ...swrOptionsFor('settings'),
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      refreshInterval: (latest) => (latest?.maintenance_mode ? 15_000 : 30_000),
    },
  );
  const wasInMaintenanceRef = React.useRef(false);

  const shouldSubscribeMaintenanceRealtime =
    Boolean(activeUser) ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/dashboard') ||
    Boolean(settings?.maintenance_mode);

  // Live Realtime listener: open WebSocket only for signed-in users, app/admin routes,
  // or visitors actively waiting on the maintenance screen. Anonymous public visitors
  // rely on edge-cached SWR polling (30s) + visibilitychange/online checks so traffic
  // spikes never exhaust Supabase concurrent Realtime connection limits.
  React.useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const client = supabase;

    const syncFresh = () => {
      if (document.visibilityState !== 'visible') return;
      void fetchFreshMaintenanceSettings().then((next) => {
        void mutateSettings(next, { revalidate: false });
      });
    };

    document.addEventListener('visibilitychange', syncFresh);
    window.addEventListener('online', syncFresh);

    const channel = shouldSubscribeMaintenanceRealtime
      ? client
          .channel('linkos-system-settings-live')
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'system_settings',
              filter: 'id=eq.global',
            },
            (payload) => {
              const nextRow = (payload.new ?? null) as Record<string, unknown> | null;
              if (nextRow) {
                const next = normalizeMaintenanceSettings(nextRow);
                void mutateSettings(next, { revalidate: false });
              } else {
                void fetchFreshMaintenanceSettings().then((next) => {
                  void mutateSettings(next, { revalidate: false });
                });
              }
            },
          )
          .subscribe()
      : null;

    return () => {
      document.removeEventListener('visibilitychange', syncFresh);
      window.removeEventListener('online', syncFresh);
      if (channel) {
        void client.removeChannel(channel);
      }
    };
  }, [mutateSettings, shouldSubscribeMaintenanceRealtime]);

  // When maintenance mode turns off, check right away if a new build deployed during maintenance.
  React.useEffect(() => {
    const inMaintenance = Boolean(settings?.maintenance_mode);
    if (wasInMaintenanceRef.current && !inMaintenance) {
      void checkForAppUpdate({ force: true, immediate: true });
    }
    wasInMaintenanceRef.current = inMaintenance;
  }, [settings?.maintenance_mode]);
  const [adminState, setAdminState] = React.useState<{
    userKey: string;
    isAdmin: boolean;
    checking: boolean;
  }>(() => ({
    userKey: activeUserKey,
    isAdmin: false,
    checking: Boolean(activeUser),
  }));

  React.useEffect(() => {
    if (!activeUser) {
      setAdminState({ userKey: '', isAdmin: false, checking: false });
      return;
    }
    if (!settings?.maintenance_mode || pathname.startsWith('/admin')) {
      return;
    }
    let alive = true;
    const cached = getCachedAdmin();
    const cachedMatches =
      Boolean(cached?.email && activeUser.email) &&
      cached!.email.toLowerCase() === activeUser.email.toLowerCase();
    setAdminState((prev) => ({
      userKey: activeUserKey,
      isAdmin: prev.userKey === activeUserKey ? prev.isAdmin : cachedMatches,
      checking: true,
    }));
    const checkAdmin = async () => {
      if (!supabase) {
        if (alive) setAdminState({ userKey: activeUserKey, isAdmin: false, checking: false });
        return;
      }
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      const admin = user ? await verifyAdmin(user.email, user.id) : null;
      if (alive) setAdminState({ userKey: activeUserKey, isAdmin: Boolean(admin), checking: false });
    };
    void checkAdmin();
    return () => {
      alive = false;
    };
  }, [pathname, settings?.maintenance_mode, activeUserKey, activeUser?.email]);

  const isExempt = MAINTENANCE_EXEMPT_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  const cached = getCachedAdmin();
  const cachedMatchesUser =
    Boolean(cached?.email && activeUser?.email) &&
    cached!.email.toLowerCase() === activeUser!.email.toLowerCase();
  const isAdmin =
    Boolean(activeUser) &&
    ((adminState.userKey === activeUserKey && adminState.isAdmin) ||
      ((adminState.userKey !== activeUserKey || adminState.checking) && cachedMatchesUser));

  const isSignedIn = Boolean(activeUser);
  React.useEffect(() => {
    updateLiveTrafficPresence({ path: pathname, isAdmin, isSignedIn });
  }, [pathname, isAdmin, isSignedIn]);

  if (!settings?.maintenance_mode || isExempt || isAdmin) return <>{children}</>;
  return <MaintenancePage message={settings?.maintenance_message} />;
};

const RouteFallback: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-[#f7f8fa] dark:bg-[#000000]">
    <div
      className="w-7 h-7 rounded-full border-2 border-[#D1D1D6] dark:border-white/20 border-t-[#007AFF] animate-spin"
      aria-label="Loading page"
    />
  </div>
);

export default function App() {
  const { preferences } = useAppPreferences();
  const motionMode = preferences.reduceMotion ? 'always' : 'user';
  const customDomainHost =
    typeof window !== 'undefined' && !isPlatformHost(window.location.hostname)
      ? window.location.hostname
      : '';

  if (customDomainHost) {
    return (
      <MotionConfig reducedMotion={motionMode}>
        <SWRConfig value={GLOBAL_SWR_CONFIG}>
          <BrowserRouter>
            <NavigationScrollManager />
            <NetworkStatusMonitor />
            <IosToastViewport />
            <ErrorBoundary context="CustomDomainWebsite">
              <React.Suspense fallback={<RouteFallback />}>
                <Routes>
                  <Route path="*" element={<PublicWebsitePage customDomain={customDomainHost} />} />
                </Routes>
              </React.Suspense>
            </ErrorBoundary>
          </BrowserRouter>
        </SWRConfig>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion={motionMode}>
      <SWRConfig value={GLOBAL_SWR_CONFIG}>
      <BrowserRouter>
        <AppShell>
          <NavigationScrollManager />
          <AuthSynchronizer />
          <MaintenanceGate>
          <React.Suspense fallback={<RouteFallback />}>
          <Routes>
          {/* Public Landing & Marketing */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/studio" element={<DesignStudioPage />} />
          <Route path="/templates" element={<TemplatesGalleryPage />} />
          <Route path="/resources" element={<ResourcesPage />} />
          <Route path="/resources/guides" element={<GuidesListPage />} />
          <Route path="/resources/business-tips" element={<GuidesListPage tagFilter="Business Tip" />} />
          <Route path="/resources/guides/:slug" element={<GuideArticlePage />} />
          <Route path="/resources/:slug" element={<ResourceArticlePage />} />
          <Route path="/legal" element={<LegalPage />} />
          <Route path="/delete-account" element={<DeleteAccountPage standalone />} />
          <Route path="/help" element={<HelpCenterPage />} />
          <Route path="/help/contact" element={<ContactSupportPage />} />
          <Route path="/help/tickets" element={<MyTicketsPage />} />
          <Route path="/help/feedback" element={<FeedbackPage />} />
          <Route path="/help/feedback/recent" element={<RecentFeedbackPage />} />
          <Route path="/help/community-feedback" element={<Navigate to="/help/feedback/recent" replace />} />
          <Route path="/help/my-feedback" element={<MyFeedbackPage />} />
          <Route path="/help/:slug" element={<HelpSlugRedirect />} />
          <Route path="/announcements" element={<AnnouncementsPage />} />
          <Route path="/admin" element={<ErrorBoundary context="Admin"><AdminRoute /></ErrorBoundary>}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="users" element={<Guard section="users"><AdminUsersPage /></Guard>} />
            <Route path="businesses" element={<Guard section="businesses"><AdminBusinessesPage /></Guard>} />
            <Route path="pages" element={<Guard section="pages"><AdminPagesPage /></Guard>} />
            <Route path="domains" element={<Guard section="pages"><AdminDomainsPage /></Guard>} />
            <Route path="templates" element={<Guard section="templates"><AdminTemplatesPage /></Guard>} />
            <Route path="templates/pro" element={<Guard section="templates"><AdminTemplatesPage proOnly /></Guard>} />
            <Route path="templates/:templateId/edit" element={<Guard section="templates"><EditorPage templateMode /></Guard>} />
            <Route path="plans" element={<Guard section="plans"><AdminPlansPage /></Guard>} />
            <Route path="orders" element={<Guard section="orders"><AdminOrdersPage /></Guard>} />
            <Route path="inquiries" element={<Guard section="inquiries"><AdminInquiriesPage /></Guard>} />
            <Route path="support" element={<Guard section="inquiries"><AdminSupportTicketsPage /></Guard>} />
            <Route path="feedback" element={<Guard section="inquiries"><AdminFeedbackPage /></Guard>} />
            <Route path="reviews" element={<Guard section="reviews"><AdminReviewsPage /></Guard>} />
            <Route path="qr-codes" element={<Guard section="qr-codes"><AdminQrCodesPage /></Guard>} />
            <Route path="announcements" element={<Guard section="announcements"><AdminAnnouncementsPage /></Guard>} />
            <Route path="notifications" element={<Guard section="announcements"><AdminNotificationsPage /></Guard>} />
            <Route path="guides" element={<Guard section="announcements"><AdminGuidesPage /></Guard>} />
            <Route path="team" element={<Guard section="team"><AdminAboutTeamPage /></Guard>} />
            <Route path="analytics" element={<Guard section="analytics"><AdminAnalyticsPage /></Guard>} />
            <Route path="deletions" element={<Guard section="settings"><AdminDeletionsPage /></Guard>} />
            <Route path="settings" element={<Guard section="settings"><AdminSettingsPage /></Guard>} />
            <Route path="manage-admins" element={<Guard section="manage-admins"><AdminManageAdminsPage /></Guard>} />
          </Route>
          <Route path="/templates/detail/:templateId" element={<TemplateDetailPage />} />
          <Route path="/templates/preview/:templateId" element={<TemplatePreviewPage />} />

          {/* Auth & Onboarding */}
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/login" element={<AuthLegacyRedirect />} />
          <Route path="/signup" element={<AuthLegacyRedirect />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          {/* The old onboarding wizard was removed; old links now lead to the
              Create Website flow. */}
          <Route path="/onboarding" element={<Navigate to="/dashboard/websites/new" replace />} />

          {/* Dashboard & Admin */}
            <Route path="/dashboard" element={<ErrorBoundary context="Dashboard"><DashboardLayout /></ErrorBoundary>}>
            <Route index element={<OverviewPage />} />
            <Route path="pages/:pageId" element={<PageDetailPage />} />
            <Route path="editor" element={<EditorPage />} />
            <Route path="websites" element={<MyWebsitesPage />} />
            <Route path="websites/new" element={<CreateWebsitePage />} />
            <Route path="websites/:websiteId" element={<WebsiteManagePage />} />
            <Route path="websites/:websiteId/edit" element={<EditorPage websiteMode />} />
            <Route path="templates" element={<TemplatesPage />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
          <Route path="queue" element={<QueuePage />} />
            <Route path="customers" element={<CustomersPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="qr" element={<QrCodePage />} />
            <Route path="profile" element={<EditProfilePage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="delete-account" element={<DeleteAccountPage />} />
          </Route>

          {/* Public Mobile-First Business Page */}
          <Route path="/site/:slug" element={<ErrorBoundary context="PublicWebsite"><PublicWebsitePage /></ErrorBoundary>} />
          <Route path="/:username" element={<ErrorBoundary context="PublicProfile"><PublicProfilePage /></ErrorBoundary>} />

          {/* Catch all fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </React.Suspense>
          </MaintenanceGate>
        </AppShell>
      </BrowserRouter>
      </SWRConfig>
    </MotionConfig>
  );
}
