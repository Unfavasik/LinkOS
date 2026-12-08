import { PublicNavbar } from '../components/common/PublicNavbar';
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Search, BookOpen, Clock } from 'lucide-react';
import useSWR from 'swr';
import { loadPublishedGuides, type Guide } from '../lib/guides';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { SeoHead } from '../components/common/SeoHead';
import { ScrollProgressBar, ScrollReveal } from '../components/landing/ScrollMotion';

const TAG_COLORS: Record<string, string> = {
  Guide: 'bg-[#007AFF]',
  Tutorial: 'bg-[#30B0C7]',
  Template: 'bg-[#34C759]',
  'Business Tip': 'bg-[#AF52DE]',
};

async function fetchGuides(): Promise<Guide[]> {
  return loadPublishedGuides();
}

export const GuidesListPage: React.FC<{ tagFilter?: string }> = ({ tagFilter }) => {
  const { data: guides, error } = useSWR('published-guides', fetchGuides);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!guides) return [];
    return guides.filter(
      (g) =>
        (!tagFilter || g.tag === tagFilter) &&
        (!q ||
          g.title.toLowerCase().includes(q) ||
          g.intro.toLowerCase().includes(q) ||
          g.tags.some((t) => t.toLowerCase().includes(q)))
    );
  }, [guides, query, tagFilter]);

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] pb-20 overflow-x-clip">
      <ScrollProgressBar />
      <SeoHead
        title="Guides & Tutorials | Linkos Resources"
        description="Step-by-step guides and tutorials to create, customize and grow your Linkos business page."
      />

      <PublicNavbar />

      {/* Light iOS hero */}
      <section className="bg-white border-b border-[#E5E5EA]">
        <div className="max-w-2xl md:max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-7">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px]">
            <Link to="/" className="text-[#007AFF] hover:underline font-medium">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" aria-hidden="true" />
            <Link to="/resources" className="text-[#007AFF] hover:underline font-medium">Resources</Link>
            <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" aria-hidden="true" />
            <span className="text-[#1C1C1E] font-medium">{tagFilter ? 'Business Tips' : 'Guides & Tutorials'}</span>
          </nav>

          <ScrollReveal direction="left" distance={40} amount={0.12} className="mt-4">
            <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
              Learn · Build · Grow
            </p>
            <h1 className="mt-1.5 text-[28px] sm:text-[32px] leading-[1.15] font-bold tracking-[-0.02em] text-[#111827] text-balance">
              {tagFilter ? (
                <>
                  Business <span className="text-[#007AFF]">Tips</span>
                </>
              ) : (
                <>
                  Guides &amp; <span className="text-[#007AFF]">Tutorials</span>
                </>
              )}
            </h1>
            <p className="mt-2 text-[15px] leading-[1.45] text-[#3C3C43]">
              {tagFilter
                ? 'Practical tips to get more customers and grow your business online.'
                : 'Step-by-step guides to create, customize and grow your business page. Pick one and follow along.'}
            </p>
          </ScrollReveal>

          <div className="relative mt-5">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#8E8E93]" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search guides by title or topic..."
              aria-label="Search guides"
              className="w-full h-12 pl-11 pr-4 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition"
            />
          </div>
        </div>
      </section>

      <main className="max-w-2xl md:max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-8">
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
          {tagFilter ? 'All Business Tips' : 'All Guides'}{' '}
          <span className="text-[#6B7280] font-medium text-[14px] tabular-nums">({filtered.length})</span>
        </h2>

        {error ? (
          <p className="text-center text-[14px] text-[#6B7280] py-10">Could not load guides. Please try again.</p>
        ) : !guides ? (
          <div className="mt-4 space-y-3" aria-label="Loading" role="status">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-24 rounded-2xl bg-white border border-[#E5E5EA]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-center text-[14px] text-[#6B7280] py-10">
            {query ? 'No guides match your search.' : 'No guides published yet — check back soon.'}
          </p>
        ) : (
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {filtered.map((g, idx) => (
              <li key={g.slug}>
                <ScrollReveal
                  direction={idx % 2 === 0 ? 'left' : 'right'}
                  distance={34}
                  delay={(idx % 2) * 0.05}
                  amount={0.1}
                  margin="0px 0px 0px 0px"
                  className="h-full"
                >
                  <Link
                    to={`/resources/guides/${g.slug}`}
                    className="h-full group flex gap-3.5 rounded-2xl border border-[#E5E5EA] bg-white p-3.5 hover:border-[#007AFF]/40 transition-colors"
                  >
                    {g.hero_url ? (
                      <img
                        src={g.hero_url}
                        alt=""
                        aria-hidden="true"
                        className="w-24 h-24 rounded-xl object-cover shrink-0 border border-[#E5E5EA]"
                        loading="lazy"
                      />
                    ) : (
                      <span className="w-24 h-24 rounded-xl bg-[#007AFF]/10 flex items-center justify-center shrink-0">
                        <BookOpen className="w-8 h-8 text-[#007AFF]" aria-hidden="true" />
                      </span>
                    )}
                    <span className="flex-1 min-w-0 flex flex-col">
                      <span className="flex items-center gap-2 flex-wrap">
                        <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold text-white ${TAG_COLORS[g.tag] || 'bg-[#007AFF]'}`}>
                          {g.tag}
                        </span>
                        {g.read_time && (
                          <span className="inline-flex items-center gap-1 text-[12px] text-[#6B7280] tabular-nums">
                            <Clock className="w-3 h-3" aria-hidden="true" />
                            {g.read_time}
                          </span>
                        )}
                      </span>
                      <span className="mt-1.5 block text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E] leading-snug text-balance group-hover:text-[#007AFF] transition-colors">
                        {g.title}
                      </span>
                      <span className="mt-1 block text-[13px] leading-[1.45] text-[#6B7280] line-clamp-2">
                        {g.intro}
                      </span>
                      {g.tags.length > 0 && (
                        <span className="mt-auto pt-1.5 flex items-center gap-1.5 flex-wrap">
                          {g.tags.slice(0, 3).map((t) => (
                            <span key={t} className="px-2 py-0.5 rounded-md bg-[#F2F2F7] text-[11px] font-medium text-[#6B7280]">
                              #{t}
                            </span>
                          ))}
                        </span>
                      )}
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0 self-center" aria-hidden="true" />
                  </Link>
                </ScrollReveal>
              </li>
            ))}
          </ul>
        )}
      </main>

      <MobileTabBar active="Resources" />
    </div>
  );
};
