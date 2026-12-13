import React, { useState } from 'react';
import useSWR from 'swr';
import { MessageSquareHeart, Send, ChevronLeft, ChevronRight, Star, User } from 'lucide-react';
import { IosIcon } from '../../components/common/IosIcon';
import { PageHeader, Badge, EmptyState, LoadingRows, ErrorState, PANEL, fmtDate } from './AdminShared';
import {
  fetchAllFeedback,
  replyToFeedback,
  setFeedbackStatus,
  type FeedbackItem,
  type FeedbackStatus,
} from '../../lib/feedback';
import { ScrollReveal } from '../../components/landing/ScrollMotion';

/**
 * Feedback queue — user feedback from the Send Feedback page. Owner, admin
 * and support can review, reply (admin_response) and move items through
 * new / reviewed / planned / resolved / archived.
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

  const selected = items?.find((f) => f.id === selectedId) ?? null;
  const newCount = items?.filter((f) => f.status === 'new').length ?? 0;

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !reply.trim()) return;
    setSending(true);
    try {
      await replyToFeedback(selected.id, reply.trim());
      setReply('');
      await mutate();
    } finally {
      setSending(false);
    }
  };

  const changeStatus = async (status: FeedbackStatus) => {
    if (!selected) return;
    await setFeedbackStatus(selected.id, status);
    await mutate();
  };

  /* ----- Detail view ----- */
  if (selected) {
    return (
      <div className="max-w-3xl">
        <button
          type="button"
          onClick={() => {
            setSelectedId(null);
            setReply('');
          }}
          className="inline-flex items-center gap-1 text-[14px] font-medium text-[#007AFF] hover:underline mb-4"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          Back to all feedback
        </button>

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
              <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#007AFF]">Reply visible to the submitter</p>
              <p className="mt-1.5 text-[14px] leading-[1.45] text-[#1C1C1E] whitespace-pre-wrap">
                {selected.admin_response}
              </p>
            </div>
          )}

          {/* Status controls */}
          <div className="mt-5">
            <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] mb-2">Status</p>
            <div className="flex flex-wrap gap-2">
              {NEXT_STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={selected.status === s}
                  onClick={() => changeStatus(s)}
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
            ? `${items.length} submissions · ${newCount} new — user feedback from the Send Feedback page.`
            : 'User feedback from the Send Feedback page.'
        }
      />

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
            {items.map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(f.id)}
                  className="w-full text-left px-4 py-3.5 flex items-center gap-3.5 hover:bg-[#F9F9FB] transition-colors"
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
                  <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        </div>
      </ScrollReveal>
    </div>
  );
};
