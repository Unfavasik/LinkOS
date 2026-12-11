import { PublicNavbar } from '../components/common/PublicNavbar';
import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Megaphone } from 'lucide-react';
import useSWR from 'swr';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { SeoHead } from '../components/common/SeoHead';
import { IosIcon } from '../components/common/IosIcon';
import { loadPublishedAnnouncements, type Announcement } from '../lib/announcements';
import { ScrollProgressBar, ScrollReveal } from '../components/landing/ScrollMotion';
import { SkeletonMediaCards } from '../components/common/Skeleton';

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });

const isNew = (iso: string) => Date.now() - new Date(iso).getTime() < 7 * 24 * 60 * 60 * 1000;

const AnnouncementCard: React.FC<{ a: Announcement }> = ({ a }) => (
  <article className="rounded-2xl border border-[#E5E5EA] bg-white p-5">
    <div className="flex items-start gap-3.5">
      <IosIcon icon={Megaphone} color="blue" size="feature" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">{a.title}</h2>
          {isNew(a.created_at) && (
            <span className="px-2 py-0.5 rounded-md bg-[#007AFF]/10 text-[11px] font-semibold text-[#007AFF] uppercase tracking-[0.04em]">
              New
            </span>
          )}
        </div>
        <p className="mt-1.5 text-[14px] leading-[1.45] text-[#3C3C43] whitespace-pre-wrap">{a.body}</p>
        <p className="mt-2.5 text-[12px] text-[#8E8E93]">{fmtDate(a.created_at)}</p>
      </div>
    </div>
  </article>
);

export const AnnouncementsPage: React.FC = () => {
  const { data: items, isLoading } = useSWR('published-announcements', () => loadPublishedAnnouncements());
  const list = items ?? [];

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] font-sans pb-24 overflow-x-clip">
      <ScrollProgressBar />
      <SeoHead title="Announcements | Linkos" description="Product updates and announcements from the Linkos team." />
      <PublicNavbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-8">
        <ScrollReveal direction="left" distance={36} amount={0.12}>
          <header className="mb-6">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[13px] text-[#6B7280]">
              <Link to="/help" className="text-[#007AFF] hover:underline font-medium">Support</Link>
              <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" aria-hidden="true" />
              <span className="text-[#1C1C1E] font-medium">Announcements</span>
            </nav>
            <div className="mt-2 flex items-center gap-3">
              <IosIcon icon={Megaphone} color="blue" size="feature" />
              <div>
                <h1 className="text-[28px] font-bold tracking-[-0.02em] text-[#111827]">
                  Announcements
                </h1>
                <p className="text-[14px] text-[#6B7280]">
                  Product updates, new features and news from the Linkos team.
                </p>
              </div>
            </div>
          </header>
        </ScrollReveal>

        {isLoading ? (
          <SkeletonMediaCards count={3} columns={1} />
        ) : list.length === 0 ? (
          <ScrollReveal direction="down" distance={30} amount={0.12}>
            <div className="rounded-2xl border border-[#E5E5EA] bg-white p-10 text-center">
              <div className="flex justify-center">
                <IosIcon icon={Megaphone} color="blue" size="feature" />
              </div>
              <h2 className="mt-4 text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">No announcements yet</h2>
              <p className="mt-1 text-[14px] text-[#6B7280]">Updates from the Linkos team will appear here.</p>
            </div>
          </ScrollReveal>
        ) : (
          <div className="space-y-3.5">
            {list.map((a, idx) => (
              <ScrollReveal
                key={a.id}
                direction={idx % 2 === 0 ? 'left' : 'right'}
                distance={34}
                delay={Math.min(idx * 0.04, 0.2)}
                amount={0.1}
                margin="0px 0px 0px 0px"
              >
                <AnnouncementCard a={a} />
              </ScrollReveal>
            ))}
          </div>
        )}
      </main>

      <MobileTabBar active="Resources" />
    </div>
  );
};
