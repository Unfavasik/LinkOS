import React, { useState } from 'react';
import { Link } from 'react-router-dom';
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
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] font-sans overflow-x-clip">
      <ScrollProgressBar />
      <PublicNavbar />

      {!ticketId && (
        <ScrollReveal direction="down" distance={34} amount={0.12}>
          <FeedbackHero />
        </ScrollReveal>
      )}

      <div className="px-3 sm:px-4 pt-6 pb-24 md:pb-10">
        <main className="max-w-6xl mx-auto">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-[13px] text-blue-900">
            <span>Already sent feedback? Check its status or read the team&apos;s reply.</span>
            <Link to="/help/my-feedback" className="font-semibold text-[#007AFF] hover:underline">My feedback &amp; replies</Link>
          </div>
          <div className="grid md:grid-cols-[215px_minmax(0,1fr)] lg:grid-cols-[215px_minmax(0,1fr)_320px] gap-6">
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

      <MobileTabBar active="Resources" />
    </div>
  );
};
