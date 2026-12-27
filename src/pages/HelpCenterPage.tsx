import { PublicNavbar } from '../components/common/PublicNavbar';
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  ChevronRight,
  ArrowRight,
  BookOpen,
  LayoutGrid,
  Settings,
  CreditCard,
  Globe,
  Wrench,
  Crown,
  Mail,
  FileText,
} from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { SeoHead } from '../components/common/SeoHead';
import { IosIcon, type IosIconColor } from '../components/common/IosIcon';
import { HairlineAccent } from '../components/hairline/HairlineAccent';
import { ScrollProgressBar, ScrollReveal } from '../components/landing/ScrollMotion';
import { useActiveUser } from '../lib/storage';
import { useIsAdmin } from '../lib/adminAuth';
import { resolveNavRole } from '../lib/navigationFlow';
import { buildLoginRedirectUrl } from '../lib/authSession';

interface HelpCategory {
  title: string;
  desc: string;
  meta: string;
  to: string;
  keywords: string[];
  icon: React.FC<{ className?: string }>;
  color: IosIconColor;
}

const CATEGORIES: HelpCategory[] = [
  {
    title: 'Getting Started',
    desc: 'Learn the basics and set up your account.',
    meta: 'Read guide',
    to: '/resources/how-to-create-your-first-business-page',
    keywords: ['create page', 'setup', 'onboarding', 'start', 'business page'],
    icon: BookOpen,
    color: 'blue',
  },
  {
    title: 'Templates',
    desc: 'Find, use and customize professional templates.',
    meta: 'Browse templates',
    to: '/templates',
    keywords: ['templates', 'design', 'theme', 'layout', 'customize'],
    icon: LayoutGrid,
    color: 'purple',
  },
  {
    title: 'Account & Settings',
    desc: 'Manage your profile, preferences and security.',
    meta: 'Open settings',
    to: '/dashboard/settings',
    keywords: ['account', 'username', 'profile', 'password', 'security'],
    icon: Settings,
    color: 'gray',
  },
  {
    title: 'Billing & Payments',
    desc: 'Plans, invoices, refunds and upgrades.',
    meta: 'View plans',
    to: '/pricing',
    keywords: ['billing', 'payments', 'plan', 'pro', 'invoice', 'refund'],
    icon: CreditCard,
    color: 'green',
  },
  {
    title: 'Domains & SEO',
    desc: 'Connect domain, custom SEO and improve visibility.',
    meta: 'Browse guides',
    to: '/resources/guides',
    keywords: ['custom domain', 'domain', 'dns', 'cname', 'ssl', 'seo'],
    icon: Globe,
    color: 'teal',
  },
  {
    title: 'Troubleshooting',
    desc: 'Fix common issues quickly.',
    meta: 'Contact support',
    to: '/help/contact',
    keywords: ['fix', 'error', 'issue', 'bug', 'support'],
    icon: Wrench,
    color: 'orange',
  },
];

const POPULAR_CHIPS = ['Create page', 'Custom domain', 'Billing', 'Templates'];

const POPULAR_ARTICLES: { title: string; desc: string; icon: React.ElementType; color: IosIconColor; to: string }[] = [
  {
    title: 'How to create your first business page',
    desc: 'Step-by-step guide to get you online.',
    icon: BookOpen,
    color: 'blue',
    to: '/resources/how-to-create-your-first-business-page',
  },
  {
    title: 'Best templates for restaurants & cafés',
    desc: 'Curated templates for food businesses.',
    icon: LayoutGrid,
    color: 'purple',
    to: '/resources/best-templates-for-restaurants-and-cafes',
  },
  {
    title: '10 ways to get more customers online',
    desc: 'Practical, low-cost growth tips.',
    icon: FileText,
    color: 'green',
    to: '/resources/10-ways-to-get-more-customers-online',
  },
];

export const HelpCenterPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const activeUser = useActiveUser();
  const isAdmin = useIsAdmin();
  const role = resolveNavRole(Boolean(activeUser), isAdmin);

  const normalizedQuery = query.trim().toLowerCase();

  const roleCategories = useMemo(
    () =>
      CATEGORIES.map((cat) => {
        if (cat.title !== 'Account & Settings') return cat;
        if (role === 'guest') {
          return {
            ...cat,
            meta: 'Sign in to manage settings',
            to: buildLoginRedirectUrl('/dashboard/settings'),
          };
        }
        if (role === 'admin') {
          return {
            ...cat,
            meta: 'Open admin settings',
            to: '/admin/settings',
          };
        }
        return cat;
      }),
    [role],
  );

  const filteredCategories = useMemo(() => {
    if (!normalizedQuery) return roleCategories;
    return roleCategories.filter(
      (cat) =>
        cat.title.toLowerCase().includes(normalizedQuery) ||
        cat.desc.toLowerCase().includes(normalizedQuery) ||
        cat.keywords.some((k) => k.includes(normalizedQuery))
    );
  }, [normalizedQuery, roleCategories]);

  const filteredArticles = useMemo(() => {
    if (!normalizedQuery) return POPULAR_ARTICLES;
    return POPULAR_ARTICLES.filter(
      (a) =>
        a.title.toLowerCase().includes(normalizedQuery) ||
        a.desc.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const noMatches = normalizedQuery.length > 0 && filteredCategories.length === 0 && filteredArticles.length === 0;

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] pb-20 overflow-x-clip">
      <ScrollProgressBar />
      <SeoHead title="Help Center | Linkos" description="Find answers, learn with guides, or get in touch with the Linkos support team." />

      <PublicNavbar />

      {/* Light iOS hero */}
      <section className="bg-white border-b border-[#E5E5EA]" aria-labelledby="help-heading">
        <div className="max-w-2xl md:max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-8">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px]">
            <Link to="/" className="text-[#007AFF] hover:underline font-medium">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" aria-hidden="true" />
            <span className="text-[#1C1C1E] font-medium">Help Center</span>
          </nav>

          <div className="relative mt-4 flex items-center justify-between gap-6">
            <ScrollReveal direction="left" distance={44} amount={0.12} className="max-w-xl">
              <span className="text-[13px] font-medium text-[#6B7280]">
                Support &amp; documentation
              </span>
              <h1 id="help-heading" className="mt-1.5 text-[28px] sm:text-[32px] leading-[1.15] font-bold tracking-[-0.02em] text-[#111827] text-balance">
                How can we help you?
              </h1>
              <p className="mt-2 text-[15px] leading-[1.45] text-[#3C3C43]">
                Find answers, learn with guides, or get in touch with our support team.
              </p>
            </ScrollReveal>
            <ScrollReveal direction="right" distance={44} delay={0.08} amount={0.12} className="hidden sm:block w-44 shrink-0">
              <HairlineAccent
                figure="query"
                surface="white"
                label="Interactive help search illustration"
                className="w-full"
              />
            </ScrollReveal>
          </div>

          {/* Search */}
          <form role="search" className="relative mt-5" onSubmit={(e) => e.preventDefault()}>
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-[#8E8E93]" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for help (e.g. templates, domain, billing...)"
              aria-label="Search for help"
              className="w-full h-12 pl-11 pr-4 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] outline-none focus:bg-white focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20 transition"
            />
          </form>

          {/* Popular chips */}
          <div className="mt-3.5 flex items-center gap-2 flex-wrap">
            <span className="text-[13px] font-medium text-[#6B7280]">Popular topics:</span>
            {POPULAR_CHIPS.map((chip) => {
              const active = normalizedQuery === chip.toLowerCase();
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setQuery(active ? '' : chip)}
                  className={`px-3.5 py-1.5 rounded-xl border text-[13px] font-medium transition-colors ${
                    active
                      ? 'border-[#007AFF] bg-[#007AFF] text-white'
                      : 'border-[#E5E5EA] bg-white text-[#1C1C1E] hover:bg-[#F2F2F7]'
                  }`}
                >
                  {chip}
                </button>
              );
            })}
            {query && (
              <Button variant="ghost" size="sm" label="Clear" onClick={() => setQuery('')} />
            )}
          </div>
        </div>
      </section>

      <main className="max-w-2xl md:max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-10">
        {noMatches ? (
          <div className="rounded-2xl border border-[#E5E5EA] bg-white py-12 px-4 text-center">
            <HairlineAccent
              figure="query"
              surface="white"
              label="No matching help topics"
              className="mx-auto max-w-[180px]"
            />
            <h2 className="mt-3 text-[16px] font-semibold text-[#1C1C1E]">
              No help topics matched &ldquo;{query}&rdquo;
            </h2>
            <p className="mt-1 text-[14px] text-[#6B7280]">
              Try a broader term like templates, domain, or billing, or contact our team directly.
            </p>
            <div className="mt-4 flex justify-center">
              <Button variant="secondary" size="sm" label="Clear search" onClick={() => setQuery('')} />
            </div>
          </div>
        ) : (
          <>
            {/* Category cards */}
            {filteredCategories.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                {filteredCategories.map((cat, idx) => {
                  const dir = idx % 3 === 0 ? 'left' : idx % 3 === 2 ? 'right' : 'down';
                  return (
                    <ScrollReveal key={cat.title} direction={dir} distance={34} delay={(idx % 3) * 0.05} amount={0.12} className="h-full">
                      <Link
                        to={cat.to}
                        className="h-full rounded-2xl border border-[#E5E5EA] bg-white p-4 flex flex-col min-h-[156px] hover:border-[#007AFF]/40 transition-colors"
                      >
                        <IosIcon icon={cat.icon} color={cat.color} size="feature" />
                        <h3 className="mt-3 text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E] leading-snug">{cat.title}</h3>
                        <p className="mt-1 text-[13px] leading-[1.45] text-[#6B7280]">{cat.desc}</p>
                        <span className="mt-auto pt-3 flex items-center justify-between text-[12px] font-medium text-[#007AFF]">
                          {cat.meta}
                          <ChevronRight className="w-4 h-4 text-[#C7C7CC]" aria-hidden="true" />
                        </span>
                      </Link>
                    </ScrollReveal>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* Priority support banner */}
        <ScrollReveal direction="left" distance={36} amount={0.14}>
          <div className="mt-5 rounded-2xl border border-[#E5E5EA] bg-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3.5">
            <IosIcon icon={Crown} color="orange" size="feature" />
            <div className="flex-1 min-w-0">
              <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Need priority support?</h3>
              <p className="mt-0.5 text-[14px] leading-[1.45] text-[#6B7280]">
                Go Pro for faster support, exclusive resources and expert help.
              </p>
            </div>
            <Link
              to="/pricing"
              className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 h-10 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-[14px] font-semibold text-white transition-colors"
            >
              Upgrade Now
              <ArrowRight className="w-4 h-4 text-white" aria-hidden="true" />
            </Link>
          </div>
        </ScrollReveal>

        {/* Still need help */}
        <ScrollReveal direction="right" distance={36} amount={0.14}>
          <div className="mt-4 rounded-2xl bg-white border border-[#E5E5EA] p-4 sm:p-5 flex items-start gap-3.5">
            <IosIcon icon={Mail} color="blue" size="feature" />
            <div className="flex-1 min-w-0">
              <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Still need help?</h3>
              <p className="mt-0.5 text-[14px] leading-[1.45] text-[#6B7280]">
                Can&apos;t find what you&apos;re looking for? Our support team is here to help.
              </p>
              <div className="mt-3 flex items-center gap-3 flex-wrap">
                <Link
                  to="/help/contact"
                  className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-[14px] font-semibold text-white transition-colors"
                >
                  Contact Support
                  <ArrowRight className="w-4 h-4 text-white" aria-hidden="true" />
                </Link>
                <span className="text-[12px] text-[#6B7280]">We usually reply within 24 hours.</span>
              </div>
            </div>
          </div>
        </ScrollReveal>

        {/* Popular articles */}
        {filteredArticles.length > 0 && (
          <ScrollReveal direction="down" distance={32} amount={0.1} margin="0px 0px 0px 0px">
            <div className="mt-7 flex items-center justify-between">
              <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                {normalizedQuery ? 'Matching Articles' : 'Popular Articles'}
              </h2>
              <Link to="/resources/guides" className="flex items-center gap-1 text-[14px] font-medium text-[#007AFF] hover:text-[#0066D6]">
                View All
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
            <ul className="mt-3 rounded-2xl border border-[#E5E5EA] bg-white overflow-hidden divide-y divide-[#E5E5EA]">
              {filteredArticles.map((a) => (
                <li key={a.title}>
                  <Link to={a.to} className="flex items-center gap-3 px-4 py-3.5 hover:bg-[#F2F2F7]/60 transition-colors group">
                    <IosIcon icon={a.icon} color={a.color} size="row" />
                    <span className="flex-1 min-w-0">
                      <span className="block text-[15px] font-semibold text-[#1C1C1E] leading-snug group-hover:text-[#007AFF] transition-colors">{a.title}</span>
                      <span className="block mt-0.5 text-[13px] text-[#6B7280] leading-snug">{a.desc}</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </ScrollReveal>
        )}
      </main>

      <MobileTabBar />
    </div>
  );
};
