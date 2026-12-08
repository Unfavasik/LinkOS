import React, { useState } from 'react';
import { PublicNavbar } from '../components/common/PublicNavbar';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { SupportHero } from '../components/support/SupportHero';
import { SupportSidebar } from '../components/support/SupportSidebar';
import { SupportForm } from '../components/support/SupportForm';
import { SupportRightRail } from '../components/support/SupportRightRail';
import { SupportFaq } from '../components/support/SupportFaq';
import { SupportSuccess } from '../components/support/SupportSuccess';
import { TrackTicket } from '../components/support/TrackTicket';
import { ScrollProgressBar, ScrollReveal } from '../components/landing/ScrollMotion';
import type { SupportTicket } from '../lib/supportTickets';

/**
 * Contact support page with three views:
 *  - form:    light iOS hero + grouped panels (Get Support sidebar, message form,
 *             quick-help rail, FAQ accordion)
 *  - success: "Request submitted" with the ticket ID and footer
 *  - track:   "Track My Ticket" with the conversation thread, status timeline
 */
export const ContactSupportPage: React.FC = () => {
  const [view, setView] = useState<'form' | 'success' | 'track'>('form');
  const [ticket, setTicket] = useState<SupportTicket | null>(null);

  const go = (next: typeof view) => {
    setView(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] font-sans overflow-x-clip">
      <ScrollProgressBar />
      <PublicNavbar mobileCentered />

      {view === 'success' ? (
        <ScrollReveal direction="down" distance={30} amount={0.05} margin="0px 0px 0px 0px">
          <SupportSuccess
            ticket={ticket}
            onTrack={() => go('track')}
            onBack={() => go('form')}
          />
        </ScrollReveal>
      ) : (
        <>
          {view === 'form' && (
            <ScrollReveal direction="down" distance={34} amount={0.12}>
              <SupportHero />
            </ScrollReveal>
          )}

          <div className="px-3 sm:px-4 pt-6 pb-24 md:pb-10">
            <main className="max-w-6xl mx-auto">
              {view === 'form' ? (
                <>
                  <div className="grid md:grid-cols-[250px_minmax(0,1fr)] lg:grid-cols-[250px_minmax(0,1fr)_320px] gap-6">
                    <ScrollReveal direction="left" distance={36} amount={0.1}>
                      <SupportSidebar variant="form" />
                    </ScrollReveal>
                    <ScrollReveal direction="down" distance={32} delay={0.05} amount={0.1}>
                      <SupportForm
                        onSuccess={(t) => {
                          setTicket(t);
                          go('success');
                        }}
                      />
                    </ScrollReveal>
                    <ScrollReveal direction="right" distance={36} delay={0.1} amount={0.1} className="md:col-start-2 lg:col-start-3">
                      <SupportRightRail />
                    </ScrollReveal>
                  </div>
                  <ScrollReveal direction="down" distance={34} amount={0.1} margin="0px 0px 0px 0px">
                    <SupportFaq />
                  </ScrollReveal>
                </>
              ) : (
                <ScrollReveal direction="down" distance={30} amount={0.05} margin="0px 0px 0px 0px">
                  <TrackTicket ticket={ticket} onBack={() => go('form')} />
                </ScrollReveal>
              )}
            </main>
          </div>
        </>
      )}

      <MobileTabBar active="Resources" />
    </div>
  );
};
