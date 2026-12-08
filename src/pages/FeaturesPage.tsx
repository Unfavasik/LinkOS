import { PublicNavbar } from '../components/common/PublicNavbar';
import { MobileTabBar } from '../components/common/MobileTabBar';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Link2, BarChart3, LayoutGrid, Play, Sparkles,
  Smartphone, Globe, Wrench, CreditCard, Star, Share2, Search, ShieldCheck, Headphones,
  ChevronRight, Facebook, Twitter, Instagram, Youtube, Linkedin, Check, Pencil, Settings,
  Image as ImageIcon, Eye,
} from 'lucide-react';
import { LinkOsLogo } from '../components/common/LinkOsLogo';
import { IosIcon, type IosIconColor } from '../components/common/IosIcon';
import { Phone as HairlinePhone, Plot as HairlinePlot, Vault as HairlineVault } from '@lucasmarkes/hairline/react';
import { ScrollProgressBar, ScrollReveal } from '../components/landing/ScrollMotion';

const HERO_STATS = [
  { value: '50+', label: 'Professional Templates', cls: 'text-[#007AFF]' },
  { value: '10K+', label: 'Businesses Online', cls: 'text-[#111827]' },
  { value: '99.9%', label: 'Uptime & Security', cls: 'text-[#34C759]' },
  { value: '24/7', label: 'Customer Support', cls: 'text-[#5856D6]' },
];

const FEATURES: {
  icon: React.ElementType;
  color: IosIconColor;
  name: string;
  text: string;
  link: string;
  to: string;
}[] = [
  { icon: LayoutGrid, color: 'purple', name: 'Stunning Templates', text: 'Choose from 50+ professional designs for every business type.', link: '50+ Templates', to: '/templates' },
  { icon: Sparkles, color: 'indigo', name: 'Easy Customization', text: 'Update text, images, colors and more — no coding needed.', link: 'Visual Editor', to: '/features' },
  { icon: Globe, color: 'teal', name: 'Custom Domain', text: 'Connect your own domain and build your brand.', link: 'Use Your Domain', to: '/features' },
  { icon: Smartphone, color: 'blue', name: 'Mobile Responsive', text: 'Your website looks sharp on every screen size.', link: 'Desktop · Tablet · Mobile', to: '/features' },
  { icon: Wrench, color: 'gray', name: 'Business Tools', text: 'Add contact, WhatsApp, maps, booking, menus, and products.', link: 'All-in-One Solution', to: '/features' },
  { icon: BarChart3, color: 'orange', name: 'Analytics & Insights', text: 'Track visitors, views, and customer engagement.', link: 'Grow Smarter', to: '/features' },
  { icon: CreditCard, color: 'green', name: 'Payment Integration', text: 'Accept payments via UPI, Razorpay, Stripe, and more.', link: 'Get Paid Easily', to: '/features' },
  { icon: Star, color: 'orange', name: 'Reviews & Ratings', text: 'Build trust with customer reviews and testimonials.', link: 'Build Trust', to: '/features' },
  { icon: Share2, color: 'blue', name: 'Social Media Links', text: 'Connect all your social profiles in one place.', link: 'Grow Your Audience', to: '/features' },
  { icon: Search, color: 'green', name: 'SEO Optimized', text: 'Get found on Google and attract more local customers.', link: 'Rank Higher', to: '/features' },
  { icon: ShieldCheck, color: 'teal', name: 'Secure & Reliable', text: 'Fast, secure, and always online with 99.9% uptime.', link: 'Your Data is Safe', to: '/features' },
  { icon: Headphones, color: 'teal', name: '24/7 Support', text: 'We are here whenever you need a hand.', link: 'Get Help Anytime', to: '/help/contact' },
];

const TRUSTED_AVATARS = ['/images/about/team-asik.webp', '/images/about/team-nadia.webp', '/images/about/team-rafid.webp'];

const EditorCollage = () => (
  <div className="relative hidden md:block" aria-hidden="true">
    {/* side toolbar */}
    <div className="absolute -left-14 top-6 z-10 flex flex-col gap-2.5 rounded-2xl border border-[#E5E5EA] bg-white p-2.5">
      {(
        [
          { icon: Pencil, color: 'blue' as IosIconColor },
          { icon: Settings, color: 'gray' as IosIconColor },
          { icon: ImageIcon, color: 'purple' as IosIconColor },
          { icon: Eye, color: 'teal' as IosIconColor },
        ] as const
      ).map((item, i) => (
        <IosIcon key={i} icon={item.icon} color={item.color} size="row" />
      ))}
    </div>

    {/* main editor window */}
    <div className="w-[420px] rounded-2xl border border-[#E5E5EA] bg-white overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#E5E5EA] bg-[#F9F9FB]">
        <span className="text-[12px] font-semibold text-[#1C1C1E]">Your Business</span>
        <span className="text-[11px] text-[#6B7280] font-mono">linkos.app/urbanbrew</span>
      </div>
      <div className="p-4 space-y-3">
        <div className="rounded-xl overflow-hidden border border-[#E5E5EA]">
          <img src="/images/cafe/cover.webp" alt="" className="w-full h-36 object-cover" />
          <div className="bg-white px-3.5 py-3">
            <p className="text-[15px] font-semibold text-[#1C1C1E] leading-tight">Good Coffee, Better Days.</p>
            <div className="mt-2 flex gap-2">
              <span className="rounded-lg bg-[#007AFF] px-2.5 py-1 text-[11px] font-semibold text-white">Order Now</span>
              <span className="rounded-lg border border-[#E5E5EA] bg-[#F2F2F7] px-2.5 py-1 text-[11px] font-medium text-[#1C1C1E]">About Us</span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {['Menu', 'Gallery', 'Contact'].map((s) => (
            <div key={s} className="rounded-lg border border-[#E5E5EA] bg-[#F2F2F7] px-2 py-2 text-center text-[11px] font-semibold text-[#1C1C1E]">{s}</div>
          ))}
        </div>
      </div>
    </div>

    {/* change image popup */}
    <div className="absolute -right-10 top-16 z-10 w-44 rounded-xl border border-[#E5E5EA] bg-white p-3">
      <p className="text-[11px] font-semibold text-[#1C1C1E]">Change Image</p>
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {['/images/cards/office.png', '/images/cards/portfolio.png', '/images/cafe/cover.webp'].map((src, i) => (
          <img key={i} src={src} alt="" className="h-9 w-full rounded-md object-cover" />
        ))}
      </div>
    </div>

    {/* live status */}
    <div className="absolute -right-4 top-6 z-10 flex items-center gap-1.5 rounded-xl border border-[#E5E5EA] bg-white px-3 py-1.5">
      <span className="text-[11px] font-semibold text-[#248A3D]">Published</span>
    </div>

    {/* publish button */}
    <div className="absolute -right-8 bottom-14 z-10 rounded-xl bg-[#34C759] px-4 py-2 text-[12px] font-semibold text-white">Publish</div>

    {/* link chip */}
    <div className="absolute -bottom-5 right-2 z-10 flex items-center gap-2 rounded-xl border border-[#E5E5EA] bg-white px-3.5 py-2">
      <IosIcon icon={Link2} color="blue" size="compact" />
      <span className="text-[12px] font-semibold text-[#1C1C1E]">linkos.app/yourname</span>
    </div>
  </div>
);

export default function FeaturesPage() {
  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] font-sans overflow-x-clip">
      <PublicNavbar />
      <ScrollProgressBar />

      {/* ── Hero ── */}
      <div className="bg-white border-b border-[#E5E5EA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="md:grid md:grid-cols-[1.05fr_1fr] md:gap-8 md:items-center pt-10 md:pt-14 pb-10">
            <ScrollReveal direction="left" distance={48}>
              <h1 className="text-[28px] sm:text-[36px] md:text-[42px] font-bold tracking-[-0.025em] leading-[1.1] text-[#111827] text-balance">
                Everything you need to run your business online.
              </h1>
              <p className="mt-4 text-[15px] text-[#3C3C43] leading-[1.5] max-w-lg">
                Simple page tools, mobile-first templates, WhatsApp checkout, and visitor analytics in one place—no coding required.
              </p>
              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <Link
                  to="/signup"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-7 h-12 text-[15px] font-semibold tracking-normal text-white transition-colors"
                >
                  Get Started Free <ArrowRight className="w-4 h-4 text-white" />
                </Link>
                <button
                  type="button"
                  onClick={() => document.getElementById('all-features')?.scrollIntoView({ behavior: 'smooth' })}
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 px-7 h-12 text-[15px] font-medium tracking-normal text-[#1C1C1E] transition-colors"
                >
                  <span className="flex w-6 h-6 rounded-full bg-white border border-[#E5E5EA] items-center justify-center">
                    <Play className="w-3 h-3 fill-[#1C1C1E] text-[#1C1C1E]" />
                  </span>
                  Explore Features
                </button>
              </div>
            </ScrollReveal>

            <ScrollReveal direction="right" distance={48} delay={0.08}>
              <EditorCollage />
            </ScrollReveal>
          </div>

          {/* stats bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-[#E5E5EA]">
            {HERO_STATS.map((s, i) => (
              <ScrollReveal
                key={s.label}
                delay={i * 0.06}
                distance={30}
                className={`flex flex-col items-center gap-0.5 py-6 px-2 text-center ${i > 0 ? 'sm:border-l border-[#E5E5EA]' : ''}`}
              >
                <span className={`text-[24px] sm:text-[30px] font-bold tracking-[-0.02em] tabular-nums ${s.cls}`}>{s.value}</span>
                <span className="text-[12px] sm:text-[13px] text-[#6B7280]">{s.label}</span>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </div>

      {/* ── All features ── */}
      <section id="all-features" className="scroll-mt-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-16">
          <ScrollReveal distance={40}>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-xl">
                <h2 className="text-[26px] md:text-[30px] font-bold tracking-[-0.02em] leading-[1.18] text-balance text-[#111827]">
                  All the tools you need in one platform
                </h2>
                <p className="mt-2 text-[15px] text-[#3C3C43] leading-[1.45]">
                  From managing your catalog to reaching local customers—Linkos keeps every part of your storefront simple.
                </p>
              </div>
              <Link
                to="/studio"
                className="shrink-0 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#007AFF] hover:text-[#0066D6] transition-colors whitespace-nowrap"
              >
                Open Interactive Studio <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </ScrollReveal>

          {/* Interactive Hairline Architecture Strip */}
          <div className="mt-8 grid sm:grid-cols-3 gap-4">
            {[
              {
                title: 'Layered Mobile Pages',
                desc: 'Glass, menu, booking, and links structured for fast thumb navigation.',
                Figure: HairlinePhone,
              },
              {
                title: 'Real-Time Analytics',
                desc: 'Track page views, WhatsApp taps, and QR scans without extra scripts.',
                Figure: HairlinePlot,
              },
              {
                title: 'Protected Workspace',
                desc: 'Encrypted sessions, verified ownership, and isolated tenant data.',
                Figure: HairlineVault,
              },
            ].map((item, idx) => {
              const Fig = item.Figure;
              return (
                <ScrollReveal
                  key={item.title}
                  direction={idx === 0 ? 'left' : idx === 2 ? 'right' : undefined}
                  delay={idx * 0.07}
                  distance={44}
                  className="h-full"
                >
                  <div className="h-full rounded-2xl border border-[#E5E5EA] bg-white overflow-hidden">
                    <div className="px-4 pt-4 pb-2 hairline-surface-white bg-white">
                      <Fig intensity={0.55} play theme="light" label={item.title} className="w-full" />
                    </div>
                    <div className="px-4 py-3.5 border-t border-[#E5E5EA]">
                      <h3 className="text-[15px] font-semibold text-[#1C1C1E]">{item.title}</h3>
                      <p className="mt-1 text-[13px] text-[#6B7280] leading-[1.45]">{item.desc}</p>
                    </div>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>

          {/* desktop: 4-col cards */}
          <div className="mt-10 hidden md:grid grid-cols-4 gap-4">
            {FEATURES.map((f, idx) => (
              <ScrollReveal
                key={f.name}
                direction={idx % 4 === 0 ? 'left' : idx % 4 === 3 ? 'right' : undefined}
                delay={(idx % 4) * 0.055}
                distance={40}
                className="h-full"
              >
                <div className="h-full group rounded-2xl border border-[#E5E5EA] bg-white p-5 hover:border-[#C7C7CC] transition-colors">
                  <IosIcon icon={f.icon} color={f.color} size="feature" />
                  <h3 className="mt-3.5 font-semibold tracking-[-0.01em] text-[16px] text-[#1C1C1E]">
                    {f.name}
                  </h3>
                  <p className="mt-1.5 text-[14px] leading-[1.45] text-[#6B7280] min-h-[60px]">{f.text}</p>
                  <Link
                    to={f.to}
                    className="mt-2 inline-flex items-center gap-1 text-[14px] font-semibold text-[#007AFF] hover:text-[#0066D6] transition-colors"
                  >
                    {f.link} <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </ScrollReveal>
            ))}
          </div>

          {/* mobile: grouped iOS list */}
          <div className="mt-8 md:hidden rounded-2xl border border-[#E5E5EA] bg-white divide-y divide-[#E5E5EA] overflow-hidden">
            {FEATURES.map((f) => (
              <Link
                key={f.name}
                to={f.to}
                className="flex items-center gap-3.5 p-4 hover:bg-[#F2F2F7]/60 transition-colors"
              >
                <IosIcon icon={f.icon} color={f.color} size="feature" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold tracking-[-0.01em] text-[15px] text-[#1C1C1E]">{f.name}</span>
                  <span className="mt-0.5 block text-[13px] leading-[1.45] text-[#6B7280]">{f.text}</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0" />
              </Link>
            ))}
          </div>

          {/* mobile CTA pair */}
          <div className="mt-8 md:hidden space-y-2.5">
            <Link
              to="/signup"
              className="flex items-center justify-center gap-2 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-6 h-12 text-[15px] font-semibold text-white"
            >
              Get Started Free <ArrowRight className="w-4 h-4 text-white" />
            </Link>
            <Link
              to="/templates"
              className="flex items-center justify-center rounded-xl border border-[#E5E5EA] bg-white px-6 h-12 text-[15px] font-medium text-[#1C1C1E]"
            >
              View All Templates
            </Link>
          </div>
        </div>
      </section>

      {/* ── CTA card ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-12">
        <ScrollReveal distance={44} amount={0.14} margin="0px 0px 0px 0px">
          <div className="rounded-2xl bg-white border border-[#E5E5EA] p-7 md:p-10">
            <div className="md:flex md:items-center md:gap-10">
              <div className="text-center md:text-left md:flex-1">
                <h2 className="text-[26px] md:text-[30px] font-bold tracking-[-0.02em] text-[#111827]">
                  Start Building Your Website Today
                </h2>
                <p className="mt-2 text-[15px] text-[#6B7280] leading-[1.45]">
                  Join thousands of businesses already growing with Linkos.
                </p>
                <div className="mt-5 flex flex-col sm:flex-row justify-center md:justify-start gap-3">
                  <Link
                    to="/signup"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-7 h-11 text-[15px] font-semibold text-white transition-colors"
                  >
                    Get Started Free <ArrowRight className="w-4 h-4 text-white" />
                  </Link>
                  <Link
                    to="/templates"
                    className="inline-flex items-center justify-center rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 px-7 h-11 text-[15px] font-medium text-[#1C1C1E] transition-colors"
                  >
                    View Templates
                  </Link>
                </div>
              </div>
              <div className="hidden md:flex flex-col items-center gap-2 shrink-0">
                <div className="flex -space-x-3" aria-hidden="true">
                  {TRUSTED_AVATARS.map((p) => (
                    <img key={p} src={p} alt="" className="w-10 h-10 rounded-full border-2 border-white object-cover" />
                  ))}
                </div>
                <p className="text-[12px] text-[#6B7280] text-center">Trusted by 10,000+<br />business owners</p>
              </div>
            </div>
            <p className="mt-6 md:hidden flex items-center justify-center gap-1.5 text-[13px] text-[#6B7280]">
              <Check className="w-4 h-4 text-[#34C759]" /> Join 10,000+ businesses already using Linkos.
            </p>
          </div>
        </ScrollReveal>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-[#E5E5EA] bg-white pb-16 md:pb-0">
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

      <MobileTabBar active="Features" />
    </div>
  );
}
