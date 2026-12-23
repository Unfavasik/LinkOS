import React, { useState } from 'react';
import useSWR from 'swr';
import { LifeBuoy, Send, ChevronLeft, ChevronRight, CheckCheck, User } from 'lucide-react';
import { IosIcon } from '../../components/common/IosIcon';
import { PageHeader, Badge, EmptyState, LoadingRows, ErrorState, PANEL, fmtDate } from './AdminShared';
import {
  fetchAllTickets,
  replyToTicket,
  setTicketStatus,
  type SupportTicket,
  type TicketStatus,
} from '../../lib/supportTickets';
import { getCachedAdmin } from '../../lib/adminAuth';
import { ReplyAttachments, splitMessageAttachments } from '../../components/support/ReplyAttachments';
import { ScrollReveal } from '../../components/landing/ScrollMotion';

/**
 * Support ticket queue — visible to owner, admin and support roles. Anyone
 * with access can read user tickets and reply; replies are visible to the
 * user on their My Tickets page.
 */

const STATUS_TONE: Record<TicketStatus, 'green' | 'blue' | 'amber' | 'purple' | 'slate'> = {
  open: 'blue',
  in_progress: 'amber',
  waiting_for_user: 'purple',
  resolved: 'green',
  closed: 'slate',
};

const PRIORITY_TONE: Record<string, 'red' | 'amber' | 'blue' | 'slate'> = {
  urgent: 'red',
  high: 'amber',
  normal: 'blue',
  low: 'slate',
};

const SETTABLE_STATUSES: TicketStatus[] = ['open', 'in_progress', 'waiting_for_user', 'resolved', 'closed'];

async function fetchTickets(): Promise<SupportTicket[]> {
  return fetchAllTickets();
}

export const AdminSupportTicketsPage: React.FC = () => {
  const { data: tickets, error, mutate } = useSWR('admin-support-tickets', fetchTickets, {
    refreshInterval: 30_000,
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const selected = tickets?.find((t) => t.ticket_id === selectedId) ?? null;
  const openCount = tickets?.filter((t) => t.status === 'open').length ?? 0;

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !reply.trim()) return;
    const admin = getCachedAdmin();
    setSending(true);
    setActionError(null);
    try {
      await replyToTicket(selected.ticket_id, {
        by: admin?.display_name || admin?.email || 'Support team',
        by_role: admin?.role || 'support',
        message: reply.trim(),
      });
      setReply('');
      await mutate();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not send reply. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const closeTicket = async () => {
    if (!selected || actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await setTicketStatus(selected.ticket_id, 'resolved');
      await mutate();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not mark ticket resolved. Please try again.');
    } finally {
      setActionBusy(false);
    }
  };

  const changeStatus = async (status: TicketStatus) => {
    if (!selected || actionBusy) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await setTicketStatus(selected.ticket_id, status);
      await mutate();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update ticket status. Please try again.');
    } finally {
      setActionBusy(false);
    }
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
            setActionError(null);
          }}
          className="inline-flex items-center gap-1 text-[14px] font-medium text-[#007AFF] hover:underline mb-4"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          Back to all tickets
        </button>

        {actionError && (
          <p role="alert" className="mb-4 px-4 py-3 rounded-xl bg-[#FF3B30]/10 border border-[#FF3B30]/20 text-[13px] text-[#D70015] font-medium">
            {actionError}
          </p>
        )}

        <ScrollReveal direction="down" distance={28} amount={0.05} margin="0px 0px 0px 0px">
          <div className={`${PANEL} p-5`}>
          <div className="flex flex-wrap items-center gap-3">
            <IosIcon icon={LifeBuoy} color="blue" size="feature" />
            <div className="min-w-0 flex-1">
              <p className="text-[17px] font-semibold text-[#1C1C1E] tracking-[-0.01em]">{selected.subject}</p>
              <p className="text-[13px] text-[#6B7280]">
                {selected.ticket_id} · {selected.category}
              </p>
            </div>
            <Badge tone={PRIORITY_TONE[selected.priority] || 'slate'}>{selected.priority}</Badge>
            <Badge tone={STATUS_TONE[selected.status]}>{selected.status.replace(/_/g, ' ')}</Badge>
          </div>

          {/* Status controls */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-medium text-[#6B7280]">Set status:</span>
            {SETTABLE_STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                disabled={actionBusy}
                aria-pressed={selected.status === s}
                onClick={() => changeStatus(s)}
                className={`h-8 px-3 rounded-lg text-[13px] font-medium capitalize transition-colors disabled:opacity-50 ${
                  selected.status === s
                    ? 'bg-[#007AFF] text-white'
                    : 'bg-[#F2F2F7] text-[#3C3C43] hover:bg-[#E5E5EA]'
                }`}
              >
                {s.replace(/_/g, ' ')}
              </button>
            ))}
          </div>

          <div className="mt-4 rounded-[12px] bg-[#F2F2F7] border border-[#E5E5EA] p-4">
            <div className="flex flex-wrap items-center gap-3 text-[13px] text-[#6B7280]">
              <div className="w-10 h-10 rounded-full overflow-hidden bg-white border border-[#E5E5EA] text-[#007AFF] flex items-center justify-center shrink-0">
                {selected.avatar_url?.trim() ? (
                  <img src={selected.avatar_url.trim()} alt="" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-4 h-4" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-[#1C1C1E] truncate">{selected.name || 'Unknown user'}</p>
                <p className="text-[12px] text-[#6B7280] truncate">
                  {selected.username ? `@${selected.username} · ` : ''}{selected.email}
                </p>
              </div>
              <span className="ml-auto text-[12px]">{fmtDate(selected.created_at)}</span>
            </div>
            <p className="mt-2.5 text-[14px] leading-[1.45] text-[#3C3C43] whitespace-pre-wrap">
              {selected.message}
            </p>
          </div>

          {/* Conversation */}
          {selected.replies.length > 0 && (
            <div className="mt-5 space-y-3">
              <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
                Replies ({selected.replies.length})
              </p>
              {selected.replies.map((r, i) => {
                const { text, attachments } = splitMessageAttachments(r.message, r.attachments);
                const isUser = r.by_role === 'user';
                return (
                  <div
                    key={i}
                    className={`rounded-[12px] border p-4 ${
                      isUser
                        ? 'bg-[#F2F2F7] border-[#E5E5EA]'
                        : 'bg-[#007AFF]/[0.06] border-[#007AFF]/20'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2 text-[13px]">
                      <span className={`font-semibold ${isUser ? 'text-[#1C1C1E]' : 'text-[#007AFF]'}`}>
                        {r.by}
                      </span>
                      <Badge tone={isUser ? 'slate' : 'blue'}>
                        {isUser ? 'Customer' : r.by_role}
                      </Badge>
                      <span className="ml-auto text-[12px] text-[#6B7280]">{fmtDate(r.created_at)}</span>
                    </div>
                    {text && (
                      <p className="mt-2 text-[14px] leading-[1.45] text-[#1C1C1E] whitespace-pre-wrap">{text}</p>
                    )}
                    <ReplyAttachments attachments={attachments} />
                  </div>
                );
              })}
            </div>
          )}

          {/* Reply form */}
          {selected.status !== 'closed' && (
            <form onSubmit={sendReply} className="mt-5 pt-4 border-t border-[#E5E5EA]">
              <label htmlFor="ticket-reply" className="block text-[14px] font-semibold text-[#1C1C1E] mb-1.5">
                Reply to {selected.name}
              </label>
              <textarea
                id="ticket-reply"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                rows={3}
                placeholder="Write your response. The user will see it on their My Tickets page..."
                className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F2F2F7] border border-[#E5E5EA] text-[14px] leading-[1.45] text-[#1C1C1E] placeholder:text-[#8E8E93] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/15 transition-colors resize-none"
              />
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <button
                  type="submit"
                  disabled={sending || !reply.trim()}
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-[14px] font-semibold text-white transition-colors disabled:opacity-50"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  {sending ? 'Sending...' : 'Send Reply'}
                </button>
                {selected.status !== 'resolved' && (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={closeTicket}
                    className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-white border border-[#E5E5EA] text-[14px] font-medium text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors disabled:opacity-50"
                  >
                    <CheckCheck className="w-4 h-4 text-[#34C759]" aria-hidden="true" />
                    Mark Resolved
                  </button>
                )}
              </div>
            </form>
          )}
          </div>
        </ScrollReveal>
      </div>
    );
  }

  /* ----- List view ----- */
  return (
    <div>
      <PageHeader
        title="Support Tickets"
        subtitle={
          tickets?.length
            ? `${tickets.length} tickets · ${openCount} open — user messages from Contact Support.`
            : 'Messages users send through Contact Support.'
        }
      />

      <ScrollReveal direction="down" distance={30} amount={0.05} margin="0px 0px 0px 0px">
        <div className={`${PANEL} overflow-hidden`}>
        {error ? (
          <ErrorState />
        ) : !tickets ? (
          <LoadingRows rows={6} />
        ) : tickets.length === 0 ? (
          <EmptyState title="No support tickets yet" sub="User messages from Contact Support will appear here." />
        ) : (
          <ul className="divide-y divide-[#E5E5EA]">
            {tickets.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(t.ticket_id)}
                  className="w-full text-left px-4 py-3.5 flex items-center gap-3.5 hover:bg-[#F9F9FB] transition-colors"
                >
                  <div className="w-9 h-9 rounded-full overflow-hidden bg-[#007AFF]/10 text-[#007AFF] flex items-center justify-center shrink-0">
                    {t.avatar_url?.trim() ? (
                      <img src={t.avatar_url.trim()} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <IosIcon icon={LifeBuoy} color="blue" size="compact" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold text-[#1C1C1E] tracking-[-0.01em] truncate">
                      {t.subject}
                      {t.replies.length > 0 && (
                        <span className="ml-2 text-[12px] font-medium text-[#6B7280]">
                          ({t.replies.length} {t.replies.length === 1 ? 'reply' : 'replies'})
                        </span>
                      )}
                    </p>
                    <p className="text-[13px] text-[#6B7280] truncate">
                      {t.name}{t.username ? ` · @${t.username}` : ''} · {t.ticket_id} · {t.category} · {fmtDate(t.created_at)}
                    </p>
                  </div>
                  {t.priority === 'urgent' || t.priority === 'high' ? (
                    <Badge tone={PRIORITY_TONE[t.priority]}>{t.priority}</Badge>
                  ) : null}
                  <Badge tone={STATUS_TONE[t.status]}>{t.status.replace(/_/g, ' ')}</Badge>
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
