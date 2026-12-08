import { PublicNavbar } from '../components/common/PublicNavbar';
import React from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import { ChevronRight, CheckCircle2, PlayCircle, Clock, Image as ImageIcon } from 'lucide-react';
import useSWR from 'swr';
import { getGuideBySlug, type Guide } from '../lib/guides';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { SeoHead } from '../components/common/SeoHead';
import { ScrollProgressBar, ScrollReveal } from '../components/landing/ScrollMotion';

const TAG_COLORS: Record<string, string> = {
  Guide: 'bg-[#007AFF]',
  Tutorial: 'bg-[#30B0C7]',
  Template: 'bg-[#34C759]',
  'Business Tip': 'bg-[#AF52DE]',
};

async function fetchGuide(slug: string | undefined): Promise<Guide | undefined> {
  if (!slug) return undefined;
  return getGuideBySlug(slug);
}

export const GuideArticlePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: guide, isLoading } = useSWR(['guide', slug], () => fetchGuide(slug));

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F2F2F7] pb-24">
        <PublicNavbar />
        <div className="max-w-2xl mx-auto px-4 mt-8 space-y-4" aria-label="Loading" role="status">
          <div className="h-8 w-3/4 rounded-lg bg-white border border-[#E5E5EA]" />
          <div className="h-40 rounded-2xl bg-white border border-[#E5E5EA]" />
          <div className="h-4 w-full rounded bg-white border border-[#E5E5EA]" />
        </div>
        <MobileTabBar active="Resources" />
      </div>
    );
  }

  if (!guide || !guide.is_published) return <Navigate to="/resources/guides" replace />;

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] pb-24 overflow-x-clip">
      <ScrollProgressBar />
      <SeoHead title={`${guide.title} | Linkos Guides`} description={guide.intro} />

      <PublicNavbar />

      <main className="max-w-2xl mx-auto px-4 pt-5">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] flex-wrap">
          <Link to="/resources" className="text-[#007AFF] hover:underline font-medium">Resources</Link>
          <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" aria-hidden="true" />
          <Link to="/resources/guides" className="text-[#007AFF] hover:underline font-medium">Guides</Link>
          <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" aria-hidden="true" />
          <span className="text-[#1C1C1E] font-medium truncate max-w-[180px]">{guide.title}</span>
        </nav>

        <article className="mt-4 rounded-2xl border border-[#E5E5EA] bg-white p-5 sm:p-7">
          <ScrollReveal direction="down" distance={34} amount={0.12}>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className={`px-3 py-0.5 rounded-lg text-[12px] font-semibold text-white ${TAG_COLORS[guide.tag] || 'bg-[#007AFF]'}`}>
                {guide.tag}
              </span>
              {guide.read_time && (
                <span className="inline-flex items-center gap-1 text-[13px] text-[#6B7280]">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {guide.read_time}
                </span>
              )}
            </div>
            <h1 className="mt-3 text-[26px] sm:text-[30px] leading-[1.18] font-bold tracking-[-0.02em] text-[#111827] text-balance">
              {guide.title}
            </h1>
            {guide.intro && <p className="mt-3 text-[15px] leading-[1.45] text-[#3C3C43]">{guide.intro}</p>}

            {guide.tags.length > 0 && (
              <div className="mt-4 flex items-center gap-2 flex-wrap">
                {guide.tags.map((t) => (
                  <span key={t} className="px-3 py-1 rounded-lg border border-[#E5E5EA] bg-[#F2F2F7] text-[12px] font-medium text-[#3C3C43]">
                    #{t}
                  </span>
                ))}
              </div>
            )}

            {guide.hero_url && (
              <img
                src={guide.hero_url}
                alt={guide.hero_alt || guide.title}
                className="mt-5 w-full aspect-[16/10] object-cover rounded-2xl border border-[#E5E5EA]"
              />
            )}
          </ScrollReveal>

          {guide.learn.length > 0 && (
            <ScrollReveal direction="left" distance={34} amount={0.14}>
              <section className="mt-7" aria-labelledby="learn-heading">
                <h2 id="learn-heading" className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                  What you&apos;ll learn
                </h2>
                <ul className="mt-3.5 space-y-3">
                  {guide.learn.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-[#34C759] shrink-0 mt-px" aria-hidden="true" />
                      <span className="text-[14px] leading-[1.45] text-[#3C3C43]">{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </ScrollReveal>
          )}

          {guide.video_url ? (
            <ScrollReveal direction="down" distance={32} amount={0.14}>
              <section className="mt-6" aria-labelledby="guide-video-heading">
                <h2 id="guide-video-heading" className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                  {guide.video || 'Video tutorial'}
                </h2>
                <video
                  controls
                  playsInline
                  preload="metadata"
                  src={guide.video_url}
                  className="mt-3 w-full aspect-video rounded-2xl border border-[#E5E5EA] bg-black"
                />
              </section>
            </ScrollReveal>
          ) : (
            guide.video && (
              <ScrollReveal direction="down" distance={28} amount={0.14}>
                <button
                  type="button"
                  className="mt-6 w-full h-12 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] transition-colors flex items-center justify-center gap-2 text-[15px] font-semibold text-white"
                >
                  <PlayCircle className="w-5 h-5 text-white" aria-hidden="true" />
                  {guide.video}
                </button>
              </ScrollReveal>
            )
          )}

          <hr className="mt-8 border-[#E5E5EA]" />

          <div className="mt-7 space-y-8">
            {guide.steps.map((step, i) => (
              <ScrollReveal
                key={`${step.title}-${i}`}
                direction={i % 2 === 0 ? 'left' : 'right'}
                distance={36}
                amount={0.12}
                margin="0px 0px 0px 0px"
              >
                <section aria-labelledby={`step-${i}`}>
                  {guide.show_step_numbers !== false && (
                    <p className="text-[12px] font-medium text-[#6B7280] uppercase tracking-[0.04em]">Step {i + 1}</p>
                  )}
                  <h2 id={`step-${i}`} className="mt-1 text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                    {step.title}
                  </h2>
                  {step.body && <p className="mt-2 text-[14px] leading-[1.45] text-[#3C3C43]">{step.body}</p>}
                  {step.image_url && (
                    <figure className="mt-4">
                      <img
                        src={step.image_url}
                        alt={step.image_alt || step.title}
                        className="w-full rounded-2xl border border-[#E5E5EA]"
                        loading="lazy"
                      />
                      {step.image_alt && (
                        <figcaption className="mt-2 text-center text-[12px] font-medium text-[#6B7280]">
                          {step.image_alt}
                        </figcaption>
                      )}
                    </figure>
                  )}
                </section>
              </ScrollReveal>
            ))}
            {guide.steps.length === 0 && (
              <p className="flex items-center gap-2 text-[13px] text-[#6B7280]">
                <ImageIcon className="w-4 h-4" aria-hidden="true" />
                This guide has no steps yet.
              </p>
            )}
          </div>
        </article>

        <ScrollReveal direction="down" distance={24} amount={0.1} margin="0px 0px 0px 0px">
          <Link
            to="/resources/guides"
            className="mt-6 w-full h-12 rounded-xl border border-[#E5E5EA] bg-white hover:bg-[#F9F9FB] transition-colors flex items-center justify-center gap-2 text-[14px] font-semibold text-[#007AFF]"
          >
            <ChevronRight className="w-4 h-4 -rotate-180" aria-hidden="true" />
            Back to all guides
          </Link>
        </ScrollReveal>
      </main>

      <MobileTabBar active="Resources" />
    </div>
  );
};
