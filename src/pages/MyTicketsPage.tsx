import { PublicNavbar } from '../components/common/PublicNavbar';
import React from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import useSWR from 'swr';
import {
  ChevronRight,
  FileText,
  LifeBuoy,
  MessageCircle,
  Ticket as TicketIcon,
} from 'lucide-react';
import { IosIcon } from '../components/common/IosIcon';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { SupportSidebar } from '../components/support/SupportSidebar';
import { TrackTicket } from '../components/support/TrackTicket';
import { fetchUserTickets, type SupportTicket, type TicketStatus } from '../lib/supportTickets';
import { useActiveUser } from '../lib/storage';
import { buildLoginRedirectUrl, readPersistedSupabaseSessionUser } from '../lib/authSession';
import { supabaseAuthStorage } from '../lib/volatileStorage';
import { ScrollProgressBar, ScrollReveal } from '../components/landing/ScrollMotion';
import { SkeletonListRows } from '../components/common/Skeleton';

/**
 * My Tickets — support-center page listing every ticket the user submitted
 * via Contact Support, in the same light design language as the Track My
 * Ticket view. Tapping a ticket opens the full TrackTicket detail (summary
 * card, conversation tabs, status timeline) via ?ticket=<id>.
 */

const STATUS_STYLE: Record<TicketStatus, { label: string; cls: string }> = {
  open: { label: 'Open', cls: 'bg-[#34C759]/10 border-[#34C759]/25 text-[#248A3D]' },
  in_progress: { label: 'In Progress', cls: 'bg-[#FF9500]/10 border-[#FF9500]/25 text-[#C96900]' },
  waiting_for_user: { label: 'Awaiting Your Response', cls: 'bg-[#AF52DE]/10 border-[#AF52DE]/25 text-[#8944AB]' },
  resolved: { label: 'Resolved', cls: 'bg-[#007AFF]/10 border-[#007AFF]/25 text-[#007AFF]' },
  closed: { label: 'Closed', cls: 'bg-[#F2F2F7] border-[#E5E5EA] text-[#6B7280]' },
};

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

export const MyTicketsPage: React.FC = () => {
  const location = useLocation();
  const user = useActiveUser();
  const persistedUser = readPersistedSupabaseSessionUser(supabaseAuthStorage);
  const { data: tickets, isLoading } = useSWR<SupportTicket[]>(
    user?.id ? ['my-support-tickets', user.id] : null,
    () => fetchUserTickets(user!.id),
    { refreshInterval: 30_000 },
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const openTicketId = searchParams.get('ticket');

  const openTicket = React.useMemo(
    () => tickets?.find((t) => t.ticket_id === openTicketId) ?? null,
    [tickets, openTicketId],
  );
  const ticketNotFound = Boolean(openTicketId && !isLoading && tickets && !openTicket);

  const closeTicket = () => setSearchParams({}, { replace: true });

  if (!user && !persistedUser) {
    return <Navigate to={buildLoginRedirectUrl(location.pathname, location.search)} replace />;
  }

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] font-sans overflow-x-clip">
      <ScrollProgressBar />
      <PublicNavbar />

      <div className="px-3 sm:px-4 pt-6 pb-24 md:pb-10">
        <main className="max-w-6xl mx-auto">
          {openTicket ? (
            <ScrollReveal direction="down" distance={28} amount={0.05} margin="0px 0px 0px 0px">
              <TrackTicket ticket={openTicket} onBack={closeTicket} backLabel="Back to My Tickets" />
            </ScrollReveal>
          ) : (
            <div className="grid md:grid-cols-[215px_minmax(0,1fr)] gap-6 items-start">
              <ScrollReveal direction="left" distance={34} amount={0.1}>
                <SupportSidebar variant="track" />
              </ScrollReveal>

              <div className="min-w-0">
                {/* Breadcrumb */}
                <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[13px] text-[#6B7280]">
                  <Link to="/help/contact" className="hover:text-[#007AFF] transition-colors">
                    Support
                  </Link>
                  <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" aria-hidden="true" />
                  <span className="text-[#1C1C1E] font-medium">My Tickets</span>
                </nav>

                {/* Header */}
                <ScrollReveal direction="right" distance={36} amount={0.12} className="mt-2">
                  <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#111827]">My Tickets</h1>
                  <p className="mt-1 text-[14px] leading-[1.45] text-[#6B7280]">
                    All the support requests you&apos;ve submitted. Tap a ticket to view updates and reply.
                  </p>
                </ScrollReveal>

                {ticketNotFound && (
                  <div
                    role="status"
                    className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FF9500]/30 bg-[#FF9500]/10 px-4 py-3 text-[13px] text-[#9A5200]"
                  >
                    <span>
                      Ticket <span className="font-semibold">{openTicketId}</span> was not found in your account.
                    </span>
                    <button
                      type="button"
                      onClick={closeTicket}
                      className="font-semibold text-[#007AFF] hover:underline"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {isLoading || !user ? (
                  <div className="mt-5 rounded-2xl bg-white border border-[#E5E5EA] overflow-hidden">
                    <SkeletonListRows rows={3} withAvatar />
                  </div>
                ) : !tickets || tickets.length === 0 ? (
                  <ScrollReveal direction="down" distance={30} amount={0.1}>
                    <section className="mt-5 rounded-2xl border border-[#E5E5EA] bg-white p-8 text-center">
                      <div className="flex justify-center">
                        <IosIcon icon={TicketIcon} color="blue" size="feature" />
                      </div>
                      <h2 className="mt-4 text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">No tickets yet</h2>
                      <p className="mx-auto mt-1.5 max-w-sm text-[14px] leading-[1.45] text-[#6B7280]">
                        Need help? Send us a message and our support team will get back to you.
                      </p>
                      <Link
                        to="/help/contact"
                        className="mt-5 inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] transition text-[14px] font-semibold text-white"
                      >
                        <MessageCircle className="w-4 h-4" aria-hidden="true" />
                        Contact Support
                      </Link>
                    </section>
                  </ScrollReveal>
                ) : (
                  <ul className="mt-5 space-y-3">
                    {tickets.map((t, idx) => {
                      const status = STATUS_STYLE[t.status];
                      const lastReply = t.replies[t.replies.length - 1];
                      return (
                        <li key={t.id}>
                          <ScrollReveal direction="down" distance={28} delay={Math.min(idx * 0.04, 0.2)} amount={0.1} margin="0px 0px 0px 0px">
                            <Link
                              to={`/help/tickets?ticket=${encodeURIComponent(t.ticket_id)}`}
                              className="block rounded-2xl border border-[#E5E5EA] bg-white p-5 hover:border-[#007AFF]/40 transition"
                              aria-label={`Open ticket ${t.ticket_id}`}
                            >
                              <div className="flex items-start gap-3.5">
                                <IosIcon icon={FileText} color="blue" size="feature" />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <p className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">{t.ticket_id}</p>
                                    <span
                                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-medium ${status.cls}`}
                                    >
                                      <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />
                                      {status.label}
                                    </span>
                                  </div>
                                  <p className="mt-0.5 text-[14px] text-[#3C3C43] truncate">{t.subject}</p>

                                  {lastReply && (
                                    <p className="mt-2 text-[13px] leading-[1.45] text-[#6B7280] line-clamp-2">
                                      <span className="font-medium text-[#1C1C1E]">
                                        {lastReply.by_role === 'user' ? 'You' : lastReply.by} replied:
                                      </span>{' '}
                                      {lastReply.message}
                                    </p>
                                  )}

                                  <p className="mt-2 text-[12px] text-[#8E8E93]">Created {fmt(t.created_at)}</p>
                                </div>
                                <ChevronRight className="w-4.5 h-4.5 text-[#C7C7CC] shrink-0 mt-2.5" aria-hidden="true" />
                              </div>
                            </Link>
                          </ScrollReveal>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {/* New ticket CTA */}
                <ScrollReveal direction="down" distance={26} amount={0.1} margin="0px 0px 0px 0px">
                  <Link
                    to="/help/contact"
                    className="mt-5 flex items-center justify-between w-full rounded-2xl border border-[#E5E5EA] bg-white p-5 hover:border-[#007AFF]/40 transition"
                  >
                    <span className="flex items-center gap-3.5">
                      <IosIcon icon={LifeBuoy} color="teal" size="feature" />
                      <span>
                        <span className="block text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Still need help?</span>
                        <span className="block text-[13px] text-[#6B7280]">Open a new support ticket</span>
                      </span>
                    </span>
                    <ChevronRight className="w-4.5 h-4.5 text-[#C7C7CC]" aria-hidden="true" />
                  </Link>
                </ScrollReveal>
              </div>
            </div>
          )}
        </main>
      </div>

      <MobileTabBar />
    </div>
  );
};
