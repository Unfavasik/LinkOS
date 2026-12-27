import React, { useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Bug,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Copy,
  Inbox,
  Lightbulb,
  LockKeyhole,
  MessageCircle,
  MessageSquareHeart,
  PenSquare,
  Search,
  Send,
  ShieldCheck,
  Star,
  UserRound,
  X,
} from 'lucide-react';
import { PublicNavbar } from '../components/common/PublicNavbar';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { SeoHead } from '../components/common/SeoHead';
import { IosIcon, type IosIconColor } from '../components/common/IosIcon';
import { SkeletonListRows } from '../components/common/Skeleton';
import { FeedbackSidebar } from '../components/feedback/FeedbackSidebar';
import { ScrollProgressBar, ScrollReveal } from '../components/landing/ScrollMotion';
import { fetchFeedbackTracking, fetchMyFeedback, type FeedbackItem, type FeedbackStatus } from '../lib/feedback';
import { StorageService } from '../lib/storage';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type HistoryFilter = 'all' | 'replied' | 'pending';

const STATUS_STYLE: Record<FeedbackStatus | string, { label: string; cls: string }> = {
  new: { label: 'Received', cls: 'bg-[#007AFF]/10 border-[#007AFF]/25 text-[#007AFF]' },
  reviewed: { label: 'In Review', cls: 'bg-[#FF9500]/10 border-[#FF9500]/25 text-[#C96900]' },
  planned: { label: 'Planned', cls: 'bg-[#AF52DE]/10 border-[#AF52DE]/25 text-[#8944AB]' },
  resolved: { label: 'Resolved', cls: 'bg-[#34C759]/10 border-[#34C759]/25 text-[#248A3D]' },
  archived: { label: 'Archived', cls: 'bg-[#F2F2F7] border-[#E5E5EA] text-[#6B7280]' },
};

const TYPE_META: Record<string, { label: string; icon: React.ElementType; color: IosIconColor }> = {
  general: { label: 'General Feedback', icon: MessageSquareHeart, color: 'blue' },
  bug: { label: 'Bug Report', icon: Bug, color: 'red' },
  feature_request: { label: 'Feature Request', icon: Lightbulb, color: 'orange' },
  testimonial: { label: 'Testimonial', icon: Star, color: 'green' },
  complaint: { label: 'Complaint', icon: MessageCircle, color: 'purple' },
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return date.toLocaleString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getTypeMeta(type: string) {
  return (
    TYPE_META[type] ?? {
      label: type.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
      icon: MessageSquareHeart,
      color: 'blue' as IosIconColor,
    }
  );
}

function StatusPill({ status }: { status: string }) {
  const meta = STATUS_STYLE[status] ?? STATUS_STYLE.new;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-medium ${meta.cls}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />
      {meta.label}
    </span>
  );
}

function FeedbackCard({
  item,
  copied,
  onCopy,
}: {
  item: FeedbackItem;
  copied: boolean;
  onCopy: (id: string) => void;
}) {
  const meta = getTypeMeta(item.feedback_type);
  const rating = typeof item.rating === 'number' && item.rating > 0 ? Math.min(5, Math.round(item.rating)) : null;

  return (
    <article className="rounded-2xl border border-[#E5E5EA] bg-white overflow-hidden hover:border-[#C7C7CC] transition-colors">
      <div className="p-4 sm:p-5">
        {/* Top Row */}
        <div className="flex items-start gap-3.5">
          <IosIcon icon={meta.icon} color={meta.color} size="feature" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                  {meta.label}
                </h3>
                <StatusPill status={item.status} />
              </div>

              {rating !== null && (
                <div className="flex items-center gap-0.5 shrink-0" aria-label={`${rating} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`w-3.5 h-3.5 ${
                        n <= rating ? 'fill-[#FF9500] text-[#FF9500]' : 'text-[#D1D1D6]'
                      }`}
                      aria-hidden="true"
                    />
                  ))}
                </div>
              )}
            </div>
            <p className="mt-1 text-[12px] text-[#8E8E93] tabular-nums">
              Submitted {formatDate(item.created_at)}
            </p>
          </div>
        </div>

        {/* User Message */}
        <div className="mt-4 rounded-xl bg-[#F2F2F7]/75 border border-[#E5E5EA]/70 px-4 py-3">
          <p className="whitespace-pre-wrap break-words text-[14px] leading-[1.5] text-[#1C1C1E]">
            {item.message}
          </p>
        </div>

        {/* Team Reply or Awaiting Notice */}
        {item.admin_response ? (
          <div className="mt-3.5 rounded-xl border border-[#007AFF]/20 bg-[#007AFF]/[0.05] p-4">
            <div className="flex items-start gap-3">
              <IosIcon icon={Send} color="blue" size="row" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="text-[12px] font-semibold text-[#007AFF]">Reply from Linkos Team</p>
                  {item.updated_at && (
                    <span className="text-[11px] text-[#6B7280] tabular-nums">
                      {formatDate(item.updated_at)}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 whitespace-pre-wrap break-words text-[14px] leading-[1.5] text-[#1C1C1E]">
                  {item.admin_response}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-3.5 flex items-center gap-2.5 rounded-xl border border-[#FF9500]/25 bg-[#FF9500]/[0.06] px-3.5 py-2.5 text-[13px] text-[#9A5200]">
            <Clock3 className="w-4 h-4 shrink-0 text-[#FF9500]" aria-hidden="true" />
            <span>Received by our product team. Any reply will appear right here.</span>
          </div>
        )}

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-[#E5E5EA] flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[12px] text-[#8E8E93]">
            <LockKeyhole className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Private reference</span>
          </span>
          <button
            type="button"
            onClick={() => onCopy(item.id)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-semibold text-[#3C3C43] hover:bg-[#F2F2F7] hover:text-[#1C1C1E] transition-colors"
            aria-label={copied ? 'Reference copied' : 'Copy private feedback reference'}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#34C759]" aria-hidden="true" />
                <span className="text-[#248A3D]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#8E8E93]" aria-hidden="true" />
                <span>Copy Reference</span>
              </>
            )}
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
  const [filter, setFilter] = useState<HistoryFilter>('all');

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

  const counts = useMemo(() => {
    const list = myItems ?? [];
    const replied = list.filter((item) => Boolean(item.admin_response)).length;
    const pending = list.filter((item) => !item.admin_response && item.status !== 'archived').length;
    return { total: list.length, replied, pending };
  }, [myItems]);

  const filteredItems = useMemo(() => {
    const list = myItems ?? [];
    if (filter === 'replied') return list.filter((item) => Boolean(item.admin_response));
    if (filter === 'pending') return list.filter((item) => !item.admin_response && item.status !== 'archived');
    return list;
  }, [myItems, filter]);

  if (!viewerLoading && !viewer && !StorageService.getActiveUser() && !validReference) {
    return <Navigate to="/login?redirect=%2Fhelp%2Fmy-feedback" replace />;
  }

  const trackedMeta = tracked ? getTypeMeta(tracked.feedback_type) : null;

  const handleTrack = (event: React.FormEvent) => {
    event.preventDefault();
    const value = referenceDraft.trim();
    if (!UUID_RE.test(value)) {
      setReferenceError('That reference looks incomplete. Paste the full ID from your confirmation screen.');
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
      window.setTimeout(() => setCopiedReference((current) => (current === id ? null : current)), 1800);
    } catch {
      setReferenceDraft(id);
      setReferenceError('Clipboard access is unavailable. The reference has been placed in the lookup box below.');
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
      setReferenceError('Clipboard access was blocked. Paste your reference ID directly into the field.');
    }
  };

  const trackerSection = (
    <ScrollReveal direction="down" distance={28} amount={0.08} margin="0px 0px 0px 0px">
      <section
        className="rounded-2xl border border-[#E5E5EA] bg-white overflow-hidden"
        aria-labelledby="track-feedback-heading"
      >
        <div className="p-5">
          <div className="flex items-start gap-3.5">
            <IosIcon icon={Search} color="blue" size="feature" />
            <div className="min-w-0 flex-1">
              <h2
                id="track-feedback-heading"
                className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]"
              >
                Track by Reference ID
              </h2>
              <p className="mt-0.5 text-[13px] leading-[1.45] text-[#6B7280]">
                Paste the private ID from your thank-you screen to check status or read our reply.
              </p>
            </div>
          </div>

          <form onSubmit={handleTrack} className="mt-4 flex flex-col sm:flex-row gap-2.5">
            <label htmlFor="feedback-reference" className="sr-only">
              Private feedback reference ID
            </label>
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
              className="h-11 w-full sm:w-auto sm:flex-1 min-w-0 shrink-0 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] px-3.5 font-mono text-[13px] text-[#1C1C1E] outline-none transition-colors placeholder:font-sans placeholder:text-[14px] placeholder:text-[#8E8E93] focus:border-[#007AFF] focus:bg-white focus:ring-2 focus:ring-[#007AFF]/20"
            />
            <div className="flex gap-2 shrink-0">
              <button
                type="button"
                onClick={pasteReference}
                className="inline-flex h-11 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-[#E5E5EA] bg-white px-3.5 text-[13px] font-semibold text-[#3C3C43] hover:bg-[#F2F2F7] transition-colors"
              >
                <Copy className="w-3.5 h-3.5 text-[#8E8E93]" aria-hidden="true" />
                <span>Paste</span>
              </button>
              <button
                type="submit"
                className="inline-flex h-11 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-4 text-[14px] font-semibold text-white transition-colors"
              >
                <span>Check Status</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </form>

          {referenceError ? (
            <p id="reference-help" role="alert" className="mt-2 text-[13px] font-medium text-[#FF3B30]">
              {referenceError}
            </p>
          ) : (
            <p id="reference-hint" className="mt-2 text-[12px] text-[#8E8E93]">
              The full reference ID is shown right after you submit feedback.
            </p>
          )}

          {reference && !validReference && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#FF9500]/30 bg-[#FF9500]/[0.08] px-3.5 py-3 text-[13px] text-[#9A5200]"
            >
              <AlertCircle className="mt-0.5 w-4 h-4 shrink-0 text-[#FF9500]" aria-hidden="true" />
              <span>That reference ID is incomplete or invalid. Check the ID and try again.</span>
            </div>
          )}

          {validReference && trackingLoading && (
            <div className="mt-4 rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] overflow-hidden" aria-live="polite">
              <SkeletonListRows rows={1} withAvatar />
            </div>
          )}

          {validReference && trackingError && (
            <div
              role="alert"
              className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#FF3B30]/25 bg-[#FF3B30]/[0.07] px-4 py-3 text-[13px] text-[#D70015]"
            >
              <span>Could not load this feedback right now.</span>
              <button
                type="button"
                onClick={() => void refreshTracking()}
                className="shrink-0 font-semibold underline"
              >
                Retry
              </button>
            </div>
          )}

          {validReference && !trackingLoading && !trackingError && tracked === null && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7]/70 px-4 py-3.5 text-[13px] text-[#3C3C43]"
            >
              No submission found for that reference ID. Double-check the full ID from your confirmation screen.
            </div>
          )}

          {validReference && tracked && trackedMeta && (
            <article
              className="mt-4 rounded-2xl border border-[#007AFF]/25 bg-[#F9FBFF] overflow-hidden"
              aria-live="polite"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E5EA] bg-white px-4 py-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  <IosIcon icon={trackedMeta.icon} color={trackedMeta.color} size="row" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-[14px] font-semibold text-[#1C1C1E]">{trackedMeta.label}</h3>
                      <StatusPill status={tracked.status} />
                    </div>
                    <p className="mt-0.5 text-[12px] text-[#8E8E93] tabular-nums">
                      Submitted {formatDate(tracked.created_at)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={clearReference}
                  aria-label="Clear reference"
                  className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[12px] font-semibold text-[#6B7280] hover:bg-[#F2F2F7] hover:text-[#1C1C1E] transition-colors"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>

              <div className="p-4">
                {tracked.admin_response ? (
                  <div className="flex items-start gap-3 rounded-xl border border-[#007AFF]/20 bg-white p-3.5">
                    <IosIcon icon={Send} color="blue" size="row" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] font-semibold text-[#007AFF]">Reply from Linkos Team</p>
                      <p className="mt-1 whitespace-pre-wrap break-words text-[14px] leading-[1.5] text-[#1C1C1E]">
                        {tracked.admin_response}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 rounded-xl border border-[#FF9500]/25 bg-white px-3.5 py-3 text-[13px] text-[#3C3C43]">
                    <Clock3 className="w-4 h-4 shrink-0 text-[#FF9500]" aria-hidden="true" />
                    <span>Our team has received your feedback. Replies appear here as soon as they are posted.</span>
                  </div>
                )}
              </div>
            </article>
          )}
        </div>

        {/* Clean Privacy Footer Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E5EA] bg-[#F9F9FB] px-5 py-3 text-[12px] text-[#6B7280]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#34C759] shrink-0" aria-hidden="true" />
            <span>Private by design — reference lookup shows only status and team replies.</span>
          </span>
        </div>
      </section>
    </ScrollReveal>
  );

  const historySection = viewer?.id ? (
    <section aria-labelledby="my-feedback-list-heading" className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="my-feedback-list-heading"
            className="text-[18px] font-bold tracking-[-0.015em] text-[#111827]"
          >
            Your Submissions
          </h2>
          <p className="mt-0.5 text-[13px] text-[#6B7280]">
            Linked to your Linkos account across devices.
          </p>
        </div>

        {myItems && myItems.length > 0 && (
          <div
            className="inline-flex items-center rounded-xl bg-[#E5E5EA]/70 p-1"
            role="tablist"
            aria-label="Filter feedback history"
          >
            {(
              [
                { id: 'all', label: `All (${counts.total})` },
                { id: 'replied', label: `Replied (${counts.replied})` },
                { id: 'pending', label: `Pending (${counts.pending})` },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1 rounded-lg text-[12.5px] font-semibold transition-colors ${
                    active ? 'bg-white text-[#1C1C1E] shadow-xs' : 'text-[#6B7280] hover:text-[#1C1C1E]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {inboxError ? (
        <div
          role="alert"
          className="rounded-2xl border border-[#E5E5EA] bg-white p-8 text-center"
        >
          <div className="flex justify-center">
            <IosIcon icon={AlertCircle} color="red" size="feature" />
          </div>
          <h3 className="mt-3.5 text-[16px] font-semibold text-[#1C1C1E]">Could not load your feedback</h3>
          <p className="mx-auto mt-1 max-w-sm text-[13px] text-[#6B7280]">
            Your submissions are safe. Try refreshing in a moment.
          </p>
          <button
            type="button"
            onClick={() => void refreshInbox()}
            className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-5 text-[14px] font-semibold text-white transition-colors"
          >
            Try Again
          </button>
        </div>
      ) : inboxLoading || !myItems ? (
        <div
          className="rounded-2xl border border-[#E5E5EA] bg-white overflow-hidden"
          aria-label="Loading feedback history"
          aria-live="polite"
        >
          <SkeletonListRows rows={3} withAvatar />
        </div>
      ) : myItems.length === 0 ? (
        <ScrollReveal direction="down" distance={26} amount={0.1}>
          <section className="rounded-2xl border border-[#E5E5EA] bg-white p-8 text-center">
            <div className="flex justify-center">
              <IosIcon icon={Inbox} color="blue" size="feature" />
            </div>
            <h3 className="mt-4 text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
              No feedback yet
            </h3>
            <p className="mx-auto mt-1.5 max-w-sm text-[14px] leading-[1.45] text-[#6B7280]">
              Share a feature idea, report a bug, or tell us how Linkos can serve your business better.
            </p>
            <Link
              to="/help/feedback"
              className="mt-5 inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] transition-colors text-[14px] font-semibold text-white"
            >
              <PenSquare className="w-4 h-4" aria-hidden="true" />
              <span>Share Feedback</span>
            </Link>
          </section>
        </ScrollReveal>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-[#E5E5EA] bg-white p-7 text-center">
          <p className="text-[15px] font-semibold text-[#1C1C1E]">
            {filter === 'replied' ? 'No team replies yet' : 'No pending submissions'}
          </p>
          <p className="mt-1 text-[13px] text-[#6B7280]">
            {filter === 'replied'
              ? 'Replies from the Linkos team will appear here once posted.'
              : 'All of your submitted feedback has been answered or archived.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item, idx) => (
            <ScrollReveal
              key={item.id}
              direction="down"
              distance={24}
              delay={Math.min(idx * 0.04, 0.16)}
              amount={0.08}
              margin="0px 0px 0px 0px"
            >
              <FeedbackCard
                item={item}
                copied={copiedReference === item.id}
                onCopy={copyReference}
              />
            </ScrollReveal>
          ))}
        </div>
      )}
    </section>
  ) : !viewerLoading ? (
    <ScrollReveal direction="down" distance={24} amount={0.1}>
      <section className="rounded-2xl border border-[#E5E5EA] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <IosIcon icon={UserRound} color="indigo" size="feature" />
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
              Keep your feedback history synced
            </h2>
            <p className="mt-0.5 text-[13px] leading-[1.45] text-[#6B7280]">
              Sign in to view all past submissions on any device. Guests can still check any submission using its private reference ID.
            </p>
          </div>
        </div>
        <Link
          to="/login?redirect=%2Fhelp%2Fmy-feedback"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#007AFF]/20 bg-[#007AFF]/[0.08] hover:bg-[#007AFF]/[0.14] px-4 text-[14px] font-semibold text-[#007AFF] transition-colors"
        >
          <span>Sign In</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </section>
    </ScrollReveal>
  ) : null;

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] font-sans overflow-x-clip">
      <SeoHead
        title="My Feedback & Replies | Linkos"
        description="Track your Linkos feedback submissions and read replies from the product team."
      />
      <ScrollProgressBar />
      <PublicNavbar />

      <div className="px-3 sm:px-4 pt-6 pb-24 md:pb-12">
        <main className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-[215px_minmax(0,1fr)] gap-6 items-start">
            <ScrollReveal direction="left" distance={34} amount={0.1}>
              <FeedbackSidebar variant="history" />
            </ScrollReveal>

            <div className="min-w-0 space-y-5">
              {/* Breadcrumb — matches MyTicketsPage */}
              <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[13px] text-[#6B7280]">
                <Link to="/help" className="hover:text-[#007AFF] transition-colors">
                  Help Center
                </Link>
                <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" aria-hidden="true" />
                <Link to="/help/feedback" className="hover:text-[#007AFF] transition-colors">
                  Feedback
                </Link>
                <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" aria-hidden="true" />
                <span className="text-[#1C1C1E] font-medium">My Feedback</span>
              </nav>

              {/* Page Header — matches MyTicketsPage & FeedbackHero */}
              <ScrollReveal direction="right" distance={34} amount={0.12}>
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <h1 className="text-[28px] font-bold tracking-[-0.02em] leading-[1.15] text-[#111827]">
                      My Feedback
                    </h1>
                    <p className="mt-1 text-[14px] leading-[1.45] text-[#6B7280]">
                      Check status updates and read replies from the Linkos product team.
                    </p>
                  </div>
                  <Link
                    to="/help/feedback"
                    className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-4 text-[14px] font-semibold text-white transition-colors self-start sm:self-auto"
                  >
                    <PenSquare className="w-4 h-4" aria-hidden="true" />
                    <span>Share Feedback</span>
                  </Link>
                </div>
              </ScrollReveal>

              {/* Signed-in KPI summary row — matches Linkos Apple iOS KPI cards */}
              {viewer?.id && (
                <section className="grid grid-cols-3 gap-2.5 sm:gap-3.5" aria-label="Feedback summary">
                  {(
                    [
                      {
                        label: 'Shared',
                        value: myItems ? String(counts.total) : '—',
                        icon: MessageSquareHeart,
                        color: 'blue' as IosIconColor,
                      },
                      {
                        label: 'Awaiting Reply',
                        value: myItems ? String(counts.pending) : '—',
                        icon: Clock3,
                        color: 'orange' as IosIconColor,
                      },
                      {
                        label: 'Answered',
                        value: myItems ? String(counts.replied) : '—',
                        icon: CheckCircle2,
                        color: 'green' as IosIconColor,
                      },
                    ] as const
                  ).map(({ label, value, icon, color }) => (
                    <div
                      key={label}
                      className="rounded-2xl border border-[#E5E5EA] bg-white p-3.5 sm:p-4 flex items-center gap-3"
                    >
                      <div className="hidden sm:block">
                        <IosIcon icon={icon} color={color} size="row" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] sm:text-[12px] font-medium text-[#6B7280] truncate">{label}</p>
                        <p className="mt-0.5 text-[20px] sm:text-[22px] font-bold tracking-[-0.02em] text-[#111827] leading-tight tabular-nums">
                          {value}
                        </p>
                      </div>
                    </div>
                  ))}
                </section>
              )}

              {/* Context-smart ordering:
                  - If URL has ?reference=... or user is a guest, put Reference Lookup first.
                  - If signed-in user visits /help/my-feedback directly, show their history first! */}
              {viewer?.id && !reference ? (
                <>
                  {historySection}
                  {trackerSection}
                </>
              ) : (
                <>
                  {trackerSection}
                  {historySection}
                </>
              )}

              {/* Bottom cross-link card — matches MyTicketsPage */}
              <ScrollReveal direction="down" distance={24} amount={0.1} margin="0px 0px 0px 0px">
                <Link
                  to="/help/feedback"
                  className="flex items-center justify-between w-full rounded-2xl border border-[#E5E5EA] bg-white p-5 hover:border-[#007AFF]/40 transition-colors"
                >
                  <span className="flex items-center gap-3.5">
                    <IosIcon icon={MessageSquareHeart} color="orange" size="feature" />
                    <span>
                      <span className="block text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                        Have another suggestion or bug report?
                      </span>
                      <span className="block text-[13px] text-[#6B7280]">
                        Send new feedback directly to the Linkos team
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="w-4.5 h-4.5 text-[#C7C7CC] shrink-0" aria-hidden="true" />
                </Link>
              </ScrollReveal>
            </div>
          </div>
        </main>
      </div>

      <MobileTabBar />
    </div>
  );
};
