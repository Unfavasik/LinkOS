import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import useSWR from 'swr';
import { ArrowRight, Inbox } from 'lucide-react';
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
import { fetchMyFeedback } from '../lib/feedback';

export const FeedbackPage: React.FC = () => {
  const [ticketId, setTicketId] = useState<string | null>(null);
  const activeUser = useActiveUser();

  const { data: myItems } = useSWR(
    activeUser?.id ? ['my-feedback', activeUser.id] : null,
    fetchMyFeedback,
    { revalidateOnFocus: false },
  );

  const repliedCount = (myItems ?? []).filter((item) => Boolean(item.admin_response)).length;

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
          {/* Apple/SaaS My Feedback & Replies Status Card */}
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
                  Check its status or read our team&apos;s reply.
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
                <ScrollReveal direction="down" distance={32} delay={0.05} amount={0.1}>
                  <FeedbackForm
                    onSuccess={(id) => {
                      setTicketId(id);
                      iosToast.success('Feedback Sent', 'Thank you! Our team will review it privately.');
                    }}
                  />
                </ScrollReveal>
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
