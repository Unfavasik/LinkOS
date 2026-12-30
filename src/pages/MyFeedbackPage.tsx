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
import {
  addUserFeedbackReply,
  fetchFeedbackReplies,
  fetchFeedbackTracking,
  fetchMyFeedback,
  type FeedbackItem,
  type FeedbackReply,
  type FeedbackStatus,
} from '../lib/feedback';
import { StorageService, useActiveUser } from '../lib/storage';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { authDrawer } from '../lib/authDrawerStore';
import { iosToast } from '../lib/iosToastStore';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type HistoryFilter = 'all' | 'replied' | 'pending';

const STATUS_STYLE: Record<FeedbackStatus | string, { label: string; cls: string }> = {
  new: {
    label: 'Received',
    cls: 'bg-[#007AFF]/10 dark:bg-[#0A84FF]/20 border-[#007AFF]/25 dark:border-[#0A84FF]/35 text-[#007AFF] dark:text-[#60A5FA]',
  },
  reviewed: {
    label: 'In Review',
    cls: 'bg-[#FF9500]/10 dark:bg-[#FF9F0A]/20 border-[#FF9500]/25 dark:border-[#FF9F0A]/35 text-[#C96900] dark:text-[#FBBF24]',
  },
  planned: {
    label: 'Planned',
    cls: 'bg-[#AF52DE]/10 dark:bg-[#BF5AF2]/20 border-[#AF52DE]/25 dark:border-[#BF5AF2]/35 text-[#8944AB] dark:text-[#D8B4FE]',
  },
  resolved: {
    label: 'Resolved',
    cls: 'bg-[#34C759]/10 dark:bg-[#30D158]/20 border-[#34C759]/25 dark:border-[#30D158]/35 text-[#248A3D] dark:text-[#4ADE80]',
  },
  archived: {
    label: 'Archived',
    cls: 'bg-black/[0.05] dark:bg-white/[0.08] border-black/[0.08] dark:border-white/[0.12] text-[#6B7280] dark:text-[#9CA3AF]',
  },
};

const TYPE_META: Record<string, { label: string; icon: React.ElementType; color: IosIconColor }> = {
  general: { label: 'General Feedback', icon: MessageSquareHeart, color: 'blue' },
  bug: { label: 'Bug Report', icon: Bug, color: 'red' },
  feature_request: { label: 'Feature Request', icon: Lightbulb, color: 'orange' },
  testimonial: { label: 'Testimonial', icon: Star, color: 'green' },
  complaint: { label: 'Issue', icon: MessageCircle, color: 'purple' },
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
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-semibold ${meta.cls}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />
      {meta.label}
    </span>
  );
}

function FeedbackCard({
  item,
  replies,
  copied,
  onCopy,
  onSendReply,
}: {
  item: FeedbackItem;
  replies: FeedbackReply[];
  copied: boolean;
  onCopy: (id: string) => void;
  onSendReply: (feedbackId: string, message: string) => Promise<void>;
}) {
  const meta = getTypeMeta(item.feedback_type);
  const rating = typeof item.rating === 'number' && item.rating > 0 ? Math.min(5, Math.round(item.rating)) : null;
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  const showLegacyAdminResponse =
    Boolean(item.admin_response) &&
    !replies.some((r) => r.sender_role === 'admin' && r.message === item.admin_response);

  const handleSubmitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = replyText.trim();
    if (!clean || sending) return;
    setSending(true);
    try {
      await onSendReply(item.id, clean);
      setReplyText('');
    } finally {
      setSending(false);
    }
  };

  return (
    <article className="rounded-[22px] border border-black/[0.07] dark:border-white/[0.09] bg-white dark:bg-[#141416] overflow-hidden shadow-[0_8px_24px_-14px_rgba(15,23,42,0.08)] hover:border-black/[0.14] dark:hover:border-white/[0.16] transition-colors">
      <div className="p-5 sm:p-6">
        {/* Top Row */}
        <div className="flex items-start gap-3.5">
          <IosIcon icon={meta.icon} color={meta.color} size="feature" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <h3 className="text-[15.5px] font-semibold tracking-[-0.01em] text-[#111113] dark:text-white">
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
                        n <= rating ? 'fill-[#FF9500] text-[#FF9500]' : 'text-[#D1D1D6] dark:text-[#3F3F46]'
                      }`}
                      aria-hidden="true"
                    />
                  ))}
                </div>
              )}
            </div>
            <p className="mt-1 text-[12px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
              Submitted {formatDate(item.created_at)}
            </p>
          </div>
        </div>

        {/* User Message */}
        <div className="mt-4 rounded-2xl bg-[#F9F9FB] dark:bg-[#1C1C1F] border border-black/[0.06] dark:border-white/[0.08] px-4 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#6B7280] dark:text-[#9CA3AF] mb-1">
            You
          </p>
          <p className="whitespace-pre-wrap break-words text-[14px] leading-[1.55] text-[#111113] dark:text-[#F5F5F7]">
            {item.message}
          </p>
        </div>

        {/* Team Reply (legacy admin_response if not mirrored in replies) */}
        {showLegacyAdminResponse ? (
          <div className="mt-3 rounded-2xl border border-[#007AFF]/20 dark:border-[#0A84FF]/30 bg-[#007AFF]/[0.05] dark:bg-[#0A84FF]/[0.10] p-4">
            <div className="flex items-start gap-3">
              <IosIcon icon={Send} color="blue" size="row" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="text-[12px] font-semibold text-[#007AFF] dark:text-[#60A5FA]">
                    Reply from Linkos Team
                  </p>
                  {item.updated_at && (
                    <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                      {formatDate(item.updated_at)}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 whitespace-pre-wrap break-words text-[14px] leading-[1.55] text-[#111113] dark:text-[#F5F5F7]">
                  {item.admin_response}
                </p>
              </div>
            </div>
          </div>
        ) : replies.length === 0 ? (
          <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-[#FF9500]/25 dark:border-[#FF9F0A]/30 bg-[#FF9500]/[0.06] dark:bg-[#FF9F0A]/[0.10] px-3.5 py-2.5 text-[13px] text-[#9A5200] dark:text-[#FBBF24]">
            <Clock3 className="w-4 h-4 shrink-0 text-[#FF9500]" aria-hidden="true" />
            <span>Received by our product team. Any reply will appear right here.</span>
          </div>
        ) : null}

        {/* Chronological Thread Replies */}
        {replies.length > 0 && (
          <div className="mt-3 space-y-2.5">
            {replies.map((reply) => {
              const isTeam = reply.sender_role === 'admin';
              return (
                <div
                  key={reply.id}
                  className={`rounded-2xl p-3.5 border ${
                    isTeam
                      ? 'border-[#007AFF]/20 dark:border-[#0A84FF]/30 bg-[#007AFF]/[0.05] dark:bg-[#0A84FF]/[0.10]'
                      : 'border-black/[0.06] dark:border-white/[0.08] bg-[#F9F9FB] dark:bg-[#1C1C1F]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span
                      className={`text-[11.5px] font-semibold ${
                        isTeam ? 'text-[#007AFF] dark:text-[#60A5FA]' : 'text-[#6B7280] dark:text-[#9CA3AF]'
                      }`}
                    >
                      {isTeam ? 'Reply from Linkos Team' : 'Your follow-up'}
                    </span>
                    <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                      {formatDate(reply.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap break-words text-[13.5px] leading-[1.55] text-[#111113] dark:text-[#F5F5F7]">
                    {reply.message}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* User Reply Composer */}
        <form onSubmit={handleSubmitReply} className="mt-3.5 flex items-center gap-2">
          <input
            type="text"
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            maxLength={2000}
            placeholder="Write a reply to our team..."
            aria-label="Reply to feedback"
            className="flex-1 h-10 px-3.5 rounded-xl border border-black/[0.09] dark:border-white/[0.11] bg-[#F9F9FB] dark:bg-[#1C1C1F] text-[13.5px] text-[#111113] dark:text-white placeholder:text-[#9CA3AF] dark:placeholder:text-[#71717A] outline-none focus:bg-white dark:focus:bg-[#18181B] focus:ring-2 focus:ring-[#007AFF]/35 focus:border-[#007AFF] transition"
          />
          <button
            type="submit"
            disabled={!replyText.trim() || sending}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-4 text-[13px] font-semibold text-white shadow-[0_4px_12px_-3px_rgba(0,122,255,0.4)] transition-all cursor-pointer disabled:opacity-45 disabled:shadow-none disabled:cursor-not-allowed shrink-0"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{sending ? 'Sending…' : 'Reply'}</span>
          </button>
        </form>

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-black/[0.06] dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[12px] text-[#6B7280] dark:text-[#9CA3AF]">
            <LockKeyhole className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Private reference</span>
          </span>
          <button
            type="button"
            onClick={() => onCopy(item.id)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-semibold text-[#374151] dark:text-[#D4D4D8] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            aria-label={copied ? 'Reference copied' : 'Copy private feedback reference'}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#34C759]" aria-hidden="true" />
                <span className="text-[#248A3D] dark:text-[#4ADE80]">Copied</span>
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
  const activeUser = useActiveUser();

  useEffect(() => setReferenceDraft(reference), [reference]);

  const { data: viewer, isLoading: viewerLoading } = useSWR(
    ['my-feedback-viewer', activeUser?.id ?? 'guest'],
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

  const feedbackIds = useMemo(() => (myItems ?? []).map((item) => item.id), [myItems]);
  const { data: repliesByFeedback, mutate: mutateReplies } = useSWR(
    feedbackIds.length > 0 ? ['my-feedback-replies', ...feedbackIds] : null,
    () => fetchFeedbackReplies(feedbackIds),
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

  const handleSendReply = async (feedbackId: string, message: string) => {
    try {
      const created = await addUserFeedbackReply(feedbackId, message);
      void mutateReplies(
        (prev) => ({
          ...(prev ?? {}),
          [feedbackId]: [...((prev?.[feedbackId] as FeedbackReply[] | undefined) ?? []), created],
        }),
        { revalidate: false },
      );
      iosToast.success('Reply Sent', 'Your message has been added to this thread.');
    } catch (err) {
      iosToast.error(
        'Could Not Send Reply',
        err instanceof Error ? err.message : 'Please try again.',
      );
      throw err;
    }
  };

  const trackerSection = (
    <ScrollReveal direction="down" distance={28} amount={0.08} margin="0px 0px 0px 0px">
      <section
        className="rounded-[22px] border border-black/[0.07] dark:border-white/[0.09] bg-white dark:bg-[#141416] overflow-hidden shadow-[0_8px_24px_-14px_rgba(15,23,42,0.08)]"
        aria-labelledby="track-feedback-heading"
      >
        <div className="p-5 sm:p-6">
          <div className="flex items-start gap-3.5">
            <IosIcon icon={Search} color="blue" size="feature" />
            <div className="min-w-0 flex-1">
              <h2
                id="track-feedback-heading"
                className="text-[16px] font-semibold tracking-[-0.015em] text-[#111113] dark:text-white"
              >
                Track by Reference ID
              </h2>
              <p className="mt-0.5 text-[13px] leading-[1.45] text-[#6B7280] dark:text-[#9CA3AF]">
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
              className="h-11 w-full sm:w-auto sm:flex-1 min-w-0 shrink-0 rounded-xl border border-black/[0.09] dark:border-white/[0.11] bg-[#F9F9FB] dark:bg-[#1C1C1F] px-3.5 font-mono text-[13px] text-[#111113] dark:text-white outline-none transition-colors placeholder:font-sans placeholder:text-[14px] placeholder:text-[#9CA3AF] focus:border-[#007AFF] focus:bg-white dark:focus:bg-[#18181B] focus:ring-2 focus:ring-[#007AFF]/25"
            />
            <div className="flex gap-2 shrink-0">
              <button
                type="button"
                onClick={pasteReference}
                className="inline-flex h-11 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-black/[0.09] dark:border-white/[0.11] bg-white dark:bg-[#1C1C1F] px-3.5 text-[13px] font-semibold text-[#374151] dark:text-[#D4D4D8] hover:bg-[#F5F5F7] dark:hover:bg-[#27272A] transition-colors cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-[#8E8E93]" aria-hidden="true" />
                <span>Paste</span>
              </button>
              <button
                type="submit"
                className="inline-flex h-11 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-4 text-[14px] font-semibold text-white shadow-[0_4px_12px_-3px_rgba(0,122,255,0.4)] transition-all cursor-pointer"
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
            <p id="reference-hint" className="mt-2 text-[12px] text-[#6B7280] dark:text-[#9CA3AF]">
              The full reference ID is shown right after you submit feedback.
            </p>
          )}

          {reference && !validReference && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#FF9500]/30 bg-[#FF9500]/[0.08] px-3.5 py-3 text-[13px] text-[#9A5200] dark:text-[#FBBF24]"
            >
              <AlertCircle className="mt-0.5 w-4 h-4 shrink-0 text-[#FF9500]" aria-hidden="true" />
              <span>That reference ID is incomplete or invalid. Check the ID and try again.</span>
            </div>
          )}

          {validReference && trackingLoading && (
            <div className="mt-4 rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-[#F9F9FB] dark:bg-[#1C1C1F] overflow-hidden" aria-live="polite">
              <SkeletonListRows rows={1} withAvatar />
            </div>
          )}

          {validReference && trackingError && (
            <div
              role="alert"
              className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#FF3B30]/25 bg-[#FF3B30]/[0.07] px-4 py-3 text-[13px] text-[#D70015] dark:text-[#F87171]"
            >
              <span>Could not load this feedback right now.</span>
              <button
                type="button"
                onClick={() => void refreshTracking()}
                className="shrink-0 font-semibold underline cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {validReference && !trackingLoading && !trackingError && tracked === null && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-[#F9F9FB] dark:bg-[#1C1C1F] px-4 py-3.5 text-[13px] text-[#374151] dark:text-[#D4D4D8]"
            >
              No submission found for that reference ID. Double-check the full ID from your confirmation screen.
            </div>
          )}

          {validReference && tracked && trackedMeta && (
            <article
              className="mt-4 rounded-2xl border border-[#007AFF]/25 dark:border-[#0A84FF]/30 bg-[#F9FBFF] dark:bg-[#18181D] overflow-hidden"
              aria-live="polite"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#141416] px-4 py-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  <IosIcon icon={trackedMeta.icon} color={trackedMeta.color} size="row" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-[14px] font-semibold text-[#111113] dark:text-white">{trackedMeta.label}</h3>
                      <StatusPill status={tracked.status} />
                    </div>
                    <p className="mt-0.5 text-[12px] text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                      Submitted {formatDate(tracked.created_at)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={clearReference}
                  aria-label="Clear reference"
                  className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[12px] font-semibold text-[#6B7280] dark:text-[#9CA3AF] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>

              <div className="p-4">
                {tracked.admin_response ? (
                  <div className="flex items-start gap-3 rounded-xl border border-[#007AFF]/20 dark:border-[#0A84FF]/30 bg-white dark:bg-[#141416] p-3.5">
                    <IosIcon icon={Send} color="blue" size="row" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] font-semibold text-[#007AFF] dark:text-[#60A5FA]">Reply from Linkos Team</p>
                      <p className="mt-1 whitespace-pre-wrap break-words text-[14px] leading-[1.5] text-[#111113] dark:text-[#F5F5F7]">
                        {tracked.admin_response}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 rounded-xl border border-[#FF9500]/25 dark:border-[#FF9F0A]/30 bg-white dark:bg-[#141416] px-3.5 py-3 text-[13px] text-[#374151] dark:text-[#D4D4D8]">
                    <Clock3 className="w-4 h-4 shrink-0 text-[#FF9500]" aria-hidden="true" />
                    <span>Our team has received your feedback. Replies appear here as soon as they are posted.</span>
                  </div>
                )}
              </div>
            </article>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] dark:border-white/[0.08] bg-[#F9F9FB] dark:bg-[#111114] px-5 py-3 text-[12px] text-[#6B7280] dark:text-[#9CA3AF]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#34C759] shrink-0" aria-hidden="true" />
            <span>Private by design — reference lookup shows only status and team replies.</span>
          </span>
        </div>
      </section>
    </ScrollReveal>
  );

  const historySection = viewer?.id ? (
    <section aria-labelledby="my-feedback-list-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="my-feedback-list-heading"
            className="text-[18px] font-bold tracking-[-0.015em] text-[#111113] dark:text-white"
          >
            Your Submissions &amp; Replies
          </h2>
          <p className="mt-0.5 text-[13px] text-[#6B7280] dark:text-[#9CA3AF]">
            Linked to your Linkos account — reply directly to any thread.
          </p>
        </div>

        {myItems && myItems.length > 0 && (
          <div
            className="inline-flex items-center rounded-xl bg-black/[0.05] dark:bg-white/[0.08] p-1"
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
                  className={`px-3 py-1 rounded-lg text-[12.5px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#1C1C1F] text-[#111113] dark:text-white shadow-xs'
                      : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111113] dark:hover:text-white'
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
          className="rounded-[22px] border border-black/[0.07] dark:border-white/[0.09] bg-white dark:bg-[#141416] p-8 text-center"
        >
          <div className="flex justify-center">
            <IosIcon icon={AlertCircle} color="red" size="feature" />
          </div>
          <h3 className="mt-3.5 text-[16px] font-semibold text-[#111113] dark:text-white">Could not load your feedback</h3>
          <p className="mx-auto mt-1 max-w-sm text-[13px] text-[#6B7280] dark:text-[#9CA3AF]">
            Your submissions are safe. Try refreshing in a moment.
          </p>
          <button
            type="button"
            onClick={() => void refreshInbox()}
            className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-5 text-[14px] font-semibold text-white transition-colors cursor-pointer"
          >
            Try Again
          </button>
        </div>
      ) : inboxLoading || !myItems ? (
        <div
          className="rounded-[22px] border border-black/[0.07] dark:border-white/[0.09] bg-white dark:bg-[#141416] overflow-hidden"
          aria-label="Loading feedback history"
          aria-live="polite"
        >
          <SkeletonListRows rows={3} withAvatar />
        </div>
      ) : myItems.length === 0 ? (
        <ScrollReveal direction="down" distance={26} amount={0.1}>
          <section className="rounded-[22px] border border-black/[0.07] dark:border-white/[0.09] bg-white dark:bg-[#141416] p-8 text-center">
            <div className="flex justify-center">
              <IosIcon icon={Inbox} color="blue" size="feature" />
            </div>
            <h3 className="mt-4 text-[17px] font-semibold tracking-[-0.01em] text-[#111113] dark:text-white">
              No feedback yet
            </h3>
            <p className="mx-auto mt-1.5 max-w-sm text-[14px] leading-[1.45] text-[#6B7280] dark:text-[#9CA3AF]">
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
        <div className="rounded-[22px] border border-black/[0.07] dark:border-white/[0.09] bg-white dark:bg-[#141416] p-7 text-center">
          <p className="text-[15px] font-semibold text-[#111113] dark:text-white">
            {filter === 'replied' ? 'No team replies yet' : 'No pending submissions'}
          </p>
          <p className="mt-1 text-[13px] text-[#6B7280] dark:text-[#9CA3AF]">
            {filter === 'replied'
              ? 'Replies from the Linkos team will appear here once posted.'
              : 'All of your submitted feedback has been answered or archived.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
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
                replies={repliesByFeedback?.[item.id] ?? []}
                copied={copiedReference === item.id}
                onCopy={copyReference}
                onSendReply={handleSendReply}
              />
            </ScrollReveal>
          ))}
        </div>
      )}
    </section>
  ) : !viewerLoading ? (
    <ScrollReveal direction="down" distance={24} amount={0.1}>
      <section className="rounded-[22px] border border-black/[0.07] dark:border-white/[0.09] bg-white dark:bg-[#141416] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.08)]">
        <div className="flex items-start gap-3.5">
          <IosIcon icon={UserRound} color="indigo" size="feature" />
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#111113] dark:text-white">
              Keep your feedback history synced
            </h2>
            <p className="mt-0.5 text-[13px] leading-[1.45] text-[#6B7280] dark:text-[#9CA3AF]">
              Sign in to view all past submissions and reply to our team on any device.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            authDrawer.open({
              redirectTo: validReference
                ? `/help/my-feedback?reference=${encodeURIComponent(validReference)}`
                : '/help/my-feedback',
            })
          }
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#007AFF] hover:bg-[#0066D6] px-4 text-[13.5px] font-semibold text-white transition-colors cursor-pointer"
        >
          <span>Sign In</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </section>
    </ScrollReveal>
  ) : null;

  return (
    <div className="min-h-screen bg-[#F5F5F7] dark:bg-[#09090B] text-[#111113] dark:text-[#F5F5F7] font-sans overflow-x-clip">
      <SeoHead
        title="My Feedback & Replies | Linkos"
        description="Track your Linkos feedback submissions, read replies from the product team, and follow up."
      />
      <ScrollProgressBar />
      <PublicNavbar />

      <div className="px-3 sm:px-6 pt-6 pb-28 md:pb-14">
        <main className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-[224px_minmax(0,1fr)] gap-6 items-start">
            <ScrollReveal direction="left" distance={34} amount={0.1}>
              <FeedbackSidebar variant="history" />
            </ScrollReveal>

            <div className="min-w-0 space-y-5">
              {/* Breadcrumb */}
              <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[13px] text-[#6B7280] dark:text-[#9CA3AF]">
                <Link to="/help" className="hover:text-[#007AFF] transition-colors">
                  Help Center
                </Link>
                <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC] dark:text-[#52525B]" aria-hidden="true" />
                <Link to="/help/feedback" className="hover:text-[#007AFF] transition-colors">
                  Feedback
                </Link>
                <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC] dark:text-[#52525B]" aria-hidden="true" />
                <span className="text-[#111113] dark:text-white font-medium">My Feedback</span>
              </nav>

              {/* Page Header */}
              <ScrollReveal direction="right" distance={34} amount={0.12}>
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <h1 className="text-[28px] sm:text-[30px] font-bold tracking-[-0.025em] leading-[1.15] text-[#111113] dark:text-white">
                      My Feedback &amp; Replies
                    </h1>
                    <p className="mt-1 text-[14px] leading-[1.45] text-[#6B7280] dark:text-[#9CA3AF]">
                      Check status updates, read replies from the Linkos product team, and send follow-ups.
                    </p>
                  </div>
                  <Link
                    to="/help/feedback"
                    className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#007AFF] hover:bg-[#0066D6] px-4 text-[13.5px] font-semibold text-white shadow-[0_4px_12px_-3px_rgba(0,122,255,0.4)] transition-all self-start sm:self-auto"
                  >
                    <PenSquare className="w-4 h-4" aria-hidden="true" />
                    <span>Share Feedback</span>
                  </Link>
                </div>
              </ScrollReveal>

              {/* Signed-in KPI summary row */}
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
                      className="rounded-[20px] border border-black/[0.07] dark:border-white/[0.09] bg-white dark:bg-[#141416] p-3.5 sm:p-4 flex items-center gap-3 shadow-[0_6px_20px_-12px_rgba(15,23,42,0.07)]"
                    >
                      <div className="hidden sm:block">
                        <IosIcon icon={icon} color={color} size="row" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] sm:text-[12px] font-medium text-[#6B7280] dark:text-[#9CA3AF] truncate">{label}</p>
                        <p className="mt-0.5 text-[20px] sm:text-[22px] font-bold tracking-[-0.02em] text-[#111113] dark:text-white leading-tight tabular-nums">
                          {value}
                        </p>
                      </div>
                    </div>
                  ))}
                </section>
              )}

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

              {/* Bottom cross-link card */}
              <ScrollReveal direction="down" distance={24} amount={0.1} margin="0px 0px 0px 0px">
                <Link
                  to="/help/feedback"
                  className="flex items-center justify-between w-full rounded-[22px] border border-black/[0.07] dark:border-white/[0.09] bg-white dark:bg-[#141416] p-5 hover:border-[#007AFF]/45 transition-colors shadow-[0_8px_24px_-14px_rgba(15,23,42,0.08)]"
                >
                  <span className="flex items-center gap-3.5">
                    <IosIcon icon={MessageSquareHeart} color="orange" size="feature" />
                    <span>
                      <span className="block text-[15px] font-semibold tracking-[-0.01em] text-[#111113] dark:text-white">
                        Have another suggestion or bug report?
                      </span>
                      <span className="block text-[13px] text-[#6B7280] dark:text-[#9CA3AF]">
                        Send new feedback directly to the Linkos team
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="w-4.5 h-4.5 text-[#C7C7CC] dark:text-[#52525B] shrink-0" aria-hidden="true" />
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
