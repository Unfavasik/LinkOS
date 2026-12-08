import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight,
  Info,
  FileText,
  ShieldCheck,
  Users,
  Ban,
  Image,
  CreditCard,
  Copyright,
  Cookie,
  Trash2,
  ChevronDown,
} from 'lucide-react';
import { PublicNavbar } from '../components/common/PublicNavbar';
import { IosIcon, type IosIconColor } from '../components/common/IosIcon';
import { ScrollProgressBar, ScrollReveal } from '../components/landing/ScrollMotion';

interface PolicySection {
  title: string;
  body: string;
}

interface Policy {
  id: string;
  label: string;
  icon: React.ElementType;
  color: IosIconColor;
  intro: string;
  sections: PolicySection[];
}

const POLICIES: Policy[] = [
  {
    id: 'terms',
    label: 'Terms of Service',
    icon: FileText,
    color: 'blue',
    intro: 'These Terms of Service ("Terms") govern your access to and use of Linkos, including our website, tools, templates and related services. By creating an account or using our services, you agree to these terms.',
    sections: [
      { title: '1. Using Linkos', body: 'You must be at least 13 years old to use Linkos. You agree to provide accurate information and keep your account secure.' },
      { title: '2. Your Content', body: 'You own the content you create using Linkos. You are responsible for ensuring that your content does not violate any laws or third-party rights.' },
      { title: '3. Acceptable Use', body: 'You agree not to use Linkos for any illegal, harmful or abusive activities, including but not limited to spam, malware, hate speech or infringement of intellectual property.' },
      { title: '4. Account Suspension', body: 'We may suspend or terminate accounts that violate these Terms or our community guidelines. Suspended users may appeal the decision by contacting our support team.' },
      { title: '5. Changes to These Terms', body: 'We may update these Terms from time to time. Continued use of Linkos after an update means you accept the revised Terms.' },
    ],
  },
  {
    id: 'privacy',
    label: 'Privacy Policy',
    icon: ShieldCheck,
    color: 'green',
    intro: 'This Privacy Policy explains what information Linkos collects, how we use it, and the choices you have over your data.',
    sections: [
      { title: '1. Information We Collect', body: 'We collect the information you provide when creating an account (name, email, business details) and basic usage data such as page views and link clicks.' },
      { title: '2. How We Use Information', body: 'We use your information to provide and improve the service, show analytics inside your dashboard, and communicate important updates.' },
      { title: '3. Data Sharing', body: 'We do not sell your personal information. Data is only shared with service providers that help us operate Linkos, such as hosting and storage providers.' },
      { title: '4. Your Rights', body: 'You may request a copy of your data or ask us to delete your account and associated data at any time by contacting support.' },
    ],
  },
  {
    id: 'community',
    label: 'Community Guidelines',
    icon: Users,
    color: 'teal',
    intro: 'Our community guidelines keep Linkos safe and useful for everyone. These rules apply to all pages, content and interactions on the platform.',
    sections: [
      { title: '1. Be Honest', body: 'Represent your business accurately. Do not impersonate other people, businesses or brands.' },
      { title: '2. Be Respectful', body: 'Harassment, hate speech and abusive content directed at other users or visitors are not tolerated.' },
      { title: '3. Keep It Legal', body: 'Content that promotes illegal activities or products is prohibited and may result in immediate suspension.' },
    ],
  },
  {
    id: 'acceptable-use',
    label: 'Acceptable Use Policy',
    icon: Ban,
    color: 'red',
    intro: 'This policy describes activities that are prohibited when using Linkos.',
    sections: [
      { title: '1. Prohibited Activities', body: 'Do not use Linkos to distribute malware, run phishing schemes, send spam, or attempt to gain unauthorized access to other accounts or systems.' },
      { title: '2. Fair Resource Use', body: 'Do not place unreasonable load on our infrastructure, including automated scraping or abuse of the API.' },
      { title: '3. Enforcement', body: 'Violations may result in content removal, account suspension, or reporting to relevant authorities.' },
    ],
  },
  {
    id: 'content',
    label: 'Content Policy',
    icon: Image,
    color: 'purple',
    intro: 'Rules for the content you publish on your Linkos pages.',
    sections: [
      { title: '1. Ownership', body: 'You must own or have the rights to use any images, text or media you publish on your pages.' },
      { title: '2. Restricted Content', body: 'Adult content, graphic violence, and content that exploits or endangers minors are strictly prohibited.' },
      { title: '3. Accuracy', body: 'Prices, product descriptions and business details published on your page must be accurate and up to date.' },
    ],
  },
  {
    id: 'payments',
    label: 'Payments & Refunds',
    icon: CreditCard,
    color: 'green',
    intro: 'How payments, subscriptions and refunds work on Linkos.',
    sections: [
      { title: '1. Billing', body: 'Paid plans renew automatically at the end of each billing cycle until cancelled. You can cancel at any time from your account settings.' },
      { title: '2. Refunds', body: 'If you are not satisfied, contact us within 14 days of a charge and we will review your refund request.' },
      { title: '3. Failed Payments', body: 'Accounts with repeated failed payments may be downgraded to the free plan until the billing issue is resolved.' },
    ],
  },
  {
    id: 'dmca',
    label: 'DMCA Policy',
    icon: Copyright,
    color: 'indigo',
    intro: 'How to report copyright infringement on Linkos.',
    sections: [
      { title: '1. Filing a Report', body: 'If you believe content on Linkos infringes your copyright, send a notice to our support team with the page URL, a description of the work, and your contact information.' },
      { title: '2. Our Response', body: 'We review valid notices promptly and may remove the reported content and notify the page owner.' },
      { title: '3. Counter-Notice', body: 'Page owners may submit a counter-notice if they believe the content was removed in error.' },
    ],
  },
  {
    id: 'cookies',
    label: 'Cookies Policy',
    icon: Cookie,
    color: 'orange',
    intro: 'How Linkos uses cookies and similar technologies.',
    sections: [
      { title: '1. Essential Cookies', body: 'We use essential cookies to keep you signed in and to remember your preferences.' },
      { title: '2. Analytics', body: 'We use privacy-friendly analytics to understand how pages are used. No advertising trackers are used.' },
      { title: '3. Managing Cookies', body: 'You can clear or block cookies in your browser settings, though some features may stop working.' },
    ],
  },
  {
    id: 'data-deletion',
    label: 'Data Deletion',
    icon: Trash2,
    color: 'gray',
    intro: 'What happens when you delete your account or data.',
    sections: [
      { title: '1. Deleting Your Account', body: 'You can request account deletion from settings or by contacting support. Your profile, pages and website content will be permanently removed.' },
      { title: '2. Retention', body: 'Some data may be retained for a short period for security and legal purposes before being fully deleted.' },
      { title: '3. Public Pages', body: 'Deleting your account unpublishes all public pages immediately.' },
    ],
  },
];

export const LegalPage: React.FC = () => {
  const [activeId, setActiveId] = useState(POLICIES[0].id);
  const [mobileOpen, setMobileOpen] = useState(false);
  const active = POLICIES.find((p) => p.id === activeId) ?? POLICIES[0];

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] overflow-x-clip">
      <ScrollProgressBar />
      <PublicNavbar />

      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 pt-5 pb-16">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-[#6B7280]">
          <Link to="/" className="text-[#007AFF] hover:underline font-medium">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 text-[#C7C7CC]" />
          <span>Legal</span>
          <ChevronRight className="h-3.5 w-3.5 text-[#C7C7CC]" />
          <span className="text-[#1C1C1E] font-medium">Terms &amp; Policies</span>
        </nav>

        {/* Hero */}
        <ScrollReveal direction="down" distance={34} amount={0.12}>
          <div className="mt-4 flex items-start justify-between gap-4 rounded-2xl border border-[#E5E5EA] bg-white p-5 sm:p-6">
            <div className="min-w-0">
              <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">Legal &amp; Trust</p>
              <h1 className="mt-1.5 text-[28px] sm:text-[30px] font-bold tracking-[-0.02em] text-[#111827]">Terms &amp; Policies</h1>
              <p className="mt-2 max-w-md text-[14px] leading-[1.45] text-[#3C3C43] text-pretty">
                Clear guidelines for using Linkos. Please read our policies carefully before creating an account or using our services.
              </p>
            </div>
            <img
              src="/images/terms-hero.png"
              alt="Illustration of a policy document with a protection shield"
              className="hidden w-36 shrink-0 rounded-2xl border border-[#E5E5EA] sm:block"
            />
          </div>
        </ScrollReveal>

        {/* Commitment card */}
        <ScrollReveal direction="left" distance={34} delay={0.05} amount={0.12}>
          <div className="mt-4 flex items-start gap-3.5 rounded-2xl border border-[#E5E5EA] bg-white p-4">
            <IosIcon icon={Info} color="blue" size="feature" />
            <div>
              <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Our Commitment</h2>
              <p className="mt-1 text-[14px] leading-[1.45] text-[#3C3C43] text-pretty">
                We believe in transparency, fairness, and a safe platform for everyone. These policies explain your rights, responsibilities, and how we keep Linkos safe and reliable.
              </p>
            </div>
          </div>
        </ScrollReveal>

        <div className="mt-6 grid gap-5 lg:grid-cols-[280px_1fr]">
          {/* Sidebar */}
          <ScrollReveal direction="left" distance={36} amount={0.1}>
            <aside>
              {/* Mobile: horizontal chips */}
              <div className="flex gap-2 overflow-x-auto pb-1 lg:hidden" role="tablist" aria-label="Policies">
                {POLICIES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={p.id === activeId}
                    onClick={() => { setActiveId(p.id); setMobileOpen(true); }}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-[14px] font-medium transition-colors ${
                      p.id === activeId ? 'bg-[#007AFF] text-white font-semibold' : 'border border-[#E5E5EA] bg-white text-[#1C1C1E]'
                    }`}
                  >
                    <p.icon className="h-4 w-4" />
                    {p.label}
                  </button>
                ))}
              </div>
              {/* Desktop: grouped iOS list */}
              <div className="hidden lg:block rounded-2xl border border-[#E5E5EA] bg-white overflow-hidden divide-y divide-[#E5E5EA]" role="tablist" aria-label="Policies">
                {POLICIES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={p.id === activeId}
                    onClick={() => setActiveId(p.id)}
                    className={`flex w-full items-center justify-between px-3.5 py-3 text-[14px] transition-colors ${
                      p.id === activeId ? 'bg-[#007AFF]/10 text-[#007AFF] font-semibold' : 'text-[#1C1C1E] font-medium hover:bg-[#F2F2F7]/70'
                    }`}
                  >
                    <span className="inline-flex items-center gap-3 min-w-0">
                      <IosIcon icon={p.icon} color={p.color} size="compact" />
                      <span className="truncate">{p.label}</span>
                    </span>
                    <ChevronRight className={`h-4 w-4 shrink-0 ${p.id === activeId ? 'text-[#007AFF]' : 'text-[#C7C7CC]'}`} />
                  </button>
                ))}
              </div>
            </aside>
          </ScrollReveal>

          {/* Content panel */}
          <ScrollReveal key={active.id} direction="right" distance={34} amount={0.08} margin="0px 0px 0px 0px">
            <section className="rounded-2xl border border-[#E5E5EA] bg-white p-5 sm:p-6">
              <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#111827]">{active.label}</h2>
              <p className="mt-1 text-[12px] text-[#6B7280]">Last updated: Sep 24, 2026</p>

              <div className="mt-4 rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] p-4">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#007AFF]" />
                  <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Overview</h3>
                </div>
                <p className="mt-2 text-[14px] leading-[1.45] text-[#3C3C43]">{active.intro}</p>
              </div>

              <div className="mt-5 space-y-5">
                {active.sections.map((s) => (
                  <div key={s.title}>
                    <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">{s.title}</h3>
                    <p className="mt-1.5 text-[14px] leading-[1.45] text-[#3C3C43] text-pretty">{s.body}</p>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setMobileOpen(!mobileOpen)}
                className="mt-6 flex w-full items-center justify-between rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] px-4 py-3.5 text-[14px] font-semibold text-[#1C1C1E] hover:bg-[#E5E5EA]/70 transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <FileText className="h-4 w-4 text-[#007AFF]" />
                  Read Full {active.label}
                </span>
                <ChevronDown className={`h-4 w-4 text-[#6B7280] transition-transform ${mobileOpen ? 'rotate-180' : ''}`} />
              </button>
            </section>
          </ScrollReveal>
        </div>
      </div>
    </div>
  );
};
