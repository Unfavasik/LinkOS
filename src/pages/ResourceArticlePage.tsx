import { PublicNavbar } from '../components/common/PublicNavbar';
import React from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import {
  ChevronRight,
  CheckCircle2,
  PlayCircle,
} from 'lucide-react';
import { RESOURCE_ARTICLES, type ArticleStep } from '../data/resources';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { SeoHead } from '../components/common/SeoHead';
import { ScrollProgressBar, ScrollReveal } from '../components/landing/ScrollMotion';
import { getAppHost } from '../lib/siteConfig';

export const ScreenshotFrame: React.FC<{ src: string; alt: string; caption?: string; children?: React.ReactNode }> = ({
  src,
  alt,
  caption,
  children,
}) => (
  <figure className="relative mt-4">
    <div className="rounded-2xl border border-[#E5E5EA] bg-white overflow-hidden">
      <div className="flex items-center gap-1.5 px-3.5 h-8 bg-[#F9F9FB] border-b border-[#E5E5EA]">
        <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F57]" aria-hidden="true" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#FEBC2E]" aria-hidden="true" />
        <span className="w-2.5 h-2.5 rounded-full bg-[#28C840]" aria-hidden="true" />
        <span className="ml-2 flex-1 max-w-[220px] h-5 rounded-md bg-[#F2F2F7] flex items-center px-2 text-[10px] font-medium text-[#6B7280] truncate">
          {getAppHost()}
        </span>
      </div>
      <img src={src} alt={alt} className="w-full block" loading="lazy" />
    </div>
    {caption && (
      <figcaption className="mt-2 text-center text-[12px] font-medium text-[#6B7280]">{caption}</figcaption>
    )}
    {children}
  </figure>
);

const SignupVisual: React.FC = () => (
  <ScreenshotFrame
    src="/images/resources/guide/step1-signup.png"
    alt="Linkos Create Your Account screen with name, email and password fields"
    caption="The real Linkos sign-up screen — fill in your details and tap Create Account"
  />
);

const TemplatesVisual: React.FC = () => (
  <ScreenshotFrame
    src="/images/resources/guide/step2-templates.png"
    alt="Linkos templates gallery showing popular templates like Urban Brew Café and AutoCare Service Centre"
    caption="Browse 50+ ready-made templates — tap Use Template on the one you like"
  />
);

const CustomizeVisual: React.FC = () => (
  <ScreenshotFrame
    src="/images/resources/guide/step3-onboarding.png"
    alt="Linkos onboarding step asking for your business name and tagline"
    caption="Answer a few simple questions — your page builds itself as you go"
  />
);

const PublishVisual: React.FC = () => (
  <div className="mt-4 grid grid-cols-2 gap-3 items-start">
    <ScreenshotFrame
      src="/images/resources/guide/step4-published.png"
      alt="Published Urban Brew Café business page with WhatsApp, Call and Directions buttons"
    />
    <ScreenshotFrame
      src="/images/resources/guide/step4-dashboard.png"
      alt="Linkos dashboard showing page views, clicks and the live page link"
    />
    <p className="col-span-2 text-center text-[12px] font-medium text-[#6B7280]">
      Your live page (left) and your dashboard with views &amp; clicks (right)
    </p>
  </div>
);

export const STEP_VISUALS: Record<NonNullable<ArticleStep['visual']>, React.FC> = {
  signup: SignupVisual,
  templates: TemplatesVisual,
  customize: CustomizeVisual,
  publish: PublishVisual,
};

export const ResourceArticlePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const article = RESOURCE_ARTICLES.find((a) => a.slug === slug);

  if (!article) return <Navigate to="/resources" replace />;

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] pb-24 overflow-x-clip">
      <ScrollProgressBar />
      <SeoHead title={`${article.title} | Linkos Resources`} description={article.intro} />

      <PublicNavbar />

      <main className="max-w-2xl mx-auto px-4 pt-5">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] flex-wrap">
          <Link to="/resources" className="text-[#007AFF] hover:underline font-medium">Resources</Link>
          <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" aria-hidden="true" />
          <span className="text-[#6B7280] font-medium">Guides</span>
          <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" aria-hidden="true" />
          <span className="text-[#1C1C1E] font-medium">Create Your First Page</span>
        </nav>

        <article className="mt-4 rounded-2xl border border-[#E5E5EA] bg-white p-5 sm:p-7">
          <ScrollReveal direction="down" distance={34} amount={0.12}>
            <div className="flex items-center gap-2.5">
              <span className={`px-3 py-0.5 rounded-lg text-[12px] font-semibold text-white ${article.tagColor}`}>
                {article.tag}
              </span>
              <span className="text-[13px] text-[#6B7280]">{article.readTime}</span>
            </div>
            <h1 className="mt-3 text-[26px] sm:text-[30px] leading-[1.18] font-bold tracking-[-0.02em] text-[#111827] text-balance">
              {article.title}
            </h1>
            <p className="mt-3 text-[15px] leading-[1.45] text-[#3C3C43]">{article.intro}</p>

            <img
              src={article.hero}
              alt={article.heroAlt}
              className="mt-5 w-full aspect-[16/10] object-cover rounded-2xl border border-[#E5E5EA]"
            />
          </ScrollReveal>

          <ScrollReveal direction="left" distance={36} amount={0.14}>
            <section className="mt-7" aria-labelledby="learn-heading">
              <h2 id="learn-heading" className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                What you&apos;ll learn
              </h2>
              <ul className="mt-3.5 space-y-3">
                {article.learn.map((item, idx) => (
                  <li key={`${item}-${idx}`} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-[#34C759] shrink-0 mt-px" aria-hidden="true" />
                    <span className="text-[14px] leading-[1.45] text-[#3C3C43]">{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          </ScrollReveal>

          {article.video && (
            <ScrollReveal direction="down" distance={28} amount={0.14}>
              <button
                type="button"
                className="mt-6 w-full h-12 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] transition-colors flex items-center justify-center gap-2 text-[15px] font-semibold text-white"
              >
                <PlayCircle className="w-5 h-5 text-white" aria-hidden="true" />
                {article.video}
              </button>
            </ScrollReveal>
          )}

          <hr className="mt-8 border-[#E5E5EA]" />

          <div className="mt-7 space-y-8">
            {article.steps.map((step, idx) => {
              const Visual = step.visual ? STEP_VISUALS[step.visual] : null;
              return (
                <ScrollReveal
                  key={`${step.title}-${idx}`}
                  direction={idx % 2 === 0 ? 'left' : 'right'}
                  distance={36}
                  amount={0.12}
                  margin="0px 0px 0px 0px"
                >
                  <section aria-labelledby={step.title.replace(/[^a-z0-9]/gi, '-').toLowerCase()}>
                    <h2
                      id={step.title.replace(/[^a-z0-9]/gi, '-').toLowerCase()}
                      className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]"
                    >
                      {step.title}
                    </h2>
                    <p className="mt-2 text-[14px] leading-[1.45] text-[#3C3C43]">{step.body}</p>
                    {Visual && <Visual />}
                  </section>
                </ScrollReveal>
              );
            })}
          </div>
        </article>
      </main>

      <MobileTabBar active="Resources" />
    </div>
  );
};
