import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Database,
  FileText,
  Globe,
  Image as ImageIcon,
  Loader2,
  Lock,
  LogOut,
  RotateCcw,
  ShoppingBag,
} from 'lucide-react';
import { PublicNavbar } from '../components/common/PublicNavbar';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { Footer } from '../components/ui/footer-section';
import { DeleteAccountSheet } from '../components/common/DeleteAccountSheet';
import { Skeleton } from '../components/common/Skeleton';
import { SeoHead } from '../components/common/SeoHead';
import { StorageService } from '../lib/storage';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { formatAccountHandle } from '../lib/accountUsername';
import {
  DELETION_GRACE_DAYS,
  DELETION_REASONS,
  cancelAccountDeletionRequest,
  getDeletionCountdown,
  getMyAccountDeletionRequest,
  submitAccountDeletionRequest,
  type AccountDeletionRequest,
} from '../lib/accountDeletion';
import { useSmartBack } from '../hooks/useSmartBack';

interface DeleteAccountPageProps {
  standalone?: boolean;
}

const DATA_SCOPE_ITEMS = [
  {
    icon: Globe,
    bg: 'bg-[#0A84FF]',
    label: 'Websites & custom links',
    sub: 'Published pages, drafts, and QR standees',
  },
  {
    icon: ShoppingBag,
    bg: 'bg-[#FF9F0A]',
    label: 'Products & menus',
    sub: 'All catalog items, pricing, and offers',
  },
  {
    icon: FileText,
    bg: 'bg-[#30D158]',
    label: 'Orders & queue records',
    sub: 'Customer inquiries and live booking lists',
  },
  {
    icon: BarChart3,
    bg: 'bg-[#5E5CE6]',
    label: 'Analytics & history',
    sub: 'Page views, QR scans, and click stats',
  },
  {
    icon: ImageIcon,
    bg: 'bg-[#BF5AF2]',
    label: 'Uploaded media',
    sub: 'Logos, banners, product & gallery photos',
  },
  {
    icon: Database,
    bg: 'bg-[#8E8E93]',
    label: 'Account & profile',
    sub: 'Preferences, plan status, and ticket history',
  },
];

export const DeleteAccountPage: React.FC<DeleteAccountPageProps> = ({ standalone = false }) => {
  const navigate = useNavigate();
  const goBack = useSmartBack(standalone ? '/legal' : '/dashboard/settings');
  const [loading, setLoading] = useState(true);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [accountEmail, setAccountEmail] = useState('');
  const [accountHandle, setAccountHandle] = useState('');
  const [pendingRequest, setPendingRequest] = useState<AccountDeletionRequest | null>(null);

  const [selectedReason, setSelectedReason] = useState<string>(DELETION_REASONS[0].id);
  const [details, setDetails] = useState('');

  const [sheetOpen, setSheetOpen] = useState(false);
  const [hasAutoOpened, setHasAutoOpened] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const loadDeletionState = React.useCallback(async (isAlive: () => boolean) => {
    setLoading(true);
    setLoadError(null);
    setErrorMsg(null);
    try {
      let user = StorageService.getActiveUser();
      let sessionUser: { id: string; email?: string | null; user_metadata?: Record<string, unknown> | null } | null = null;
      if (isSupabaseConfigured && supabase) {
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) {
          throw new Error(sessionError.message || 'Unable to verify your session right now.');
        }
        if (data.session?.user) {
          sessionUser = data.session.user;
          user = {
            id: data.session.user.id,
            email: data.session.user.email || '',
            username: user?.id === data.session.user.id ? user.username : undefined,
            business_name: user?.id === data.session.user.id ? user.business_name : undefined,
          };
        } else {
          user = null;
        }
      }
      if (!isAlive()) return;
      if (!user) {
        setIsSignedIn(false);
        setAccountEmail('');
        setPendingRequest(null);
        return;
      }
      setIsSignedIn(true);
      setAccountEmail(user.email || '');
      const identity = await StorageService.resolveViewerIdentity(
        sessionUser ?? { id: user.id, email: user.email },
      );
      if (isAlive()) {
        setAccountHandle(
          identity.handle ||
            formatAccountHandle({
              accountUsername: user.username,
              displayName: user.business_name,
              fallback: 'your account',
            }),
        );
      }
      const req = await getMyAccountDeletionRequest();
      if (isAlive()) setPendingRequest(req);
    } catch (err) {
      if (isAlive()) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to check your account deletion status. Please try again.';
        setPendingRequest(null);
        setLoadError(msg);
        setErrorMsg(msg);
      }
    } finally {
      if (isAlive()) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    void loadDeletionState(() => alive);
    return () => {
      alive = false;
    };
  }, [loadDeletionState]);

  // Open the confirmation bottom sheet immediately when visiting /dashboard/delete-account
  // with an active signed-in account and no pending request, matching the 21st.dev UX.
  useEffect(() => {
    if (!standalone && !loading && !loadError && isSignedIn && !pendingRequest && !hasAutoOpened) {
      setHasAutoOpened(true);
      setSheetOpen(true);
    }
  }, [standalone, loading, loadError, isSignedIn, pendingRequest, hasAutoOpened]);

  const handleConfirmDeletion = async () => {
    setErrorMsg(null);
    setSheetError(null);
    setNoticeMsg(null);
    setSubmitting(true);
    try {
      const reasonLabel =
        DELETION_REASONS.find((r) => r.id === selectedReason)?.label || selectedReason;
      const req = await submitAccountDeletionRequest({
        reason: reasonLabel,
        details,
      });
      setPendingRequest(req);
      setSheetOpen(false);
      setNoticeMsg(
        `Deletion request received. Your data will be permanently removed within ${DELETION_GRACE_DAYS} days.`,
      );
    } catch (err) {
      setSheetError(err instanceof Error ? err.message : 'Unable to submit deletion request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelDeletion = async () => {
    setErrorMsg(null);
    setNoticeMsg(null);
    setCancelling(true);
    try {
      await cancelAccountDeletionRequest();
      setPendingRequest(null);
      setNoticeMsg('Deletion request cancelled. Your account remains active.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not cancel the deletion request.');
    } finally {
      setCancelling(false);
    }
  };

  const handleSignOut = () => {
    StorageService.logout();
    navigate('/');
  };

  const countdown = pendingRequest
    ? getDeletionCountdown(pendingRequest.scheduled_purge_at)
    : null;

  const confirmTarget = accountEmail.trim() || 'DELETE';

  const cardSurface =
    'd21-settings-card rounded-[18px] bg-white dark:bg-[#141416] overflow-hidden';

  const content = (
    <div
      className={`w-full max-w-[540px] mx-auto px-4 ${
        standalone ? 'pt-6 pb-20' : 'pt-3 pb-16'
      } space-y-5`}
    >
      <SeoHead
        title="Delete Account — Linkos"
        description="Submit a permanent account deletion request. All account and storefront data is permanently deleted within 7 days."
      />

      {/* Header bar matching Settings / Account */}
      <div className="relative flex items-center justify-center min-h-[44px]">
        <button
          type="button"
          onClick={() => goBack()}
          aria-label={standalone ? 'Back to policies' : 'Back to settings'}
          className="absolute left-0 w-9 h-9 rounded-full flex items-center justify-center bg-white dark:bg-[#141416] text-[#17181c] dark:text-white shadow-[0_0_0_1px_rgba(16,21,36,0.08),0_2px_8px_rgba(17,27,51,0.06)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)] hover:bg-[#f2f3f5] dark:hover:bg-[#1c1c20] active:scale-[0.96] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b8cf2]"
        >
          <ChevronLeft className="w-[18px] h-[18px]" strokeWidth={2} />
        </button>
        <h1 className="d21-display text-[17px] font-semibold tracking-[-0.02em] text-[#17181c] dark:text-white">
          Delete account
        </h1>
      </div>

      {/* Status notices */}
      {noticeMsg && (
        <div
          role="status"
          className={`${cardSurface} p-4 flex items-start gap-3`}
        >
          <CheckCircle2 className="w-[18px] h-[18px] text-[#30D158] shrink-0 mt-0.5" />
          <p className="text-[13.5px] font-medium text-[#17181c] dark:text-white leading-[1.45]">
            {noticeMsg}
          </p>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className={`${cardSurface} p-4 flex items-start gap-3`}
        >
          <AlertTriangle className="w-[18px] h-[18px] text-[#FF3B30] dark:text-[#ff6b63] shrink-0 mt-0.5" />
          <p className="text-[13.5px] font-medium text-[#d9363e] dark:text-[#ff6b63] leading-[1.45]">
            {errorMsg}
          </p>
        </div>
      )}

      {/* Main dynamic area */}
      {loading ? (
        <div className={`${cardSurface} p-5 space-y-4`} role="status" aria-label="Loading deletion status">
          <div className="flex items-center gap-3">
            <Skeleton className="w-8 h-8 rounded-[9px] shrink-0" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-4 w-40 rounded-md" />
              <Skeleton className="h-3 w-full rounded-md" />
            </div>
          </div>
          <Skeleton className="h-11 w-full rounded-full" />
        </div>
      ) : loadError ? (
        <section className={`${cardSurface} p-5 space-y-4`}>
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 rounded-[8px] bg-[#FF9F0A] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-[15px] h-[15px] text-white" strokeWidth={2.2} />
            </div>
            <div>
              <h2 className="text-[15.5px] font-semibold text-[#17181c] dark:text-white">
                Could not load status
              </h2>
              <p className="mt-1 text-[13.5px] text-[#646b78] dark:text-[#98989f] leading-[1.45]">
                {loadError}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => void loadDeletionState(() => true)}
              className="d21-btn-primary h-[44px] rounded-full text-[14px] font-semibold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retry</span>
            </button>
            <Link
              to="/help/contact"
              className="h-[44px] rounded-full bg-[#f2f3f5] dark:bg-[#232327] text-[#17181c] dark:text-white text-[14px] font-semibold inline-flex items-center justify-center hover:bg-[#e5e8ed] dark:hover:bg-[#2c2c32] transition-colors"
            >
              Support
            </Link>
          </div>
        </section>
      ) : !isSignedIn ? (
        <section className={`${cardSurface} p-5 space-y-4`}>
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 rounded-[8px] bg-[#0A84FF] flex items-center justify-center shrink-0">
              <Lock className="w-[15px] h-[15px] text-white" strokeWidth={2.2} />
            </div>
            <div>
              <h2 className="text-[15.5px] font-semibold text-[#17181c] dark:text-white">
                Sign in to continue
              </h2>
              <p className="mt-1 text-[13.5px] text-[#646b78] dark:text-[#98989f] leading-[1.45]">
                Verify your identity by signing in before requesting account deletion. Your data is removed after a {DELETION_GRACE_DAYS}-day window.
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <Link
              to={`/login?redirect=${encodeURIComponent(standalone ? '/delete-account' : '/dashboard/delete-account')}`}
              className="d21-btn-primary w-full sm:w-auto sm:flex-1 h-[46px] min-h-[46px] shrink-0 rounded-full text-[14.5px] font-semibold text-white inline-flex items-center justify-center gap-2"
            >
              <span>Sign in</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/help/contact"
              className="w-full sm:w-auto h-[46px] min-h-[46px] shrink-0 px-5 rounded-full bg-[#f2f3f5] dark:bg-[#232327] text-[#17181c] dark:text-white text-[14.5px] font-semibold inline-flex items-center justify-center hover:bg-[#e5e8ed] dark:hover:bg-[#2c2c32] transition-colors"
            >
              Contact support
            </Link>
          </div>
        </section>
      ) : pendingRequest && countdown ? (
        /* Active 7-day deletion countdown */
        <div className="space-y-4">
          <section className={`${cardSurface} p-5 space-y-4`}>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-[9px] bg-[#FF3B30] flex items-center justify-center shrink-0">
                <Clock className="w-[17px] h-[17px] text-white" strokeWidth={2.1} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-semibold text-[#d9363e] dark:text-[#ff6b63]">
                  Deletion scheduled
                </p>
                <h2 className="d21-display mt-0.5 text-[19px] font-semibold tracking-[-0.02em] text-[#17181c] dark:text-white">
                  {countdown.isDue
                    ? 'Queued for permanent deletion'
                    : `${countdown.daysRemaining}d ${countdown.hoursRemaining}h remaining`}
                </h2>
                <p className="mt-1 text-[13.5px] text-[#646b78] dark:text-[#98989f] leading-[1.45]">
                  All data for{' '}
                  <strong className="font-medium text-[#17181c] dark:text-white">
                    {accountEmail || accountHandle || 'your account'}
                  </strong>{' '}
                  will be permanently deleted on{' '}
                  <strong className="font-medium text-[#17181c] dark:text-white">
                    {countdown.formattedDate}
                  </strong>
                  .
                </p>
              </div>
            </div>

            <div className="rounded-[13px] bg-[#f7f8fa] dark:bg-[#1c1c20] border border-[#e5e8ed] dark:border-white/[0.06] p-3.5 space-y-2.5 text-[13px]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#646b78] dark:text-[#8e8e93]">Reference</span>
                <span className="font-mono text-[#17181c] dark:text-white truncate max-w-[60%]">
                  {pendingRequest.id}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#646b78] dark:text-[#8e8e93]">Permanent erase</span>
                <span className="font-medium text-[#d9363e] dark:text-[#ff6b63]">
                  {countdown.formattedDate}
                </span>
              </div>
              {pendingRequest.reason && (
                <div className="flex items-start justify-between gap-3 pt-1 border-t border-[#e5e8ed] dark:border-white/[0.06]">
                  <span className="text-[#646b78] dark:text-[#8e8e93] shrink-0">Reason</span>
                  <span className="text-right text-[#17181c] dark:text-white">
                    {pendingRequest.reason}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              {!countdown.isDue && (
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={handleCancelDeletion}
                  className="d21-btn-primary w-full sm:w-auto sm:flex-1 h-[46px] min-h-[46px] shrink-0 rounded-full text-[14.5px] font-semibold text-white inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {cancelling ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RotateCcw className="w-4 h-4" />
                  )}
                  <span>{cancelling ? 'Restoring...' : 'Cancel deletion'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full sm:w-auto h-[46px] min-h-[46px] shrink-0 px-5 rounded-full bg-[#f2f3f5] dark:bg-[#232327] text-[#17181c] dark:text-white text-[14.5px] font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#e5e8ed] dark:hover:bg-[#2c2c32] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-[#646b78] dark:text-[#98989f]" />
                <span>Sign out</span>
              </button>
            </div>
          </section>
        </div>
      ) : (
        /* Clean grouped 21st.dev layout matching Account screen behind the Delete sheet */
        <div className="space-y-5">
          {/* Account summary card */}
          <section className="space-y-2">
            <p className="px-4 text-[13px] font-medium text-[#646b78] dark:text-[#8e8e93]">
              Your account
            </p>
            <div className={cardSurface}>
              <div className="relative flex items-center justify-between gap-3 px-4 py-[13px]">
                <span className="text-[15px] text-[#17181c] dark:text-white">Email</span>
                <span className="text-[15px] text-[#646b78] dark:text-[#98989f] truncate">
                  {accountEmail || '—'}
                </span>
                <span className="absolute bottom-0 left-4 right-0 h-px bg-[#e5e8ed] dark:bg-white/[0.07]" aria-hidden="true" />
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-[13px]">
                <span className="text-[15px] text-[#17181c] dark:text-white">Grace window</span>
                <span className="text-[15px] text-[#646b78] dark:text-[#98989f]">
                  {DELETION_GRACE_DAYS} days
                </span>
              </div>
            </div>
            <p className="px-4 text-[12.5px] leading-[1.45] text-[#9aa1ad] dark:text-[#6e6e75]">
              Your public pages go offline immediately. You can cancel anytime before day {DELETION_GRACE_DAYS}.
            </p>
          </section>

          {/* Grouped list: What gets deleted */}
          <section className="space-y-2">
            <p className="px-4 text-[13px] font-medium text-[#646b78] dark:text-[#8e8e93]">
              What will be deleted
            </p>
            <div className={cardSurface}>
              {DATA_SCOPE_ITEMS.map(({ icon: Icon, bg, label, sub }) => (
                <div
                  key={label}
                  className="relative flex items-center gap-3 px-4 py-[12px] last:[&>.d21-row-sep]:hidden"
                >
                  <span
                    className={`w-[28px] h-[28px] rounded-[8px] ${bg} flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]`}
                    aria-hidden="true"
                  >
                    <Icon className="w-[15px] h-[15px] text-white" strokeWidth={2} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] leading-[1.25] text-[#17181c] dark:text-white truncate">
                      {label}
                    </p>
                    <p className="text-[12.5px] leading-[1.35] text-[#646b78] dark:text-[#8e8e93] truncate">
                      {sub}
                    </p>
                  </div>
                  <span
                    className="d21-row-sep absolute bottom-0 left-[56px] right-0 h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
                    aria-hidden="true"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Optional reason selector */}
          <section className="space-y-2">
            <p className="px-4 text-[13px] font-medium text-[#646b78] dark:text-[#8e8e93]">
              Reason (optional)
            </p>
            <div className={cardSurface}>
              {DELETION_REASONS.map((r) => {
                const checked = selectedReason === r.id;
                return (
                  <label
                    key={r.id}
                    className="relative flex items-center justify-between gap-3 px-4 py-[12px] cursor-pointer hover:bg-[#f7f8fa] dark:hover:bg-white/[0.03] transition-colors last:[&>.d21-row-sep]:hidden"
                  >
                    <span className="text-[14.5px] text-[#17181c] dark:text-white">
                      {r.label}
                    </span>
                    <input
                      type="radio"
                      name="deletion-reason"
                      value={r.id}
                      checked={checked}
                      onChange={() => setSelectedReason(r.id)}
                      className="h-4 w-4 accent-[#d9363e] shrink-0"
                    />
                    <span
                      className="d21-row-sep absolute bottom-0 left-4 right-0 h-px bg-[#e5e8ed] dark:bg-white/[0.07]"
                      aria-hidden="true"
                    />
                  </label>
                );
              })}
              <div className="px-4 pb-4 pt-2 border-t border-[#e5e8ed] dark:border-white/[0.07]">
                <label htmlFor="deletion-details" className="sr-only">
                  Additional notes
                </label>
                <textarea
                  id="deletion-details"
                  rows={2}
                  maxLength={1000}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Optional feedback..."
                  className="w-full rounded-[12px] bg-[#f7f8fa] dark:bg-[#1c1c20] border border-[#e5e8ed] dark:border-white/[0.07] px-3.5 py-2.5 text-[14px] text-[#17181c] dark:text-white placeholder:text-[#9aa1ad] dark:placeholder:text-[#6e6e75] outline-none focus:border-[#2b8cf2] focus:ring-2 focus:ring-[#2b8cf2]/20 resize-none"
                />
              </div>
            </div>
          </section>

          {/* Standalone destructive card button — matches the dimmed card behind the bottom sheet */}
          <button
            type="button"
            onClick={() => {
              setSheetError(null);
              setSheetOpen(true);
            }}
            className={`${cardSurface} w-full px-4 py-[15px] text-left text-[15.5px] font-medium text-[#d9363e] dark:text-[#e55353] hover:bg-[#FF3B30]/[0.05] dark:hover:bg-[#FF453A]/[0.08] active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dc3545]/40`}
          >
            Delete account
          </button>
        </div>
      )}

      {/* Confirmation bottom sheet */}
      <DeleteAccountSheet
        open={sheetOpen}
        onClose={() => {
          if (!submitting) setSheetOpen(false);
        }}
        confirmValue={confirmTarget}
        submitting={submitting}
        error={sheetError}
        onConfirm={handleConfirmDeletion}
      />
    </div>
  );

  if (standalone) {
    return (
      <div className="min-h-screen bg-[#f7f8fa] dark:bg-[#000000] text-[#17181c] dark:text-white flex flex-col">
        <PublicNavbar />
        <main className="flex-1 w-full pb-20 md:pb-8">{content}</main>
        <Footer />
        <MobileTabBar active="" />
      </div>
    );
  }

  return content;
};

export default DeleteAccountPage;
