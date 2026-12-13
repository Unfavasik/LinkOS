import React, { useEffect, useState } from 'react';
import useSWR from 'swr';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Archive,
  Bug,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Inbox,
  Lightbulb,
  LockKeyhole,
  MessageCircle,
  MessageSquareHeart,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  UserRound,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { PublicNavbar } from '../components/common/PublicNavbar';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { SeoHead } from '../components/common/SeoHead';
import { ScrollProgressBar } from '../components/landing/ScrollMotion';
import { fetchFeedbackTracking, fetchMyFeedback, type FeedbackItem } from '../lib/feedback';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STATUS_STYLES: Record<string, { badge: string; icon: LucideIcon; label: string }> = {
  new: { badge: 'border-blue-200 bg-blue-50 text-blue-700', icon: Inbox, label: 'Received' },
  reviewed: { badge: 'border-amber-200 bg-amber-50 text-amber-800', icon: Clock3, label: 'In review' },
  planned: { badge: 'border-violet-200 bg-violet-50 text-violet-700', icon: Lightbulb, label: 'Planned' },
  resolved: { badge: 'border-emerald-200 bg-emerald-50 text-emerald-700', icon: CheckCircle2, label: 'Resolved' },
  archived: { badge: 'border-slate-200 bg-slate-100 text-slate-600', icon: Archive, label: 'Archived' },
};

const TYPE_ICONS: Record<string, LucideIcon> = {
  general: MessageSquareHeart,
  bug: Bug,
  feature_request: Lightbulb,
  testimonial: Star,
  complaint: MessageCircle,
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return date.toLocaleString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
  });
}

function feedbackLabel(value: string): string {
  return value.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function StatusBadge({ status }: { status: string }) {
  const meta = STATUS_STYLES[status] || STATUS_STYLES.new;
  const Icon = meta.icon;
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${meta.badge}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {meta.label}
    </span>
  );
}

function FeedbackCard({ item, copied, onCopy }: { item: FeedbackItem; copied: boolean; onCopy: (id: string) => void }) {
  const Icon = TYPE_ICONS[item.feedback_type] || MessageSquareHeart;
  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.035)] transition-shadow hover:shadow-[0_12px_30px_rgba(15,23,42,0.07)]">
      <div className="p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-[#007AFF] ring-1 ring-blue-100">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1 pt-0.5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h3 className="font-semibold text-slate-900">{feedbackLabel(item.feedback_type)} feedback</h3>
                <p className="mt-1 text-[12px] text-slate-500">Submitted {formatDate(item.created_at)}</p>
              </div>
              <StatusBadge status={item.status} />
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-slate-50 px-3.5 py-3 sm:px-4">
          <p className="whitespace-pre-wrap break-words text-[13px] leading-6 text-slate-700">{item.message}</p>
        </div>

        {item.admin_response ? (
          <div className="mt-4 rounded-xl border border-blue-100 bg-linear-to-br from-blue-50 to-indigo-50/70 p-4 sm:p-4.5">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#007AFF] shadow-sm ring-1 ring-blue-100">
                <Send className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-blue-700">Reply from the LinkOS team</p>
                <p className="mt-1.5 whitespace-pre-wrap break-words text-[13px] leading-6 text-slate-800">{item.admin_response}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-100 bg-amber-50/70 px-3.5 py-3 text-[12px] leading-5 text-amber-900">
            <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span>Thanks for helping us improve LinkOS. We&apos;ll post the team&apos;s reply here.</span>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
            <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
            Private reference
          </span>
          <button
            type="button"
            onClick={() => onCopy(item.id)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            aria-label={copied ? 'Reference copied' : 'Copy private feedback reference'}
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy reference'}
          </button>
        </div>
      </div>
    </article>
  );
}

export const MyFeedbackPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const reference = searchParams.get('reference')?.trim() || '';
  const [referenceDraft, setReferenceDraft] = useState(reference);
  const [referenceError, setReferenceError] = useState('');
  const [copiedReference, setCopiedReference] = useState<string | null>(null);

  useEffect(() => setReferenceDraft(reference), [reference]);

  const { data: viewer, isLoading: viewerLoading } = useSWR(
    'my-feedback-viewer',
    async () => {
      if (!isSupabaseConfigured || !supabase) return null;
      const { data, error } = await supabase.auth.getUser();
      return error ? null : data.user;
    },
    { revalidateOnFocus: true },
  );

  const {
    data: myItems,
    error: inboxError,
    isLoading: inboxLoading,
    mutate: refreshInbox,
  } = useSWR(
    viewer?.id ? ['my-feedback', viewer.id] : null,
    fetchMyFeedback,
    { refreshInterval: 20_000, revalidateOnFocus: true },
  );

  const validReference = UUID_RE.test(reference) ? reference : '';
  const {
    data: tracked,
    error: trackingError,
    isLoading: trackingLoading,
    mutate: refreshTracking,
  } = useSWR(
    validReference ? ['feedback-tracking', validReference] : null,
    () => fetchFeedbackTracking(validReference),
    { refreshInterval: 20_000, revalidateOnFocus: true },
  );

  const pendingCount = myItems?.filter((item) => !item.admin_response && item.status !== 'archived').length ?? 0;
  const repliedCount = myItems?.filter((item) => Boolean(item.admin_response)).length ?? 0;
  const TrackedIcon = tracked ? TYPE_ICONS[tracked.feedback_type] || MessageSquareHeart : MessageSquareHeart;

  const handleTrack = (event: React.FormEvent) => {
    event.preventDefault();
    const value = referenceDraft.trim();
    if (!UUID_RE.test(value)) {
      setReferenceError('That reference does not look complete. Paste the full ID from your thank-you screen.');
      return;
    }
    setReferenceError('');
    setSearchParams({ reference: value });
  };

  const clearReference = () => {
    setReferenceDraft('');
    setReferenceError('');
    setSearchParams({});
  };

  const copyReference = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedReference(id);
      window.setTimeout(() => setCopiedReference((current) => current === id ? null : current), 1800);
    } catch {
      setReferenceDraft(id);
      setReferenceError('Clipboard access is unavailable. The reference has been placed in the tracker field.');
    }
  };

  const pasteReference = async () => {
    try {
      if (!navigator.clipboard?.readText) throw new Error('Clipboard is unavailable');
      const value = (await navigator.clipboard.readText()).trim();
      if (!value) throw new Error('Clipboard is empty');
      setReferenceDraft(value);
      setReferenceError('');
    } catch {
      setReferenceError('Clipboard access was blocked. Paste the reference into the field instead.');
    }
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F4F7FC] font-sans text-[#172033]">
      <SeoHead title="My Feedback & Replies | Linkos" description="Track your LinkOS feedback and read replies from the team." />
      <ScrollProgressBar />
      <PublicNavbar />

      <main className="mx-auto max-w-5xl px-4 pb-28 pt-5 sm:px-6 md:pb-14">
        <Link to="/help" className="group inline-flex items-center gap-2 rounded-lg py-2 text-[13px] font-medium text-slate-500 transition hover:text-[#007AFF]">
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
          Help Center
        </Link>

        <header className="relative mt-3 overflow-hidden rounded-[26px] bg-linear-to-br from-[#087DFF] via-[#356EEB] to-[#6357D9] px-5 py-7 text-white shadow-[0_18px_48px_rgba(43,98,224,0.22)] sm:px-8 sm:py-9">
          <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border-[36px] border-white/[0.08]" />
          <div className="pointer-events-none absolute -bottom-32 right-36 h-64 w-64 rounded-full bg-white/[0.06] blur-2xl" />
          <div className="relative flex items-start gap-4 sm:gap-5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15 shadow-inner backdrop-blur sm:h-14 sm:w-14">
              <MessageSquareHeart className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
            </div>
            <div className="min-w-0 max-w-2xl">
              <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/75">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                LinkOS feedback center
              </p>
              <h1 className="mt-2 text-[27px] font-bold leading-tight tracking-[-0.035em] text-white sm:text-[34px]">Feedback, followed through.</h1>
              <p className="mt-2 max-w-xl text-[13px] leading-6 text-white/85 sm:text-[14px]">
                Keep track of what you shared and see the LinkOS team&apos;s reply in one place.
              </p>
            </div>
          </div>
          <div className="relative mt-5 flex items-center gap-2 text-[11px] font-medium text-white/80 sm:ml-[4.75rem]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            {viewer?.id ? 'Your signed-in submissions stay linked to your account.' : 'No account needed to track a submission with its private reference.'}
          </div>
        </header>

        {viewer?.id && (
          <section className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3" aria-label="Feedback summary">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm sm:p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400">Shared</p>
              <p className="mt-1 text-[22px] font-bold tracking-tight text-slate-900">{myItems?.length ?? '—'}</p>
              <p className="text-[11px] text-slate-500">submissions</p>
            </div>
            <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-3.5 shadow-sm sm:p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-amber-700/70">In progress</p>
              <p className="mt-1 text-[22px] font-bold tracking-tight text-amber-900">{myItems ? pendingCount : '—'}</p>
              <p className="text-[11px] text-amber-800/70">awaiting reply</p>
            </div>
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3.5 shadow-sm sm:p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-emerald-700/70">Answered</p>
              <p className="mt-1 text-[22px] font-bold tracking-tight text-emerald-900">{myItems ? repliedCount : '—'}</p>
              <p className="text-[11px] text-emerald-800/70">team replies</p>
            </div>
          </section>
        )}

        <section className="mt-4 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.035)]" aria-labelledby="track-feedback-heading">
          <div className="grid md:grid-cols-[minmax(0,1fr)_250px]">
            <div className="p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#007AFF]">
                  <Search className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 id="track-feedback-heading" className="text-[17px] font-bold tracking-tight text-slate-900">Track a submission</h2>
                  <p className="mt-1 text-[12px] leading-5 text-slate-500">Have a reference ID? Check the status and read the latest reply.</p>
                </div>
              </div>

              <form onSubmit={handleTrack} className="mt-4 flex flex-col gap-2 sm:flex-row">
                <label htmlFor="feedback-reference" className="sr-only">Private feedback reference ID</label>
                <input
                  id="feedback-reference"
                  type="text"
                  value={referenceDraft}
                  onChange={(event) => {
                    setReferenceDraft(event.target.value);
                    if (referenceError) setReferenceError('');
                  }}
                  placeholder="Paste your feedback reference ID"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-invalid={Boolean(referenceError)}
                  aria-describedby={referenceError ? 'reference-help' : 'reference-hint'}
                  className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 font-mono text-[12px] text-slate-800 outline-none transition placeholder:font-sans placeholder:text-[12px] placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={pasteReference}
                    className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 text-[12px] font-semibold text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:flex-none"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Paste
                  </button>
                  <button type="submit" className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#087DFF] px-4 text-[13px] font-bold text-white shadow-sm transition hover:bg-[#0069E6] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20 sm:flex-none">
                    Check status
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </form>
              {referenceError && <p id="reference-help" role="alert" className="mt-2 text-[12px] font-medium text-red-600">{referenceError}</p>}
              {!referenceError && <p id="reference-hint" className="mt-2 text-[11px] text-slate-400">The full reference is shown on your feedback thank-you screen.</p>}

              {reference && !validReference && (
                <div role="alert" className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[12px] leading-5 text-amber-900">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  That reference ID is incomplete or invalid. Check the ID and try again.
                </div>
              )}
              {validReference && trackingLoading && (
                <div className="mt-4 flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-[12px] text-slate-500" aria-live="polite">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
                  Checking your feedback…
                </div>
              )}
              {validReference && trackingError && (
                <div className="mt-4 flex items-start justify-between gap-3 rounded-xl border border-red-100 bg-red-50 p-3 text-[12px] text-red-700" role="alert">
                  <span>We couldn&apos;t load this feedback right now. Please try again.</span>
                  <button type="button" onClick={() => void refreshTracking()} className="shrink-0 font-semibold underline">Retry</button>
                </div>
              )}
              {validReference && !trackingLoading && !trackingError && tracked === null && (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-[12px] leading-5 text-slate-600" role="status">
                  No submission was found for that reference. Make sure you copied the complete ID from your thank-you screen.
                </div>
              )}
              {validReference && tracked && (
                <article className="mt-4 overflow-hidden rounded-2xl border border-blue-100 bg-linear-to-br from-blue-50/80 to-white" aria-live="polite">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100/80 px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#007AFF] shadow-sm ring-1 ring-blue-100">
                        <TrackedIcon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="text-[13px] font-bold text-slate-900">{feedbackLabel(tracked.feedback_type)} feedback</h3>
                        <p className="mt-0.5 text-[11px] text-slate-500">Submitted {formatDate(tracked.created_at)}</p>
                      </div>
                    </div>
                    <StatusBadge status={tracked.status} />
                  </div>
                  <div className="p-4">
                    {tracked.admin_response ? (
                      <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-white p-3.5 shadow-sm">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#007AFF]">
                          <Send className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-blue-700">Reply from the LinkOS team</p>
                          <p className="mt-1.5 whitespace-pre-wrap break-words text-[13px] leading-6 text-slate-800">{tracked.admin_response}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-2.5 rounded-xl bg-white/80 p-3 text-[12px] leading-5 text-slate-600">
                        <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                        The team has received your feedback. We&apos;ll show their reply here as soon as it&apos;s ready.
                      </div>
                    )}
                    <button type="button" onClick={clearReference} className="mt-3 text-[11px] font-semibold text-[#007AFF] hover:underline">Clear reference</button>
                  </div>
                </article>
              )}
            </div>

            <aside className="border-t border-slate-100 bg-slate-50/70 p-5 md:border-l md:border-t-0 md:p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#007AFF] shadow-sm ring-1 ring-slate-200/80">
                <LockKeyhole className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-3 text-[13px] font-bold text-slate-900">Private by design</h3>
              <p className="mt-1.5 text-[12px] leading-5 text-slate-500">Your reference is a private key to this submission. Keep it somewhere safe and don&apos;t share it publicly.</p>
              <div className="mt-4 flex items-start gap-2 border-t border-slate-200/80 pt-3 text-[11px] leading-5 text-slate-500">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                We show only its status and the team&apos;s reply when you use this reference.
              </div>
            </aside>
          </div>
        </section>

        {viewer?.id ? (
          <section className="mt-7" aria-labelledby="my-feedback-list-heading">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3 px-0.5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#007AFF]">Your account</p>
                <h2 id="my-feedback-list-heading" className="mt-1 text-[20px] font-bold tracking-tight text-slate-900 sm:text-[22px]">Your feedback history</h2>
                <p className="mt-1 text-[12px] text-slate-500">Replies are saved here and stay linked to your account.</p>
              </div>
              <Link to="/help/feedback" className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-[12px] font-semibold text-slate-700 shadow-sm transition hover:border-blue-200 hover:text-[#007AFF]">
                Share feedback
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {inboxError ? (
              <div className="rounded-2xl border border-red-100 bg-white p-5 text-center shadow-sm" role="alert">
                <AlertCircle className="mx-auto h-6 w-6 text-red-500" aria-hidden="true" />
                <p className="mt-2 text-[13px] font-semibold text-slate-800">We couldn&apos;t load your feedback</p>
                <p className="mt-1 text-[12px] text-slate-500">Your submissions are still safe. Try loading them again.</p>
                <button type="button" onClick={() => void refreshInbox()} className="mt-3 rounded-lg bg-slate-900 px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-slate-700">Try again</button>
              </div>
            ) : inboxLoading || !myItems ? (
              <div className="space-y-3" aria-label="Loading feedback history" aria-live="polite">
                {[0, 1].map((key) => <div key={key} className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white" />)}
              </div>
            ) : myItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-9 text-center shadow-sm">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#007AFF]">
                  <Inbox className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-[15px] font-bold text-slate-900">Your feedback history starts here</h3>
                <p className="mx-auto mt-1 max-w-sm text-[12px] leading-5 text-slate-500">Share an idea, report a problem, or tell us what you think. We&apos;ll keep the conversation here.</p>
                <Link to="/help/feedback" className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-[#087DFF] px-4 text-[12px] font-bold text-white shadow-sm transition hover:bg-[#0069E6]">
                  <MessageSquareHeart className="h-4 w-4" aria-hidden="true" />
                  Send feedback
                </Link>
              </div>
            ) : (
              <div className="space-y-3.5">
                {myItems.map((item) => <FeedbackCard key={item.id} item={item} copied={copiedReference === item.id} onCopy={copyReference} />)}
              </div>
            )}
          </section>
        ) : !viewerLoading ? (
          <section className="mt-4 flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#007AFF]">
                <UserRound className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-[13px] font-bold text-slate-900">Want your feedback history on every device?</h2>
                <p className="mt-1 text-[12px] leading-5 text-slate-500">Sign in to link future submissions to your account. Guests can always use a private reference.</p>
              </div>
            </div>
            <Link to="/login" className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-4 text-[12px] font-bold text-blue-700 transition hover:bg-blue-100">
              Sign in
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </section>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-white/70 px-4 py-3 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />Your feedback stays private.</span>
          <Link to="/help/feedback" className="inline-flex items-center gap-1 font-semibold text-[#007AFF] hover:underline">Send another message <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
        </div>
      </main>

      <MobileTabBar active="Resources" />
    </div>
  );
};
