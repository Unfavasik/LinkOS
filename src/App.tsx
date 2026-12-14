import { volatileSessionStorage } from './lib/volatileStorage';

import React from 'react';
import type { Session } from '@supabase/supabase-js';
import { mutate as mutateSWR } from 'swr';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { LandingPage } from './pages/LandingPage';
import AboutPage from './pages/AboutPage';
import PricingPage from './pages/PricingPage';
import FeaturesPage from './pages/FeaturesPage';
import { DesignStudioPage } from './pages/DesignStudioPage';
import { TemplatesGalleryPage } from './pages/TemplatesGalleryPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { ResourceArticlePage } from './pages/ResourceArticlePage';
import { GuidesListPage } from './pages/GuidesListPage';
import { GuideArticlePage } from './pages/GuideArticlePage';
import { HelpCenterPage } from './pages/HelpCenterPage';
import { ContactSupportPage } from './pages/ContactSupportPage';
import { MyTicketsPage } from './pages/MyTicketsPage';
import { FeedbackPage } from './pages/FeedbackPage';
import { MyFeedbackPage } from './pages/MyFeedbackPage';
import { RecentFeedbackPage } from './pages/RecentFeedbackPage';
import { AnnouncementsPage } from './pages/AnnouncementsPage';
import { AdminRoute } from './pages/admin/AdminRoute';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminUsersPage, AdminBusinessesPage, AdminPagesPage } from './pages/admin/AdminPeoplePages';
import { AdminTemplatesPage, AdminPlansPage, AdminOrdersPage } from './pages/admin/AdminCatalogPages';
import {
  AdminInquiriesPage,
  AdminReviewsPage,
  AdminQrCodesPage,
  AdminAnnouncementsPage,
  AdminNotificationsPage,
} from './pages/admin/AdminEngagePages';
import { AdminAnalyticsPage, AdminSettingsPage } from './pages/admin/AdminSystemPages';
import { AdminManageAdminsPage } from './pages/admin/AdminManageAdminsPage';
import { AdminGuidesPage } from './pages/admin/AdminGuidesPage';
import { AdminAboutTeamPage } from './pages/admin/AdminAboutTeamPage';
import { AdminSupportTicketsPage } from './pages/admin/AdminSupportTicketsPage';
import { AdminFeedbackPage } from './pages/admin/AdminFeedbackPage';
import { AdminSectionGuard as Guard } from './pages/admin/AdminSectionGuard';
import { TemplateDetailPage } from './pages/TemplateDetailPage';
import { TemplatePreviewPage } from './pages/TemplatePreviewPage';
import { PublicProfilePage } from './pages/PublicProfilePage';
import { PublicWebsitePage } from './pages/PublicWebsitePage';
import { SuspendedAccountPage } from './pages/SuspendedAccountPage';
import { LegalPage } from './pages/LegalPage';
import { DeleteAccountPage } from './pages/DeleteAccountPage';
import { MyWebsitesPage } from './pages/dashboard/MyWebsitesPage';
import { CreateWebsitePage } from './pages/dashboard/CreateWebsitePage';
import { WebsiteManagePage } from './pages/dashboard/WebsiteManagePage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { DashboardLayout } from './components/dashboard/DashboardLayout';
import { OverviewPage } from './pages/dashboard/OverviewPage';
import { PageDetailPage } from './pages/dashboard/PageDetailPage';
import { EditorPage } from './pages/dashboard/EditorPage';
import { ProductsPage } from './pages/dashboard/ProductsPage';
import { OrdersPage } from './pages/dashboard/OrdersPage';
import { NotificationsPage } from './pages/dashboard/NotificationsPage';
import { QueuePage } from './pages/dashboard/QueuePage';
import { CustomersPage } from './pages/dashboard/CustomersPage';
import { AnalyticsPage } from './pages/dashboard/AnalyticsPage';
import { QrCodePage } from './pages/dashboard/QrCodePage';
import { TemplatesPage } from './pages/dashboard/TemplatesPage';
import { SettingsPage } from './pages/dashboard/SettingsPage';
import { EditProfilePage } from './pages/dashboard/EditProfilePage';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { StorageService } from './lib/storage';
import { extractMetadataUsername } from './lib/accountUsername';
import { verifyAdmin } from './lib/adminAuth';
import useSWR from 'swr';
import { fetchMaintenanceSettings, MaintenancePage } from './lib/maintenance';
import { SPLASH_SKIP_ONCE_KEY, SplashScreen } from './components/common/SplashScreen';
import { PullToRefresh } from './components/PullToRefresh';
import { IosGlassBackdrop, isPlatformGlassRoute } from './components/common/IosGlassBackdrop';
import { isPlatformHost } from './lib/siteConfig';

/**
 * SPA navigations preserve the previous scroll offset, which can make a
 * route change look like nothing happened on long pages. Reset to the top
 * whenever the path changes.
 */
const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  React.useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
};

/**
 * Listens for Supabase OAuth redirects and persists active session
 */
const AuthSynchronizer: React.FC = () => {
  React.useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    const syncSession = (session: Session | null) => {
      const user = session?.user;
      if (!user) {
        StorageService.setActiveUser(null);
        return;
      }
      const email = user.email || '';
      const prev = StorageService.getActiveUser();
      const metaUsername = extractMetadataUsername(user.user_metadata);
      StorageService.setActiveUser({
        id: user.id,
        email,
        username: metaUsername || (prev?.id === user.id ? prev.username : undefined),
        plan: prev?.id === user.id ? prev.plan : undefined,
      });
      // Do not block auth restoration on an admin lookup.
      window.setTimeout(() => void verifyAdmin(email, user.id), 0);
    };

    // Restore the persisted Supabase session before protected layouts run.
    void supabase.auth.getSession().then(({ data }) => syncSession(data.session));

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') syncSession(null);
      else if (session?.user) syncSession(session);
    });

    return () => {
      authListener?.subscription?.unsubscribe();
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

function HelpSlugRedirect() {
  const { slug } = useParams();
  return <Navigate to={`/resources/guides/${LEGACY_HELP_SLUGS[slug ?? ''] ?? ''}`.replace(/\/$/, '')} replace />;
}

const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  const useGlobalGlass = isPlatformGlassRoute(pathname);
  const handleAppRefresh = async () => {
    // Revalidate mounted SWR resources before the real reload. The one-shot
    // flag lets every StorageService/Supabase page fetch fresh data without
    // replaying the full-screen entry splash after the reload.
    const tasks: Array<Promise<unknown>> = [mutateSWR(() => true)];
    if (supabase) tasks.push(supabase.auth.getSession());
    await Promise.race([
      Promise.allSettled(tasks),
      new Promise<void>((resolve) => window.setTimeout(resolve, 4500)),
    ]);
    volatileSessionStorage.setItem(SPLASH_SKIP_ONCE_KEY, '1');
    window.location.reload();
  };

  return (
    <div className={`ios-app relative min-h-screen ${useGlobalGlass ? 'ios-glass-theme' : ''}`}>
      {useGlobalGlass && <IosGlassBackdrop />}
      <div className="relative z-10 min-h-screen">{children}</div>
      <PullToRefresh onRefresh={handleAppRefresh} />
    </div>
  );
};

const MAINTENANCE_EXEMPT_PATHS = ['/admin', '/login', '/signup', '/reset-password'];

const MaintenanceGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  const { data: settings } = useSWR('system-maintenance', fetchMaintenanceSettings, {
    revalidateOnFocus: true,
    refreshInterval: 60_000,
  });
  const [isAdmin, setIsAdmin] = React.useState(false);

  React.useEffect(() => {
    if (!settings?.maintenance_mode || pathname.startsWith('/admin')) return;
    let alive = true;
    const checkAdmin = async () => {
      if (!supabase) {
        if (alive) setIsAdmin(false);
        return;
      }
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      const admin = user ? await verifyAdmin(user.email, user.id) : null;
      if (alive) setIsAdmin(Boolean(admin));
    };
    void checkAdmin();
    return () => {
      alive = false;
    };
  }, [pathname, settings?.maintenance_mode]);

  const isExempt = MAINTENANCE_EXEMPT_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

  if (!settings?.maintenance_mode || isExempt || isAdmin) return <>{children}</>;
  return <MaintenancePage message={settings?.maintenance_message} />;
};

export default function App() {
  const customDomainHost =
    typeof window !== 'undefined' && !isPlatformHost(window.location.hostname)
      ? window.location.hostname
      : '';

  if (customDomainHost) {
    return (
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route path="*" element={<PublicWebsitePage customDomain={customDomainHost} />} />
          </Routes>
        </BrowserRouter>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AppShell>
          <SplashScreen />
          <ScrollToTop />
          <AuthSynchronizer />
          <MaintenanceGate>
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
          <Route path="/admin" element={<AdminRoute />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="users" element={<Guard section="users"><AdminUsersPage /></Guard>} />
            <Route path="businesses" element={<Guard section="businesses"><AdminBusinessesPage /></Guard>} />
            <Route path="pages" element={<Guard section="pages"><AdminPagesPage /></Guard>} />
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
            <Route path="settings" element={<Guard section="settings"><AdminSettingsPage /></Guard>} />
            <Route path="manage-admins" element={<Guard section="manage-admins"><AdminManageAdminsPage /></Guard>} />
          </Route>
          <Route path="/templates/detail/:templateId" element={<TemplateDetailPage />} />
          <Route path="/templates/preview/:templateId" element={<TemplatePreviewPage />} />

          {/* Auth & Onboarding */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          {/* The old onboarding wizard was removed; old links now lead to the
              Create Website flow. */}
          <Route path="/onboarding" element={<Navigate to="/dashboard/websites/new" replace />} />

          {/* Dashboard & Admin */}
            <Route path="/dashboard" element={<DashboardLayout />}>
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
          <Route path="/site/:slug" element={<PublicWebsitePage />} />
          <Route path="/:username" element={<PublicProfilePage />} />

          {/* Catch all fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </MaintenanceGate>
        </AppShell>
      </BrowserRouter>
    </MotionConfig>
  );
}
