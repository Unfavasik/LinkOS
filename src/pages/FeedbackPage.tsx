import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Inbox } from 'lucide-react';
import { PublicNavbar } from '../components/common/PublicNavbar';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { FeedbackHero } from '../components/feedback/FeedbackHero';
import { FeedbackSidebar } from '../components/feedback/FeedbackSidebar';
import { FeedbackForm } from '../components/feedback/FeedbackForm';
import { FeedbackRightRail } from '../components/feedback/FeedbackRightRail';
import { FeedbackSuccess } from '../components/feedback/FeedbackSuccess';
import { ScrollProgressBar, ScrollReveal } from '../components/landing/ScrollMotion';
import { iosToast } from '../lib/iosToastStore';

export const FeedbackPage: React.FC = () => {
  const [ticketId, setTicketId] = useState<string | null>(null);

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
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#007AFF]/20 dark:border-[#0A84FF]/25 bg-[#007AFF]/[0.06] dark:bg-[#0A84FF]/[0.10] px-4 py-3 text-[13px]">
            <div className="flex items-center gap-2.5 text-[#1E3A8A] dark:text-[#BFDBFE]">
              <Inbox className="w-4 h-4 text-[#007AFF] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
              <span>Already sent feedback? Check its status or read our team&apos;s reply.</span>
            </div>
            <Link
              to="/help/my-feedback"
              className="inline-flex items-center gap-1 font-semibold text-[#007AFF] dark:text-[#60A5FA] hover:opacity-80 transition-opacity whitespace-nowrap"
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
