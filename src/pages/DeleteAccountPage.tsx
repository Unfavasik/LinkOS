import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Trash2,
  Clock,
  ShieldAlert,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  LogOut,
  AlertTriangle,
  Database,
  Globe,
  ShoppingBag,
  BarChart3,
  Image as ImageIcon,
  FileText,
  Loader2,
  Lock,
} from 'lucide-react';
import { PublicNavbar } from '../components/common/PublicNavbar';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { Footer } from '../components/ui/footer-section';
import { IosIcon } from '../components/common/IosIcon';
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
  { icon: Globe, label: 'All published & draft websites, custom links, and QR standees' },
  { icon: ShoppingBag, label: 'All products, service menus, pricing, and offers' },
  { icon: FileText, label: 'Orders, customer contact lists, and live queue records' },
  { icon: BarChart3, label: 'Storefront analytics, page views, and click history' },
  { icon: ImageIcon, label: 'Uploaded logos, cover banners, product photos, and gallery images' },
  { icon: Database, label: 'Your Linkos profile, preferences, and support ticket history' },
];

export const DeleteAccountPage: React.FC<DeleteAccountPageProps> = ({ standalone = false }) => {
  const navigate = useNavigate();
  const goBack = useSmartBack(standalone ? '/legal' : '/dashboard/settings');
  const [loading, setLoading] = useState(true);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [accountHandle, setAccountHandle] = useState<string>('');
  const [pendingRequest, setPendingRequest] = useState<AccountDeletionRequest | null>(null);

  const [selectedReason, setSelectedReason] = useState<string>(DELETION_REASONS[0].id);
  const [details, setDetails] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [confirmText, setConfirmText] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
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
        setPendingRequest(null);
        return;
      }
      setIsSignedIn(true);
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

  const canSubmit =
    acknowledged &&
    confirmText.trim().toUpperCase() === 'DELETE' &&
    !submitting;

  const handleSubmitDeletion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setErrorMsg(null);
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
      setNoticeMsg(
        `Your account deletion request has been received. All of your data will be permanently removed within ${DELETION_GRACE_DAYS} days.`,
      );
      setConfirmText('');
      setAcknowledged(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit deletion request.');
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
      setNoticeMsg('Deletion request cancelled. Your account and data have been kept active.');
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

  const content = (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      <SeoHead
        title="Delete Account — Linkos"
        description="Submit a permanent account deletion request. All account and storefront data is permanently deleted within 7 days."
      />

      {/* Back navigation */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => goBack()}
          className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#6B7280] hover:text-[#1C1C1E] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{standalone ? 'Back to Policies' : 'Back to Settings'}</span>
        </button>
        <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#FF3B30]">
          {DELETION_GRACE_DAYS}-Day Deletion Window
        </span>
      </div>

      {/* Header card */}
      <section className="rounded-2xl bg-white border border-[#E5E5EA] p-6 sm:p-7">
        <div className="flex items-start gap-4">
          <IosIcon icon={Trash2} color="red" size="feature" />
          <div className="min-w-0 flex-1">
            <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.02em] text-[#111827] leading-tight">
              Delete Your Account
            </h1>
            <p className="mt-1.5 text-[14.5px] text-[#3C3C43] leading-[1.5]">
              When you apply for account deletion, your public pages go offline immediately and all of your data is permanently erased within{' '}
              <strong className="font-semibold text-[#111827]">{DELETION_GRACE_DAYS} days</strong>.
            </p>
          </div>
        </div>

        {/* 3-Step 7-Day Timeline */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-5 border-t border-[#E5E5EA]">
          <div className="rounded-xl bg-[#F2F2F7] p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#007AFF]">Step 1 · Today</p>
            <p className="mt-1 text-[14px] font-semibold text-[#1C1C1E]">Request Logged</p>
            <p className="mt-0.5 text-[12.5px] text-[#6B7280] leading-[1.4]">
              Your live pages and QR links are unpublished immediately.
            </p>
          </div>
          <div className="rounded-xl bg-[#F2F2F7] p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#FF9500]">Step 2 · Days 1–7</p>
            <p className="mt-1 text-[14px] font-semibold text-[#1C1C1E]">7-Day Grace Window</p>
            <p className="mt-0.5 text-[12.5px] text-[#6B7280] leading-[1.4]">
              Cancel anytime before day 7 to restore your account intact.
            </p>
          </div>
          <div className="rounded-xl bg-[#FF3B30]/[0.07] border border-[#FF3B30]/20 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#FF3B30]">Step 3 · Day 7</p>
            <p className="mt-1 text-[14px] font-semibold text-[#1C1C1E]">Permanent Removal</p>
            <p className="mt-0.5 text-[12.5px] text-[#6B7280] leading-[1.4]">
              All records and media are permanently deleted.
            </p>
          </div>
        </div>
      </section>

      {/* Status notices */}
      {noticeMsg && (
        <div
          role="status"
          className="rounded-2xl border border-[#34C759]/35 bg-white p-4 flex items-start gap-3"
        >
          <CheckCircle2 className="w-5 h-5 text-[#34C759] shrink-0 mt-0.5" />
          <p className="text-[14px] font-medium text-[#1C1C1E] leading-[1.45]">{noticeMsg}</p>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-[#FF3B30]/35 bg-white p-4 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-[#FF3B30] shrink-0 mt-0.5" />
          <p className="text-[14px] font-medium text-[#FF3B30] leading-[1.45]">{errorMsg}</p>
        </div>
      )}

      {/* Main dynamic area */}
      {loading ? (
        <div className="rounded-2xl bg-white border border-[#E5E5EA] p-6 space-y-4" role="status" aria-label="Loading deletion status">
          <div className="flex items-start gap-3">
            <Skeleton className="w-10 h-10 rounded-xl shrink-0" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-5 w-48 rounded-md" />
              <Skeleton className="h-3.5 w-full rounded-md" />
              <Skeleton className="h-3.5 w-4/5 rounded-md" />
            </div>
          </div>
          <Skeleton className="h-11 w-44 rounded-xl" />
        </div>
      ) : loadError ? (
        <section className="rounded-2xl bg-white border border-[#E5E5EA] p-6 space-y-4">
          <div className="flex items-start gap-3">
            <IosIcon icon={AlertTriangle} color="orange" size="row" />
            <div>
              <h2 className="text-[17px] font-semibold text-[#1C1C1E]">
                Could not load deletion status
              </h2>
              <p className="mt-1 text-[14px] text-[#6B7280] leading-[1.5]">
                {loadError}
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => void loadDeletionState(() => true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-5 h-11 text-[14px] font-semibold text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-white" />
              <span>Retry</span>
            </button>
            <Link
              to="/help/contact"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/75 px-5 h-11 text-[14px] font-medium text-[#1C1C1E] transition-colors"
            >
              <span>Contact Support</span>
            </Link>
          </div>
        </section>
      ) : !isSignedIn ? (
        <section className="rounded-2xl bg-white border border-[#E5E5EA] p-6 space-y-5">
          <div className="flex items-start gap-3">
            <IosIcon icon={Lock} color="blue" size="row" />
            <div>
              <h2 className="text-[17px] font-semibold text-[#1C1C1E]">
                Sign in to verify your account
              </h2>
              <p className="mt-1 text-[14px] text-[#6B7280] leading-[1.5]">
                To protect your business from unauthorized deletion, please sign in with your Linkos account before submitting a 7-day deletion request.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              to={`/login?redirect=${encodeURIComponent(standalone ? '/delete-account' : '/dashboard/delete-account')}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-5 h-11 text-[14px] font-semibold text-white transition-colors"
            >
              <span>Sign In to Delete Account</span>
              <ArrowRight className="w-4 h-4 text-white" />
            </Link>
            <Link
              to="/help/contact"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/75 px-5 h-11 text-[14px] font-medium text-[#1C1C1E] transition-colors"
            >
              <span>Need help? Contact Support</span>
            </Link>
          </div>
        </section>
      ) : pendingRequest && countdown ? (
        /* Active 7-day countdown state */
        <section className="rounded-2xl bg-white border-2 border-[#FF3B30]/40 p-6 sm:p-7 space-y-5">
          <div className="flex items-start gap-3.5">
            <IosIcon icon={Clock} color="red" size="feature" />
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#FF3B30]">
                Deletion Scheduled
              </p>
              <h2 className="mt-0.5 text-[20px] font-bold tracking-[-0.01em] text-[#111827]">
                {countdown.isDue
                  ? 'Queued for permanent deletion'
                  : `${countdown.daysRemaining} day${countdown.daysRemaining === 1 ? '' : 's'}, ${countdown.hoursRemaining} hour${countdown.hoursRemaining === 1 ? '' : 's'} remaining`}
              </h2>
              <p className="mt-1 text-[14px] text-[#3C3C43] leading-[1.5]">
                All data for{' '}
                <strong className="font-semibold text-[#111827]">
                  {accountHandle || 'your account'}
                </strong>{' '}
                is scheduled to be permanently deleted on{' '}
                <strong className="font-semibold text-[#111827]">{countdown.formattedDate}</strong>.
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#F2F2F7] border border-[#E5E5EA] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
            <div>
              <span className="text-[#6B7280] block text-[12px]">Request Reference</span>
              <span className="font-mono font-semibold text-[#1C1C1E] break-all">
                {pendingRequest.id}
              </span>
            </div>
            <div>
              <span className="text-[#6B7280] block text-[12px]">Scheduled Permanent Erase</span>
              <span className="font-semibold text-[#FF3B30]">{countdown.formattedDate}</span>
            </div>
            {pendingRequest.reason && (
              <div className="sm:col-span-2">
                <span className="text-[#6B7280] block text-[12px]">Recorded Reason</span>
                <span className="font-medium text-[#1C1C1E]">{pendingRequest.reason}</span>
              </div>
            )}
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            {!countdown.isDue && (
              <button
                type="button"
                disabled={cancelling}
                onClick={handleCancelDeletion}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] disabled:opacity-60 px-5 h-11 text-[14px] font-semibold text-white transition-colors"
              >
                {cancelling ? (
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                ) : (
                  <RotateCcw className="w-4 h-4 text-white" />
                )}
                <span>{cancelling ? 'Restoring Account...' : 'Cancel Deletion & Keep Account'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/75 px-5 h-11 text-[14px] font-medium text-[#1C1C1E] transition-colors"
            >
              <LogOut className="w-4 h-4 text-[#6B7280]" />
              <span>Sign Out</span>
            </button>
          </div>
        </section>
      ) : (
        /* Deletion application form */
        <form onSubmit={handleSubmitDeletion} className="space-y-5">
          {/* What gets deleted */}
          <section className="rounded-2xl bg-white border border-[#E5E5EA] p-6 space-y-4">
            <div className="flex items-center gap-3">
              <IosIcon icon={ShieldAlert} color="orange" size="row" />
              <div>
                <h2 className="text-[16px] font-semibold text-[#1C1C1E]">
                  What will be permanently deleted
                </h2>
                <p className="text-[13px] text-[#6B7280]">
                  After the 7-day window ends, none of the data below can be recovered.
                </p>
              </div>
            </div>

            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DATA_SCOPE_ITEMS.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="flex items-start gap-2.5 rounded-xl bg-[#F2F2F7] p-3 text-[13px] text-[#3C3C43] leading-[1.4]"
                >
                  <Icon className="w-4 h-4 text-[#FF3B30] shrink-0 mt-0.5" />
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Reason selection */}
          <section className="rounded-2xl bg-white border border-[#E5E5EA] p-6 space-y-4">
            <div>
              <h2 className="text-[16px] font-semibold text-[#1C1C1E]">
                Why are you leaving?
              </h2>
              <p className="text-[13px] text-[#6B7280] mt-0.5">
                Optional — helps us improve Linkos for other business owners.
              </p>
            </div>

            <div className="space-y-2">
              {DELETION_REASONS.map((r) => {
                const checked = selectedReason === r.id;
                return (
                  <label
                    key={r.id}
                    className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 cursor-pointer transition-colors ${
                      checked
                        ? 'border-[#007AFF] bg-[#007AFF]/[0.06]'
                        : 'border-[#E5E5EA] bg-white hover:bg-[#F9F9FB]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="deletion-reason"
                      value={r.id}
                      checked={checked}
                      onChange={() => setSelectedReason(r.id)}
                      className="h-4 w-4 accent-[#007AFF]"
                    />
                    <span className="text-[14px] font-medium text-[#1C1C1E]">{r.label}</span>
                  </label>
                );
              })}
            </div>

            <div>
              <label
                htmlFor="deletion-details"
                className="block text-[13px] font-medium text-[#3C3C43] mb-1.5"
              >
                Additional notes (optional)
              </label>
              <textarea
                id="deletion-details"
                rows={3}
                maxLength={1000}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Share anything we could have done better..."
                className="w-full rounded-xl border border-[#E5E5EA] bg-white px-3.5 py-2.5 text-[14px] text-[#1C1C1E] placeholder:text-[#9CA3AF] focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 outline-hidden resize-none"
              />
            </div>
          </section>

          {/* Final safety confirmation */}
          <section className="rounded-2xl bg-white border border-[#FF3B30]/35 p-6 space-y-4">
            <h2 className="text-[16px] font-semibold text-[#1C1C1E]">
              Confirm permanent deletion request
            </h2>

            {accountHandle && (
              <p className="text-[13px] text-[#6B7280]">
                Signed in as <strong className="font-semibold text-[#1C1C1E]">{accountHandle}</strong>
              </p>
            )}

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(e) => setAcknowledged(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-[#FF3B30]"
              />
              <span className="text-[13.5px] text-[#3C3C43] leading-[1.45]">
                I understand my public pages will be taken offline immediately and all my data will be permanently deleted within{' '}
                <strong className="font-semibold text-[#1C1C1E]">{DELETION_GRACE_DAYS} days</strong> unless I cancel before then.
              </span>
            </label>

            <div>
              <label
                htmlFor="confirm-delete-word"
                className="block text-[13px] font-medium text-[#3C3C43] mb-1.5"
              >
                Type <span className="font-mono font-bold text-[#FF3B30]">DELETE</span> to confirm
              </label>
              <input
                id="confirm-delete-word"
                type="text"
                autoComplete="off"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="Type DELETE"
                className="w-full sm:max-w-xs rounded-xl border border-[#E5E5EA] bg-white px-3.5 py-2.5 text-[14px] font-mono font-semibold text-[#1C1C1E] placeholder:font-sans placeholder:font-normal placeholder:text-[#9CA3AF] focus:border-[#FF3B30] focus:ring-2 focus:ring-[#FF3B30]/20 outline-hidden"
              />
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <button
                type="submit"
                disabled={!canSubmit}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF3B30] hover:bg-[#E02E24] disabled:opacity-45 disabled:cursor-not-allowed px-5 h-11 text-[14px] font-semibold text-white transition-colors"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                ) : (
                  <Trash2 className="w-4 h-4 text-white" />
                )}
                <span>
                  {submitting ? 'Submitting Request...' : 'Apply for Account Deletion (7 Days)'}
                </span>
              </button>

              <Link
                to={standalone ? '/' : '/dashboard/settings'}
                className="inline-flex items-center justify-center rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/75 px-5 h-11 text-[14px] font-medium text-[#1C1C1E] transition-colors"
              >
                Keep My Account
              </Link>
            </div>
          </section>
        </form>
      )}
    </div>
  );

  if (standalone) {
    return (
      <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] flex flex-col">
        <PublicNavbar />
        <main className="flex-1 w-full px-4 sm:px-6 pt-8 pb-24 md:pb-12">{content}</main>
        <Footer />
        <MobileTabBar active="" />
      </div>
    );
  }

  return content;
};

export default DeleteAccountPage;
