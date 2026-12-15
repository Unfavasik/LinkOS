import React, { useState } from 'react';
import useSWR from 'swr';
import { MessageSquareHeart, Send, ChevronLeft, ChevronRight, Star, User, Globe, EyeOff, AlertCircle } from 'lucide-react';
import { IosIcon } from '../../components/common/IosIcon';
import { PageHeader, Badge, EmptyState, LoadingRows, ErrorState, PANEL, fmtDate } from './AdminShared';
import {
  fetchAllFeedback,
  replyToFeedback,
  setFeedbackPublic,
  setFeedbackStatus,
  type FeedbackItem,
  type FeedbackStatus,
} from '../../lib/feedback';
import { ScrollReveal } from '../../components/landing/ScrollMotion';
import { iosToast } from '../../lib/iosToastStore';

/**
 * Feedback queue — user feedback from the Send Feedback page. Every submission
 * starts hidden (private). Admins can reply, update status, and explicitly
 * publish or hide any feedback item on the public Recent Feedback page.
 */

const STATUS_TONE: Record<FeedbackStatus, 'blue' | 'amber' | 'purple' | 'green' | 'slate'> = {
  new: 'blue',
  reviewed: 'amber',
  planned: 'purple',
  resolved: 'green',
  archived: 'slate',
};

const TYPE_LABEL: Record<string, string> = {
  general: 'General',
  bug: 'Bug',
  feature_request: 'Feature',
  testimonial: 'Testimonial',
  complaint: 'Complaint',
};

const NEXT_STATUSES: FeedbackStatus[] = ['new', 'reviewed', 'planned', 'resolved', 'archived'];

async function fetchFeedback(): Promise<FeedbackItem[]> {
  return fetchAllFeedback();
}

export const AdminFeedbackPage: React.FC = () => {
  const { data: items, error, mutate } = useSWR('admin-feedback', fetchFeedback, {
    refreshInterval: 30_000,
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const selected = items?.find((f) => f.id === selectedId) ?? null;
  const newCount = items?.filter((f) => f.status === 'new').length ?? 0;
  const publicCount = items?.filter((f) => f.is_public === true).length ?? 0;

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !reply.trim()) return;
    setActionError(null);
    setSending(true);
    try {
      await replyToFeedback(selected.id, reply.trim());
      setReply('');
      await mutate();
      iosToast.saved('Reply Sent', 'Your reply has been saved to this feedback.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save reply.';
      setActionError(msg);
      iosToast.error('Reply Failed', msg);
    } finally {
      setSending(false);
    }
  };

  const changeStatus = async (status: FeedbackStatus) => {
    if (!selected) return;
    setActionError(null);
    try {
      await setFeedbackStatus(selected.id, status);
      await mutate();
      iosToast.saved('Status Updated', `Feedback marked as ${status}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not update status.';
      setActionError(msg);
      iosToast.error('Update Failed', msg);
    }
  };

  const setPublicState = async (item: FeedbackItem, nextPublic: boolean) => {
    if (togglingId) return;
    if (Boolean(item.is_public) === nextPublic) return;
    setActionError(null);
    setTogglingId(item.id);
    try {
      await setFeedbackPublic(item.id, nextPublic);
      await mutate();
      if (nextPublic) {
        iosToast.madePublic('Feedback Made Public', 'Now visible on the Recent Feedback page.');
      } else {
        iosToast.hidden('Feedback Hidden', 'Removed from the public Recent Feedback page.');
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not update Recent Feedback visibility. Please try again.';
      setActionError(msg);
      iosToast.error('Visibility Update Failed', msg);
    } finally {
      setTogglingId(null);
    }
  };

  /* ----- Detail view ----- */
  if (selected) {
    const isBusy = togglingId === selected.id;
    const isPublic = Boolean(selected.is_public);

    return (
      <div className="max-w-3xl">
        <button
          type="button"
          onClick={() => {
            setSelectedId(null);
            setReply('');
            setActionError(null);
          }}
          className="inline-flex items-center gap-1 text-[14px] font-medium text-[#007AFF] hover:underline mb-4"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          Back to all feedback
        </button>

        {actionError && (
          <div
            role="alert"
            className="mb-4 flex items-center gap-2.5 rounded-xl border border-[#FF3B30]/25 bg-[#FF3B30]/[0.08] px-4 py-3 text-[13px] font-medium text-[#B91C1C]"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{actionError}</span>
          </div>
        )}

        <ScrollReveal direction="down" distance={28} amount={0.05} margin="0px 0px 0px 0px">
          <div className={`${PANEL} p-5`}>
            <div className="flex flex-wrap items-center gap-3">
              <IosIcon icon={MessageSquareHeart} color="purple" size="feature" />
              <div className="min-w-0 flex-1">
                <p className="text-[17px] font-semibold text-[#1C1C1E] tracking-[-0.01em] capitalize">
                  {TYPE_LABEL[selected.feedback_type] || selected.feedback_type} feedback
                </p>
                <p className="text-[13px] text-[#6B7280]">{fmtDate(selected.created_at)}</p>
              </div>
              <Badge tone={isPublic ? 'green' : 'slate'}>{isPublic ? 'Public' : 'Hidden'}</Badge>
              <Badge tone={STATUS_TONE[selected.status]}>{selected.status}</Badge>
            </div>

            {selected.rating != null && (
              <div className="mt-3 flex items-center gap-1" aria-label={`Rated ${selected.rating} of 5`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`w-4 h-4 ${n <= (selected.rating ?? 0) ? 'text-[#FF9500] fill-[#FF9500]' : 'text-[#D1D1D6]'}`}
                    aria-hidden="true"
                  />
                ))}
                <span className="ml-1.5 text-[13px] font-medium text-[#6B7280]">{selected.rating}/5</span>
              </div>
            )}

            <div className="mt-4 rounded-[12px] bg-[#F2F2F7] border border-[#E5E5EA] p-4">
              <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#6B7280]">
                <User className="w-3.5 h-3.5 text-[#8E8E93]" aria-hidden="true" />
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${selected.user_id ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-700'}`}>
                  {selected.user_id ? 'Signed-in account' : 'Guest submission'}
                </span>
                <span className="font-semibold text-[#1C1C1E]">
                  {selected.user_id ? selected.display_name || selected.name || 'Linked account' : selected.name || 'Guest user'}
                </span>
                {selected.user_id && selected.username && <span>@{selected.username}</span>}
                {selected.email && <span>· {selected.email}</span>}
                {selected.page_url && <span className="ml-auto text-[12px] text-[#6B7280]">{selected.page_url}</span>}
              </div>
              <p className="mt-2.5 text-[14px] leading-[1.45] text-[#3C3C43] whitespace-pre-wrap">
                {selected.message}
              </p>
            </div>

            {selected.admin_response && (
              <div className="mt-4 rounded-[12px] bg-[#007AFF]/[0.06] border border-[#007AFF]/20 p-4">
                <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#007AFF]">
                  Reply visible to the submitter{isPublic ? ' & on Recent Feedback' : ' (private only)'}
                </p>
                <p className="mt-1.5 text-[14px] leading-[1.45] text-[#1C1C1E] whitespace-pre-wrap">
                  {selected.admin_response}
                </p>
              </div>
            )}

            {/* Recent Feedback Public / Hide control */}
            <div className="mt-5 rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  {isPublic ? (
                    <Globe className="mt-0.5 w-4 h-4 text-[#34C759] shrink-0" aria-hidden="true" />
                  ) : (
                    <EyeOff className="mt-0.5 w-4 h-4 text-[#8E8E93] shrink-0" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-[#1C1C1E]">
                      Recent Feedback Page Visibility
                    </p>
                    <p className="mt-0.5 text-[12.5px] leading-snug text-[#6B7280]">
                      {isPublic
                        ? 'Currently Public — shown on Recent Feedback & View All (email stays hidden).'
                        : 'Currently Hidden — only visible to admins and the submitter in My Feedback.'}
                    </p>
                  </div>
                </div>

                <div className="inline-flex rounded-xl bg-[#E5E5EA]/70 p-1 shrink-0" role="group" aria-label="Public visibility">
                  <button
                    type="button"
                    disabled={isBusy}
                    aria-pressed={!isPublic}
                    onClick={() => void setPublicState(selected, false)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-semibold transition-all disabled:opacity-50 ${
                      !isPublic
                        ? 'bg-white text-[#1C1C1E] shadow-xs'
                        : 'text-[#6B7280] hover:text-[#1C1C1E]'
                    }`}
                  >
                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Hide</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    aria-pressed={isPublic}
                    onClick={() => void setPublicState(selected, true)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-semibold transition-all disabled:opacity-50 ${
                      isPublic
                        ? 'bg-[#34C759] text-white shadow-xs'
                        : 'text-[#6B7280] hover:text-[#1C1C1E]'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Public</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Status controls */}
            <div className="mt-5">
              <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-2">Status</p>
              <div className="flex flex-wrap gap-2">
                {NEXT_STATUSES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={selected.status === s}
                    onClick={() => void changeStatus(s)}
                    className={`h-9 px-3.5 rounded-lg text-[13px] font-medium capitalize transition-colors ${
                      selected.status === s
                        ? 'bg-[#007AFF] text-white'
                        : 'bg-[#F2F2F7] text-[#3C3C43] hover:bg-[#E5E5EA]'
                    }`}
                  >
                    {s.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            {/* Reply form */}
            <form onSubmit={sendReply} className="mt-5 pt-4 border-t border-[#E5E5EA]">
              <label htmlFor="feedback-reply" className="block text-[14px] font-semibold text-[#1C1C1E] mb-1.5">
                Team response
              </label>
              <textarea
                id="feedback-reply"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                rows={3}
                placeholder="Write a reply the feedback submitter can read..."
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F2F2F7] border border-[#E5E5EA] text-[14px] leading-[1.45] text-[#1C1C1E] placeholder:text-[#8E8E93] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/15 transition-colors resize-none"
              />
              <button
                type="submit"
                disabled={sending || !reply.trim()}
                className="mt-3 inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-[14px] font-semibold text-white transition-colors disabled:opacity-50"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                {sending ? 'Saving...' : 'Save Reply'}
              </button>
            </form>
          </div>
        </ScrollReveal>
      </div>
    );
  }

  /* ----- List view ----- */
  return (
    <div>
      <PageHeader
        title="Feedback"
        subtitle={
          items?.length
            ? `${items.length} submissions · ${newCount} new · ${publicCount} public on Recent Feedback.`
            : 'All feedback arrives hidden until you publish it to Recent Feedback.'
        }
      />

      {actionError && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2.5 rounded-xl border border-[#FF3B30]/25 bg-[#FF3B30]/[0.08] px-4 py-3 text-[13px] font-medium text-[#B91C1C]"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      <ScrollReveal direction="down" distance={30} amount={0.05} margin="0px 0px 0px 0px">
        <div className={`${PANEL} overflow-hidden`}>
          {error ? (
            <ErrorState />
          ) : !items ? (
            <LoadingRows rows={6} />
          ) : items.length === 0 ? (
            <EmptyState title="No feedback yet" sub="User feedback from the Send Feedback page will appear here." />
          ) : (
            <ul className="divide-y divide-[#E5E5EA]">
              {items.map((f) => {
                const isPublic = Boolean(f.is_public);
                const isBusy = togglingId === f.id;
                return (
                  <li key={f.id} className="flex items-center gap-2 px-4 py-3.5 hover:bg-[#F9F9FB] transition-colors">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(f.id);
                        setActionError(null);
                      }}
                      className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                    >
                      <IosIcon icon={MessageSquareHeart} color="purple" size="row" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold text-[#1C1C1E] tracking-[-0.01em] truncate">
                          {TYPE_LABEL[f.feedback_type] || f.feedback_type}
                          {f.rating != null && (
                            <span className="ml-2 text-[12px] font-semibold text-[#FF9500]">{f.rating}/5</span>
                          )}
                        </p>
                        <p className="text-[13px] text-[#6B7280] truncate">
                          {f.user_id ? (f.display_name || f.name || 'Linked account') : 'Guest submission'}
                          {f.user_id && f.username ? ` · @${f.username}` : ''}
                          {f.email ? ` · ${f.email}` : ''}
                          {` · ${f.message} · ${fmtDate(f.created_at)}`}
                        </p>
                      </div>
                      <Badge tone={STATUS_TONE[f.status]}>{f.status}</Badge>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void setPublicState(f, !isPublic)}
                      aria-label={isPublic ? 'Hide from Recent Feedback' : 'Publish to Recent Feedback'}
                      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[12px] font-semibold transition-colors disabled:opacity-50 ${
                        isPublic
                          ? 'border-[#34C759]/30 bg-[#34C759]/10 text-[#1D7A36] hover:bg-[#34C759]/20'
                          : 'border-[#E5E5EA] bg-[#F2F2F7] text-[#6B7280] hover:bg-[#E5E5EA] hover:text-[#1C1C1E]'
                      }`}
                    >
                      {isPublic ? (
                        <>
                          <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Public</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Hidden</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(f.id);
                        setActionError(null);
                      }}
                      aria-label="Open feedback details"
                      className="p-1 text-[#C7C7CC] hover:text-[#6B7280] shrink-0"
                    >
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </ScrollReveal>
    </div>
  );
};
