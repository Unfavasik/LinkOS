import React, { useState } from 'react';
import { PublicNavbar } from '../components/common/PublicNavbar';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { FeedbackHero } from '../components/feedback/FeedbackHero';
import { FeedbackSidebar } from '../components/feedback/FeedbackSidebar';
import { FeedbackForm } from '../components/feedback/FeedbackForm';
import { FeedbackRightRail } from '../components/feedback/FeedbackRightRail';
import { FeedbackSuccess } from '../components/feedback/FeedbackSuccess';

export const FeedbackPage: React.FC = () => {
  const [ticketId, setTicketId] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] font-sans">
      <PublicNavbar />

      {!ticketId && <FeedbackHero />}

      <div className="px-3 sm:px-4 pt-6 pb-24 md:pb-10">
        <main className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-[215px_minmax(0,1fr)] lg:grid-cols-[215px_minmax(0,1fr)_320px] gap-6">
            <FeedbackSidebar variant={ticketId ? 'success' : 'form'} />

            {ticketId ? (
              <div className="md:col-start-2 lg:col-span-2">
                <FeedbackSuccess ticketId={ticketId} onReset={() => setTicketId(null)} />
              </div>
            ) : (
              <>
                <FeedbackForm onSuccess={setTicketId} />
                <div className="md:col-start-2 lg:col-start-3">
                  <FeedbackRightRail />
                </div>
              </>
            )}
          </div>
        </main>
      </div>

      <MobileTabBar active="Resources" />
    </div>
  );
};
