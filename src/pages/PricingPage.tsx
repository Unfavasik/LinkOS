import { PublicNavbar } from '../components/common/PublicNavbar';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight, Zap, Sparkles, RefreshCw, ShieldCheck, Gem,
  Check, X, Crown, Leaf, Rocket, Building2, Globe, CalendarClock, Ban,
  Star, Facebook, Twitter, Instagram, Youtube, Linkedin, Headphones, IndianRupee,
} from 'lucide-react';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import { LinkOsLogo } from '../components/common/LinkOsLogo';
import { PhoneMockup } from './AboutPage';
import { StorageService } from '../lib/storage';
import { IosIcon, type IosIconColor } from '../components/common/IosIcon';
import { HairlineAccent, type HairlineFigureKey } from '../components/hairline/HairlineAccent';
import { ScrollProgressBar, ScrollReveal } from '../components/landing/ScrollMotion';

type Plan = {
  id: string;
  name: string;
  tagline: string;
  monthly: number;
  yearly: number;
  forever?: boolean;
  icon: typeof Leaf;
  iconColor: IosIconColor;
  popular?: boolean;
  cta: string;
  features: string[];
};

const PLANS: Plan[] = [
  {
    id: 'free', name: 'Free', tagline: 'Get started with the basics',
    monthly: 0, yearly: 0, forever: true, icon: Leaf, iconColor: 'green',
    cta: 'Get Started',
    features: ['1 business page', 'Linkos branding', 'Basic templates', 'Up to 5 products/services', 'Standard support'],
  },
  {
    id: 'starter', name: 'Starter', tagline: 'For small businesses',
    monthly: 299, yearly: 239, icon: Rocket, iconColor: 'blue',
    cta: 'Start Starter',
    features: ['Custom domain (linkos.app/yourname)', 'Remove Linkos branding', 'Unlimited products & services', 'Contact & location', 'Gallery & reviews', 'Basic analytics'],
  },
  {
    id: 'pro', name: 'Pro', tagline: 'For growing businesses',
    monthly: 599, yearly: 479, icon: Crown, iconColor: 'orange', popular: true,
    cta: 'Start Pro',
    features: ['Everything in Starter', 'Premium templates', 'Advanced customization', 'Online booking / WhatsApp CTAs', 'Discounts & offers', 'Customer reviews', 'Social media links', 'Priority support'],
  },
  {
    id: 'business', name: 'Business', tagline: 'For multiple locations',
    monthly: 1199, yearly: 959, icon: Building2, iconColor: 'purple',
    cta: 'Start Business',
    features: ['Everything in Pro', 'Multiple business pages', 'Team collaboration', 'Advanced analytics', 'Custom domain support', 'API access (coming soon)', 'Priority support'],
  },
];

type Cell = boolean | string;

const COMPARISON: { label: string; values: [Cell, Cell, Cell, Cell] }[] = [
  { label: 'Business page', values: ['1', '1', '1', 'Multiple'] },
  { label: 'Linkos branding', values: [true, false, false, false] },
  { label: 'Custom domain', values: [false, true, true, true] },
  { label: 'Products & Services', values: ['Up to 5', 'Unlimited', 'Unlimited', 'Unlimited'] },
  { label: 'Gallery & media', values: [true, true, true, true] },
  { label: 'Customer reviews', values: [false, true, true, true] },
  { label: 'Social media links', values: [false, true, true, true] },
  { label: 'Advanced customization', values: [false, false, true, true] },
  { label: 'Analytics', values: ['Basic', 'Basic', 'Advanced', 'Advanced'] },
  { label: 'Team members', values: [false, false, false, true] },
  { label: 'Priority support', values: [false, false, true, true] },
];

const ADD_ONS: { icon: React.ElementType; color: IosIconColor; name: string; price: number; text: string }[] = [
  { icon: Globe, color: 'teal', name: 'Custom Domain', price: 199, text: 'Use your own domain (e.g. yourbusiness.in)' },
  { icon: CalendarClock, color: 'purple', name: 'Online Booking', price: 149, text: 'Let customers book appointments directly' },
  { icon: Ban, color: 'red', name: 'Remove Linkos Branding', price: 99, text: 'A fully white-label customer experience' },
];

const GUARANTEES: { figure: HairlineFigureKey; title: string; copy: string; caption: string }[] = [
  {
    figure: 'vault',
    title: 'Encrypted billing & data',
    copy: 'No lock-in contracts, transparent invoices, and instant downgrades whenever you need.',
    caption: 'Billing protection',
  },
  {
    figure: 'hub',
    title: 'Custom domain routing',
    copy: 'Connect your own .com or .in domain with automatic SSL provisioning and fast DNS failover.',
    caption: 'SSL & DNS edge',
  },
  {
    figure: 'cabinet',
    title: 'Instant multi-store scaling',
    copy: 'Add catalogs, team seats, or new storefront locations without migrating your links or QR standees.',
    caption: 'Workspace capacity',
  },
];

const TESTIMONIALS = [
  { photo: '/images/about/team-asik.webp', name: 'Arif Khan', business: 'Brew & Bites Café', text: 'Super easy to use. Got my café page live in 10 minutes.' },
  { photo: '/images/about/team-nadia.webp', name: 'Priya Das', business: 'Glow Beauty Salon', text: 'Linkos helped us get more customers from Google.' },
  { photo: '/images/about/team-rafid.webp', name: 'Rohit Saha', business: 'Drive Auto Services', text: 'Best platform for small businesses. Worth every rupee.' },
];

const trustBadges = [
  { icon: Sparkles, label: 'No coding needed' },
  { icon: RefreshCw, label: 'Cancel anytime' },
  { icon: ShieldCheck, label: 'Secure & reliable' },
  { icon: Gem, label: 'Trusted by 10K+ businesses' },
];

const CellValue = ({ v }: { v: Cell }) =>
  v === true ? (
    <Check className="w-4 h-4 text-[#34C759] mx-auto" aria-label="Included" />
  ) : v === false ? (
    <X className="w-4 h-4 text-[#C7C7CC] mx-auto" aria-label="Not included" />
  ) : (
    <span className="text-[13px] text-[#3C3C43]">{v}</span>
  );

export default function PricingPage() {
  const [yearly, setYearly] = useState(false);
  const [searchParams] = useSearchParams();
  const [purchased, setPurchased] = useState<string | null>(null);

  const handleChoosePlan = (planId: string) => {
    if (planId === 'free') return;
    StorageService.setUserPlan(planId);
    setPurchased(planId);
  };

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] font-sans overflow-x-clip">
      <PublicNavbar />
      <ScrollProgressBar />

      {/* ── Hero ── */}
      <div className="bg-white border-b border-[#E5E5EA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="relative pt-8 pb-10 md:pb-12">
            <ScrollReveal direction="left" distance={44} className="max-w-xl">
              <p className="text-[13px] font-medium text-[#6B7280]">
                Transparent pricing
              </p>
              <h1 className="mt-2 text-[28px] sm:text-[36px] md:text-[40px] font-bold tracking-[-0.02em] leading-[1.12] text-[#111827]">
                Choose a plan<br />that fits your business
              </h1>
              <p className="mt-3.5 text-[15px] text-[#3C3C43] leading-[1.45]">
                Everything you need to create a beautiful online presence.<br className="hidden sm:block" /> Start free, upgrade anytime.
              </p>
              <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2">
                {trustBadges.map((b) => (
                  <span key={b.label} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#3C3C43]">
                    <b.icon className="w-4 h-4 text-[#007AFF]" /> {b.label}
                  </span>
                ))}
              </div>
            </ScrollReveal>

            {/* phone preview (desktop) */}
            <ScrollReveal direction="right" distance={48} delay={0.08} className="hidden md:flex justify-end absolute top-4 right-4 pointer-events-none">
              <div className="mt-2 pointer-events-auto" aria-hidden="true">
                <PhoneMockup />
              </div>
            </ScrollReveal>

            {/* Astryx segmented billing control */}
            <ScrollReveal distance={24} delay={0.1} className="mt-8 flex justify-center">
              <SegmentedControl
                label="Billing interval"
                size="md"
                value={yearly ? 'yearly' : 'monthly'}
                onChange={(val) => setYearly(val === 'yearly')}
              >
                <SegmentedControlItem value="monthly" label="Monthly" />
                <SegmentedControlItem value="yearly" label="Yearly · Save 20%" />
              </SegmentedControl>
            </ScrollReveal>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8">
        {/* ── Plan cards ── */}
        {purchased && (
          <div className="mb-6 rounded-2xl border border-[#34C759]/30 bg-white p-4 flex flex-wrap items-center gap-3" role="status">
            <IosIcon icon={Check} color="green" size="compact" />
            <p className="flex-1 min-w-[200px] text-[14px] font-semibold text-[#1C1C1E]">
              {purchased.charAt(0).toUpperCase() + purchased.slice(1)} plan activated — Pro templates are now unlocked.
            </p>
            {searchParams.get('template') && (
              <Link
                to={`/templates/preview/${searchParams.get('template')}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#34C759] hover:bg-[#2DB24D] px-4 h-9 text-[13px] font-semibold text-white transition-colors"
              >
                Use Your Template <ArrowRight className="w-4 h-4 text-white" aria-hidden="true" />
              </Link>
            )}
          </div>
        )}

        <section className="grid sm:grid-cols-2 md:grid-cols-4 gap-4" aria-label="Pricing plans">
          {PLANS.map((p, idx) => (
            <ScrollReveal
              key={p.id}
              direction={idx === 0 ? 'left' : idx === 3 ? 'right' : undefined}
              delay={idx * 0.06}
              distance={44}
              className="h-full"
            >
              <div
                className={`h-full relative flex flex-col rounded-2xl border p-5 bg-white transition-colors ${
                  p.popular
                    ? 'border-[#007AFF] ring-1 ring-[#007AFF]/20'
                    : 'border-[#E5E5EA] hover:border-[#C7C7CC]'
                }`}
              >
                {p.popular && (
                  <span className="absolute -top-3 right-4 rounded-lg bg-[#007AFF] px-3 py-0.5 text-[11px] font-semibold text-white">
                    Most Popular
                  </span>
                )}
                <IosIcon icon={p.icon} color={p.iconColor} size="feature" />
                <h2 className="mt-3 text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                  {p.name}
                </h2>
                <p className="text-[13px] text-[#6B7280]">{p.tagline}</p>
                <p className="mt-3 flex items-center gap-1 text-[#111827]">
                  <IndianRupee className="w-5 h-5 text-[#111827]" strokeWidth={2.3} aria-label="Rupees" />
                  <span className="text-[30px] font-bold tracking-[-0.02em] tabular-nums">
                    {yearly ? p.yearly : p.monthly}
                  </span>
                  <span className="text-[13px] text-[#6B7280]">{p.forever ? '/ forever' : '/ month'}</span>
                </p>
                <ul className="mt-4 space-y-2 flex-1">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-[14px] text-[#3C3C43] leading-[1.4]">
                      <Check className="w-4 h-4 text-[#34C759] shrink-0 mt-0.5" /> <span>{f}</span>
                    </li>
                  ))}
                </ul>
                {p.id === 'free' ? (
                  <Link
                    to="/signup"
                    className="mt-5 inline-flex items-center justify-center rounded-xl h-10 text-[14px] font-medium border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 text-[#1C1C1E] transition-colors"
                  >
                    {p.cta}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleChoosePlan(p.id)}
                    className={`mt-5 inline-flex items-center justify-center rounded-xl h-10 text-[14px] font-semibold transition-colors ${
                      purchased === p.id
                        ? 'bg-[#34C759] text-white'
                        : p.popular
                        ? 'bg-[#007AFF] hover:bg-[#0066D6] text-white'
                        : 'border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 text-[#1C1C1E]'
                    }`}
                  >
                    {purchased === p.id ? 'Purchased — Active' : p.cta}
                  </button>
                )}
              </div>
            </ScrollReveal>
          ))}
        </section>

        {/* mobile contact card */}
        <section className="mt-4 md:hidden rounded-2xl border border-[#E5E5EA] bg-white p-5">
          <div className="flex items-center gap-3">
            <IosIcon icon={Headphones} color="teal" size="feature" />
            <div className="flex-1">
              <h2 className="text-[15px] font-semibold text-[#1C1C1E]">Need something custom?</h2>
              <p className="mt-0.5 text-[13px] text-[#6B7280]">Contact our team for special pricing.</p>
            </div>
          </div>
          <a
            href="mailto:hello@linkos.app"
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] h-10 text-[14px] font-semibold text-white transition-colors"
          >
            Contact Us <ArrowRight className="w-4 h-4 text-white" />
          </a>
        </section>

        {/* ── Comparison table ── */}
        <section className="mt-12" aria-label="Compare all features">
          <ScrollReveal distance={40}>
            <h2 className="text-[26px] font-bold tracking-[-0.02em] text-[#111827]">Compare all features</h2>
            <p className="mt-1 text-[15px] text-[#6B7280]">See how every plan scales as your business grows.</p>
            <div className="mt-4 overflow-x-auto rounded-2xl border border-[#E5E5EA] bg-white">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="bg-[#F9F9FB] text-left border-b border-[#E5E5EA]">
                    <th scope="col" className="px-4 py-3 text-[13px] font-semibold text-[#6B7280]">Features</th>
                    {PLANS.map((p) => (
                      <th key={p.id} scope="col" className="px-4 py-3 text-center text-[14px] font-semibold text-[#1C1C1E]">{p.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E5EA]">
                  {COMPARISON.map((row) => (
                    <tr key={row.label} className="hover:bg-[#F9F9FB]">
                      <th scope="row" className="px-4 py-3 text-left text-[14px] font-medium text-[#1C1C1E]">{row.label}</th>
                      {row.values.map((v, vi) => (
                        <td key={vi} className="px-4 py-3 text-center"><CellValue v={v} /></td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ScrollReveal>
        </section>

        {/* ── Add-ons ── */}
        <section className="mt-12" aria-label="Add-ons">
          <ScrollReveal distance={36}>
            <h2 className="text-[26px] font-bold tracking-[-0.02em] text-[#111827]">Optional add-ons</h2>
            <p className="mt-1 text-[15px] text-[#6B7280]">Enhance your page with dedicated capabilities anytime.</p>
          </ScrollReveal>
          <div className="mt-4 grid sm:grid-cols-3 gap-4">
            {ADD_ONS.map((a, idx) => (
              <ScrollReveal
                key={a.name}
                direction={idx === 0 ? 'left' : idx === 2 ? 'right' : undefined}
                delay={idx * 0.07}
                distance={42}
                className="h-full"
              >
                <div className="h-full rounded-2xl border border-[#E5E5EA] bg-white p-5 flex flex-col">
                  <div className="flex items-start gap-3">
                    <IosIcon icon={a.icon} color={a.color} size="feature" />
                    <div>
                      <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">{a.name}</h3>
                      <p className="mt-0.5 text-[15px] font-semibold inline-flex items-center gap-0.5 tabular-nums text-[#111827]">
                        <IndianRupee className="w-3.5 h-3.5" aria-label="Rupees" />{a.price}
                        <span className="text-[13px] font-normal text-[#6B7280]">/ month</span>
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-[14px] text-[#3C3C43] flex-1 leading-[1.45]">{a.text}</p>
                  <Link
                    to="/signup"
                    className="mt-4 inline-flex items-center justify-center rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 h-9 text-[14px] font-medium text-[#1C1C1E] transition-colors"
                  >
                    Add Now
                  </Link>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </section>

        {/* ── Platform guarantees (interactive Hairline figures) ── */}
        <section className="mt-12" aria-label="Platform guarantees">
          <ScrollReveal distance={36}>
            <h2 className="text-[26px] font-bold tracking-[-0.02em] text-[#111827]">Built to grow with your storefront</h2>
            <p className="mt-1 text-[15px] text-[#6B7280]">Move your pointer across each system diagram to inspect how Linkos infrastructure works.</p>
          </ScrollReveal>
          <div className="mt-4 grid sm:grid-cols-3 gap-4">
            {GUARANTEES.map((g, idx) => (
              <ScrollReveal
                key={g.title}
                direction={idx === 0 ? 'left' : idx === 2 ? 'right' : undefined}
                delay={idx * 0.07}
                distance={42}
                className="h-full"
              >
                <div className="h-full rounded-2xl border border-[#E5E5EA] bg-white p-5 flex flex-col">
                  <HairlineAccent
                    figure={g.figure}
                    surface="muted"
                    caption={g.caption}
                    label={g.title}
                    className="rounded-xl border border-[#E5E5EA] p-3"
                  />
                  <h3 className="mt-4 text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">{g.title}</h3>
                  <p className="mt-1 text-[14px] text-[#6B7280] leading-[1.45]">{g.copy}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </section>

        {/* ── Testimonials ── */}
        <section className="mt-12" aria-label="Testimonials">
          <ScrollReveal distance={36}>
            <h2 className="text-[26px] font-bold tracking-[-0.02em] text-[#111827]">What business owners say</h2>
            <p className="mt-1 text-[15px] text-[#6B7280]">
              Real stories from local shops and teams running on Linkos.
            </p>
          </ScrollReveal>
          <div className="mt-4 grid sm:grid-cols-3 gap-4">
            {TESTIMONIALS.map((t, idx) => (
              <ScrollReveal
                key={t.name}
                direction={idx === 0 ? 'left' : idx === 2 ? 'right' : undefined}
                delay={idx * 0.07}
                distance={42}
                className="h-full"
              >
                <figure className="h-full rounded-2xl border border-[#E5E5EA] bg-white p-5">
                  <blockquote className="text-[14px] text-[#3C3C43] leading-[1.45]">“{t.text}”</blockquote>
                  <figcaption className="mt-4 flex items-center gap-3">
                    <img src={t.photo} alt="" className="w-10 h-10 rounded-full object-cover" loading="lazy" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] font-semibold text-[#1C1C1E] truncate">{t.name}</p>
                      <p className="text-[12px] text-[#6B7280] truncate">{t.business}</p>
                    </div>
                  </figcaption>
                  <div className="mt-2.5 flex gap-0.5" aria-label="5 out of 5 stars">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className="w-3.5 h-3.5 fill-[#FF9500] text-[#FF9500]" />
                    ))}
                  </div>
                </figure>
              </ScrollReveal>
            ))}
          </div>
        </section>

        {/* ── CTA banner ── */}
        <ScrollReveal distance={40} amount={0.14} margin="0px 0px 0px 0px">
          <section className="my-12 rounded-2xl border border-[#E5E5EA] bg-white p-7 sm:p-10">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="flex-1 text-center sm:text-left">
                <h2 className="text-[26px] font-bold tracking-[-0.02em] text-[#111827]">Ready to create your page?</h2>
                <p className="mt-1.5 text-[15px] text-[#3C3C43]">
                  Join thousands of businesses already growing with Linkos.
                </p>
                <p className="mt-2 inline-flex items-center gap-1.5 text-[13px] text-[#D97706] font-medium">
                  <Zap className="w-3.5 h-3.5" /> No credit card required
                </p>
              </div>
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-6 h-11 text-[15px] font-semibold text-white transition-colors shrink-0"
              >
                Create Your Free Page <ArrowRight className="w-4 h-4 text-white" />
              </Link>
            </div>
          </section>
        </ScrollReveal>
      </div>

      {/* ── Footer ── */}
      <footer className="border-t border-[#E5E5EA] bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row md:items-center gap-6">
          <div>
            <LinkOsLogo tone="dark" />
            <p className="mt-1.5 text-[13px] text-[#6B7280]">Local Businesses. Stronger Together.</p>
          </div>
          <div className="md:ml-auto flex flex-col md:flex-row md:items-center gap-4 md:gap-8">
            <div className="flex items-center gap-3 text-[#6B7280]">
              {[Facebook, Twitter, Instagram, Youtube, Linkedin].map((Icon, i) => (
                <a key={i} href="#" aria-label="Social link" className="hover:text-[#1C1C1E] transition-colors"><Icon className="w-5 h-5" /></a>
              ))}
            </div>
            <nav className="flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-[#6B7280]">
              <Link to="/about" className="hover:text-[#1C1C1E] transition-colors">About</Link>
              <Link to="/resources" className="hover:text-[#1C1C1E] transition-colors">Blog</Link>
              <Link to="/help/contact" className="hover:text-[#1C1C1E] transition-colors">Contact</Link>
              <Link to="/help" className="hover:text-[#1C1C1E] transition-colors">Help Center</Link>
              <Link to="/legal/privacy" className="hover:text-[#1C1C1E] transition-colors">Privacy</Link>
              <Link to="/legal/terms" className="hover:text-[#1C1C1E] transition-colors">Terms</Link>
            </nav>
          </div>
        </div>
        <div className="border-t border-[#E5E5EA]">
          <p className="max-w-6xl mx-auto px-4 sm:px-6 py-3 text-[12px] text-[#6B7280] text-center">
            © 2026 Linkos. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
