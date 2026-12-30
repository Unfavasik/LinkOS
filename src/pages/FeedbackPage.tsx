import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import useSWR from 'swr';
import { ArrowRight, Inbox, MessageCircle, Send } from 'lucide-react';
import { PublicNavbar } from '../components/common/PublicNavbar';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { IosIcon } from '../components/common/IosIcon';
import { FeedbackHero } from '../components/feedback/FeedbackHero';
import { FeedbackSidebar } from '../components/feedback/FeedbackSidebar';
import { FeedbackForm } from '../components/feedback/FeedbackForm';
import { FeedbackRightRail } from '../components/feedback/FeedbackRightRail';
import { FeedbackSuccess } from '../components/feedback/FeedbackSuccess';
import { ScrollProgressBar, ScrollReveal } from '../components/landing/ScrollMotion';
import { iosToast } from '../lib/iosToastStore';
import { useActiveUser } from '../lib/storage';
import {
  addUserFeedbackReply,
  fetchFeedbackReplies,
  fetchMyFeedback,
  type FeedbackItem,
  type FeedbackReply,
} from '../lib/feedback';

export const FeedbackPage: React.FC = () => {
  const [ticketId, setTicketId] = useState<string | null>(null);
  const activeUser = useActiveUser();

  const { data: myItems } = useSWR(
    activeUser?.id ? ['my-feedback', activeUser.id] : null,
    fetchMyFeedback,
    { revalidateOnFocus: false },
  );

  const recentIds = (myItems ?? []).slice(0, 3).map((item) => item.id);
  const { data: repliesByFeedback, mutate: mutateReplies } = useSWR(
    recentIds.length > 0 ? ['feedback-replies', ...recentIds] : null,
    () => fetchFeedbackReplies(recentIds),
    { revalidateOnFocus: false },
  );

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [sendingReplyId, setSendingReplyId] = useState<string | null>(null);

  const repliedCount = (myItems ?? []).filter((item) => Boolean(item.admin_response)).length;

  const handleQuickReply = async (item: FeedbackItem) => {
    const draft = (replyDrafts[item.id] || '').trim();
    if (!draft || sendingReplyId) return;
    setSendingReplyId(item.id);
    try {
      const created = await addUserFeedbackReply(item.id, draft);
      setReplyDrafts((prev) => ({ ...prev, [item.id]: '' }));
      void mutateReplies(
        (prev) => ({
          ...(prev ?? {}),
          [item.id]: [...((prev?.[item.id] as FeedbackReply[] | undefined) ?? []), created],
        }),
        { revalidate: false },
      );
      iosToast.success('Reply Sent', 'Your follow-up reply has been added.');
    } catch (err) {
      iosToast.error(
        'Could Not Send Reply',
        err instanceof Error ? err.message : 'Please try again.',
      );
    } finally {
      setSendingReplyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F7] dark:bg-[#09090B] text-[#111113] dark:text-[#F5F5F7] font-sans overflow-x-clip">
      <ScrollProgressBar />
      <PublicNavbar />

      {!ticketId && (
        <ScrollReveal direction="down" distance={34} amount={0.12}>
          <FeedbackHero />
        </ScrollReveal>
      )}

      <div className="px-3 sm:px-6 pt-6 pb-28 md:pb-14">
        <main className="max-w-6xl mx-auto">
          {/* Redesigned Apple/SaaS My Feedback & Replies Status Card */}
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-[20px] border border-black/[0.07] dark:border-white/[0.09] bg-white dark:bg-[#141416] p-4 sm:px-5 sm:py-4 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.08)]">
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <IosIcon icon={Inbox} color="blue" size="feature" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[14.5px] font-semibold tracking-[-0.01em] text-[#111113] dark:text-white">
                    Already sent feedback?
                  </p>
                  {activeUser && myItems && myItems.length > 0 && (
                    <span className="inline-flex items-center rounded-full bg-[#007AFF]/10 dark:bg-[#0A84FF]/20 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#007AFF] dark:text-[#60A5FA] tabular-nums">
                      {repliedCount > 0 ? `${repliedCount} team repl${repliedCount === 1 ? 'y' : 'ies'}` : `${myItems.length} sent`}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[13px] text-[#6B7280] dark:text-[#9CA3AF]">
                  Check its status, read our team&apos;s reply, or send a follow-up message.
                </p>
              </div>
            </div>
            <Link
              to="/help/my-feedback"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#007AFF] hover:bg-[#0066D6] px-4 py-2.5 text-[13px] font-semibold text-white shadow-[0_4px_14px_-4px_rgba(0,122,255,0.45)] transition-all whitespace-nowrap shrink-0"
            >
              <span>My feedback &amp; replies</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid md:grid-cols-[224px_minmax(0,1fr)] lg:grid-cols-[224px_minmax(0,1fr)_328px] gap-6 items-start">
            <ScrollReveal direction="left" distance={36} amount={0.1}>
              <FeedbackSidebar variant={ticketId ? 'success' : 'form'} />
            </ScrollReveal>

            {ticketId ? (
              <ScrollReveal direction="down" distance={30} amount={0.08} className="md:col-start-2 lg:col-span-2">
                <FeedbackSuccess ticketId={ticketId} onReset={() => setTicketId(null)} />
              </ScrollReveal>
            ) : (
              <>
                <div className="space-y-6">
                  <ScrollReveal direction="down" distance={32} delay={0.05} amount={0.1}>
                    <FeedbackForm
                      onSuccess={(id) => {
                        setTicketId(id);
                        iosToast.success('Feedback Sent', 'Thank you! Our team will review it privately.');
                      }}
                    />
                  </ScrollReveal>

                  {/* Quick Reply Section for Signed-In Users */}
                  {activeUser && myItems && myItems.length > 0 && (
                    <section
                      aria-label="Your recent feedback threads"
                      className="rounded-[22px] border border-black/[0.07] dark:border-white/[0.09] bg-white dark:bg-[#141416] p-5 sm:p-6 shadow-[0_12px_32px_-16px_rgba(15,23,42,0.10)]"
                    >
                      <div className="flex items-center justify-between gap-2 pb-4 border-b border-black/[0.06] dark:border-white/[0.07]">
                        <div className="flex items-center gap-2.5">
                          <MessageCircle className="w-4 h-4 text-[#007AFF]" aria-hidden="true" />
                          <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[#111113] dark:text-white">
                            Your Recent Threads &amp; Replies
                          </h2>
                        </div>
                        <Link
                          to="/help/my-feedback"
                          className="text-[12.5px] font-semibold text-[#007AFF] dark:text-[#60A5FA] hover:opacity-80"
                        >
                          View all
                        </Link>
                      </div>

                      <div className="mt-4 space-y-4">
                        {myItems.slice(0, 3).map((item) => {
                          const thread = repliesByFeedback?.[item.id] ?? [];
                          const draft = replyDrafts[item.id] ?? '';
                          const isSending = sendingReplyId === item.id;
                          return (
                            <div
                              key={item.id}
                              className="rounded-2xl border border-black/[0.06] dark:border-white/[0.08] bg-[#F9F9FB] dark:bg-[#1C1C1F] p-4 space-y-3"
                            >
                              <p className="text-[13.5px] text-[#111113] dark:text-white line-clamp-2">
                                {item.message}
                              </p>

                              {item.admin_response && !thread.some((r) => r.sender_role === 'admin' && r.message === item.admin_response) && (
                                <div className="rounded-xl border border-[#007AFF]/20 bg-[#007AFF]/[0.06] dark:bg-[#0A84FF]/[0.12] px-3.5 py-2.5">
                                  <p className="text-[11px] font-semibold text-[#007AFF] dark:text-[#60A5FA]">
                                    Linkos Team
                                  </p>
                                  <p className="mt-0.5 text-[13px] text-[#111113] dark:text-[#F5F5F7]">
                                    {item.admin_response}
                                  </p>
                                </div>
                              )}

                              {thread.map((reply) => (
                                <div
                                  key={reply.id}
                                  className={`rounded-xl px-3.5 py-2.5 ${
                                    reply.sender_role === 'admin'
                                      ? 'border border-[#007AFF]/20 bg-[#007AFF]/[0.06] dark:bg-[#0A84FF]/[0.12]'
                                      : 'border border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#141416]'
                                  }`}
                                >
                                  <p
                                    className={`text-[11px] font-semibold ${
                                      reply.sender_role === 'admin'
                                        ? 'text-[#007AFF] dark:text-[#60A5FA]'
                                        : 'text-[#6B7280] dark:text-[#9CA3AF]'
                                    }`}
                                  >
                                    {reply.sender_role === 'admin' ? 'Linkos Team' : 'You'}
                                  </p>
                                  <p className="mt-0.5 text-[13px] text-[#111113] dark:text-[#F5F5F7] whitespace-pre-wrap">
                                    {reply.message}
                                  </p>
                                </div>
                              ))}

                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  void handleQuickReply(item);
                                }}
                                className="flex items-center gap-2 pt-1"
                              >
                                <input
                                  type="text"
                                  value={draft}
                                  onChange={(e) =>
                                    setReplyDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                                  }
                                  maxLength={2000}
                                  placeholder="Write a follow-up reply..."
                                  className="flex-1 h-9 px-3 rounded-xl border border-black/[0.09] dark:border-white/[0.11] bg-white dark:bg-[#141416] text-[13px] text-[#111113] dark:text-white placeholder:text-[#9CA3AF] outline-none focus:ring-2 focus:ring-[#007AFF]/35 focus:border-[#007AFF]"
                                />
                                <button
                                  type="submit"
                                  disabled={!draft.trim() || isSending}
                                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-3.5 text-[12.5px] font-semibold text-white transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                                >
                                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{isSending ? 'Sending…' : 'Reply'}</span>
                                </button>
                              </form>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}
                </div>

                <ScrollReveal direction="right" distance={36} delay={0.1} amount={0.1} className="md:col-start-2 lg:col-start-3">
                  <FeedbackRightRail />
                </ScrollReveal>
              </>
            )}
          </div>
        </main>
      </div>

      <MobileTabBar />
    </div>
  );
};
