import { PublicNavbar } from '../components/common/PublicNavbar';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight, ArrowRight, Play, Users, Eye, Star, Globe,
  Rocket, Zap, UsersRound, User, TrendingUp, Heart, Coffee, Scissors, Car,
  Quote, BadgeCheck, MapPin, MessageCircle, Phone, Navigation, Link2,
} from 'lucide-react';
import { IosIcon, type IosIconColor } from '../components/common/IosIcon';

const SectionEyebrow = ({ children }: { children: ReactNode }) => (
  <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
    {children}
  </p>
);

export const PhoneMockup = () => (
  <div className="w-[172px] shrink-0 rotate-[6deg] rounded-[22px] border-[5px] border-[#1C1C1E] bg-[#0B0B0D] overflow-hidden text-white">
    <div className="flex items-center justify-between px-2.5 py-1.5">
      <span className="flex items-center gap-1 text-[9px] font-bold">
        <Link2 className="w-2.5 h-2.5 -rotate-45 text-[#007AFF]" /> Link<span className="text-zinc-400 font-medium">OS</span>
      </span>
      <span className="text-[7px] text-zinc-500">9:41</span>
    </div>
    <div className="relative h-20">
      <img src="/images/about/cafe-cover.webp" alt="" className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 bg-black/25" />
      <div className="absolute -bottom-3 left-2.5 w-9 h-9 rounded-full border-2 border-[#0B0B0D] bg-amber-900 flex items-center justify-center">
        <Coffee className="w-4 h-4 text-amber-200" />
      </div>
    </div>
    <div className="px-2.5 pt-4 pb-2">
      <p className="text-[11px] font-bold flex items-center gap-1">
        Urban Brew Café <BadgeCheck className="w-3 h-3 text-[#34C759]" />
      </p>
      <p className="text-[7px] text-zinc-400 flex items-center gap-0.5 mt-0.5">
        <MapPin className="w-2 h-2" /> Berhampore, West Bengal
      </p>
      <p className="text-[7px] text-zinc-400 mt-1 leading-snug">Great coffee, delicious food and a cozy ambiance. Your everyday escape.</p>
      <div className="mt-1.5 grid grid-cols-3 gap-1">
        <span className="rounded-md bg-[#34C759] py-1 text-center text-[7px] font-semibold flex items-center justify-center gap-0.5">
          <MessageCircle className="w-2 h-2" /> WhatsApp
        </span>
        <span className="rounded-md border border-white/15 py-1 text-center text-[7px] font-semibold flex items-center justify-center gap-0.5">
          <Phone className="w-2 h-2" /> Call
        </span>
        <span className="rounded-md border border-white/15 py-1 text-center text-[7px] font-semibold flex items-center justify-center gap-0.5">
          <Navigation className="w-2 h-2" /> Directions
        </span>
      </div>
      <div className="mt-2 flex items-center gap-2 border-b border-white/10 pb-1 text-[7px] text-zinc-400">
        <span className="text-white font-semibold border-b border-white pb-0.5">Menu</span>
        <span>About</span><span>Gallery</span><span>Reviews</span>
      </div>
      <div className="mt-1.5 flex items-center justify-between">
        <p className="text-[8px] font-bold">Popular Items</p>
        <p className="text-[7px] text-[#5AC8FA]">View All →</p>
      </div>
      <div className="mt-1 grid grid-cols-3 gap-1">
        {[
          { src: '/images/about/food-cappuccino.webp', name: 'Cappuccino', price: '₹120' },
          { src: '/images/about/food-burger.webp', name: 'Classic Burger', price: '₹180' },
          { src: '/images/about/food-fries.webp', name: 'French Fries', price: '₹90' },
        ].map((f) => (
          <div key={f.name} className="rounded-md overflow-hidden bg-white/5">
            <img src={f.src} alt={f.name} className="w-full h-9 object-cover" />
            <div className="p-1">
              <p className="text-[6px] font-semibold truncate">{f.name}</p>
              <p className="text-[6px] text-[#FF9500] tabular-nums">{f.price}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const heroStats: { icon: React.ElementType; color: IosIconColor; top: string; sub: string }[] = [
  { icon: Users, color: 'blue', top: '10K+', sub: 'Businesses' },
  { icon: Eye, color: 'orange', top: '1M+', sub: 'Monthly Visitors' },
  { icon: Star, color: 'orange', top: '4.8/5', sub: 'User Rating' },
  { icon: Globe, color: 'teal', top: '50+', sub: 'Business Categories' },
];

const features: { icon: React.ElementType; color: IosIconColor; title: string; text: string }[] = [
  { icon: Rocket, color: 'blue', title: 'Simple', text: 'No coding. No hassle. Just results.' },
  { icon: Globe, color: 'purple', title: 'Beautiful', text: 'Professionally designed templates.' },
  { icon: Zap, color: 'orange', title: 'Powerful', text: 'All your business info in one link.' },
  { icon: UsersRound, color: 'teal', title: 'For Everyone', text: 'Built for local businesses, freelancers and creators.' },
];

const missionItems: { icon: React.ElementType; color: IosIconColor; title: string; text: string }[] = [
  { icon: User, color: 'blue', title: 'Accessibility', text: 'Simple tools for everyone' },
  { icon: TrendingUp, color: 'green', title: 'Growth', text: 'Help businesses grow' },
  { icon: Heart, color: 'red', title: 'Trust', text: 'Transparent & reliable' },
  { icon: Globe, color: 'teal', title: 'Global Impact', text: 'Stronger local communities' },
];

const journey = [
  { year: '2024', title: 'The Beginning', text: 'LinkOS was founded with a vision to simplify online presence for local businesses.', active: true },
  { year: '2025', title: 'Growing Together', text: '10K+ businesses joined. New templates and features launched.', active: false },
  { year: '2026', title: 'Bigger Impact Ahead', text: 'Expanding to more businesses, more tools, and a global community.', active: false },
];

const team = [
  { photo: '/images/about/team-asik.webp', name: 'Asik Iqbal', role: 'Founder & CEO' },
  { photo: '/images/about/team-nadia.webp', name: 'Nadia Rahman', role: 'Product' },
  { photo: '/images/about/team-rafid.webp', name: 'Rafid Hasan', role: 'Design' },
  { photo: '/images/about/team-samira.webp', name: 'Samira Akter', role: 'Community' },
];

const trustedBusinesses: { icon: React.ElementType; color: IosIconColor; name: string; type: string }[] = [
  { icon: Coffee, color: 'orange', name: 'Urban Brew Café', type: 'Café & Restaurant' },
  { icon: Scissors, color: 'purple', name: 'Glow Studio', type: 'Salon & Beauty' },
  { icon: Car, color: 'blue', name: 'DriveHub', type: 'Car Service' },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] font-sans">
      <PublicNavbar />

      {/* ── Light iOS hero ── */}
      <div className="bg-white border-b border-[#E5E5EA]">
        <div className="max-w-lg md:max-w-5xl mx-auto px-4 pt-5">
          {/* breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-[#6B7280]">
            <Link to="/" className="hover:text-[#1C1C1E] transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC]" />
            <span className="text-[#1C1C1E] font-medium">About</span>
          </nav>

          {/* hero content + phone */}
          <div className="relative mt-5 pb-8 md:flex md:items-center md:justify-between md:gap-12 md:pb-10">
            <div className="md:max-w-md">
              <SectionEyebrow>Our Story</SectionEyebrow>
              <h1 className="mt-2 text-[28px] md:text-[36px] leading-[1.15] font-bold tracking-[-0.02em] text-[#111827]">
                Built for<br />
                <span className="text-[#007AFF]">Real Businesses</span>
              </h1>
              <p className="mt-3 text-[15px] leading-[1.45] text-[#3C3C43]">
                LinkOS helps local businesses create a beautiful online presence with a single link. Simple, powerful, and made for everyone.
              </p>
              <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
                <Link
                  to="/signup"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-6 h-11 text-[14px] font-semibold text-white transition-colors w-fit"
                >
                  Create Your Page <ArrowRight className="w-4 h-4 text-white" />
                </Link>
                <Link
                  to="/features"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 px-6 h-11 text-[14px] font-medium text-[#1C1C1E] transition-colors w-fit"
                >
                  <span className="w-5 h-5 rounded-full bg-white border border-[#E5E5EA] flex items-center justify-center">
                    <Play className="w-2.5 h-2.5 fill-[#1C1C1E] text-[#1C1C1E]" />
                  </span>
                  Explore Platform
                </Link>
              </div>
            </div>
            <div className="mt-6 md:mt-0 flex justify-center md:block pointer-events-none">
              <PhoneMockup />
            </div>
          </div>

          {/* stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-8 border-t border-[#E5E5EA] py-6">
            {heroStats.map((s) => (
              <div key={s.sub} className="flex flex-col items-center gap-1.5 text-center">
                <IosIcon icon={s.icon} color={s.color} size="row" />
                <p className="text-[18px] md:text-[22px] font-bold text-[#111827] leading-none tabular-nums">{s.top}</p>
                <p className="text-[12px] md:text-[13px] text-[#6B7280] leading-tight">{s.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Main content ── */}
      <main className="max-w-lg md:max-w-4xl mx-auto px-4">
        {/* About section */}
        <section className="pt-10">
          <SectionEyebrow>About LinkOS</SectionEyebrow>
          <h2 className="mt-2 text-[26px] md:text-[30px] leading-[1.18] font-bold tracking-[-0.02em] text-[#111827]">
            A simple idea for<br />a bigger impact
          </h2>
          <p className="mt-3 text-[15px] leading-[1.45] text-[#3C3C43]">
            We started <strong className="text-[#111827]">LinkOS</strong> with a simple belief — every business, no matter how small, deserves a beautiful online presence. From local cafés to salons, from workshops to retail shops, LinkOS makes it effortless to share your business through a single link.
          </p>

          <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
            {features.map((f) => (
              <div key={f.title} className="rounded-2xl border border-[#E5E5EA] bg-white p-4 md:p-5">
                <IosIcon icon={f.icon} color={f.color} size="feature" />
                <h3 className="mt-3 text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">{f.title}</h3>
                <p className="mt-1 text-[13px] leading-[1.45] text-[#6B7280]">{f.text}</p>
              </div>
            ))}
          </div>

          {/* grow together CTA */}
          <div className="mt-5 rounded-2xl border border-[#E5E5EA] bg-white p-5 flex items-center gap-4">
            <IosIcon icon={Rocket} color="blue" size="feature" />
            <div className="min-w-0 flex-1">
              <h3 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E] leading-tight">Let&apos;s grow together</h3>
              <p className="mt-1 text-[14px] text-[#6B7280]">Join thousands of businesses already using LinkOS.</p>
            </div>
            <Link
              to="/signup"
              aria-label="Create your page"
              className="w-10 h-10 rounded-full bg-[#007AFF] hover:bg-[#0066D6] flex items-center justify-center text-white shrink-0 transition-colors"
            >
              <ArrowRight className="w-5 h-5 text-white" />
            </Link>
          </div>
        </section>

        {/* Trusted by */}
        <section className="pt-10">
          <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#111827]">Trusted by businesses like yours</h2>
          <p className="mt-1 text-[14px] text-[#6B7280]">From local shops to growing brands — LinkOS is making a difference.</p>
          <div className="mt-4 grid grid-cols-3 gap-3 md:gap-4">
            {trustedBusinesses.map((b) => (
              <div key={b.name} className="rounded-2xl border border-[#E5E5EA] bg-white p-4 md:p-5 flex flex-col items-center text-center gap-2.5">
                <IosIcon icon={b.icon} color={b.color} size="feature" />
                <div>
                  <p className="text-[14px] md:text-[15px] font-semibold text-[#1C1C1E] leading-tight">{b.name}</p>
                  <p className="text-[12px] md:text-[13px] text-[#6B7280] mt-0.5">{b.type}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Mission */}
        <section className="pt-10">
          <SectionEyebrow>Our Mission</SectionEyebrow>
          <h2 className="mt-2 text-[26px] md:text-[30px] leading-[1.18] font-bold tracking-[-0.02em] text-[#111827]">
            Empowering local businesses worldwide
          </h2>
          <p className="mt-3 text-[15px] leading-[1.45] text-[#3C3C43]">
            Our mission is to make digital presence easy, affordable, and accessible for every business. We believe technology should work for you — not the other way around.
          </p>

          <div className="mt-5 rounded-2xl border border-[#E5E5EA] bg-white p-5 grid grid-cols-2 gap-4">
            {missionItems.map((m) => (
              <div key={m.title} className="flex items-start gap-3">
                <IosIcon icon={m.icon} color={m.color} size="row" />
                <div className="min-w-0">
                  <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E] leading-tight">{m.title}</h3>
                  <p className="text-[13px] text-[#6B7280] mt-0.5 leading-[1.45]">{m.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Journey timeline */}
        <section className="pt-10">
          <SectionEyebrow>Our Journey</SectionEyebrow>
          <div className="mt-4 rounded-2xl border border-[#E5E5EA] bg-white p-5 relative">
            <div className="space-y-6">
              {journey.map((j) => (
                <div key={j.year} className="flex gap-4">
                  <div className="w-12 pt-0.5 text-right text-[14px] font-bold text-[#111827] shrink-0 tabular-nums">{j.year}</div>
                  <div className="relative shrink-0 pt-1">
                    <span className={`block w-3.5 h-3.5 rounded-full ring-4 ring-white ${j.active ? 'bg-[#007AFF]' : 'bg-white border-2 border-[#C7C7CC]'}`} />
                  </div>
                  <div className="min-w-0 pb-1">
                    <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">{j.title}</h3>
                    <p className="mt-1 text-[14px] leading-[1.45] text-[#6B7280]">{j.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Team */}
        <section className="pt-10">
          <div className="flex items-center gap-3">
            <IosIcon icon={UsersRound} color="blue" size="row" />
            <div>
              <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">Meet the team</p>
              <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#111827]">The people behind LinkOS</h2>
            </div>
          </div>
          <p className="mt-2.5 text-[14px] text-[#6B7280]">A small team with a big vision — making the internet more open for local businesses.</p>

          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {team.map((t) => (
              <div key={t.name} className="rounded-2xl border border-[#E5E5EA] bg-white p-4 text-center">
                <div className="w-16 h-16 mx-auto rounded-full overflow-hidden border border-[#E5E5EA]">
                  <img src={t.photo} alt={t.name} loading="lazy" className="w-full h-full object-cover" />
                </div>
                <p className="mt-2.5 text-[14px] font-semibold text-[#1C1C1E] leading-tight">{t.name}</p>
                <p className="text-[12px] text-[#6B7280] mt-0.5">{t.role}</p>
              </div>
            ))}
          </div>

          {/* quote */}
          <div className="mt-6 rounded-2xl bg-white border border-[#E5E5EA] p-5 flex gap-3.5 items-start">
            <IosIcon icon={Quote} color="blue" size="row" />
            <div>
              <p className="text-[15px] font-medium leading-[1.45] text-[#1C1C1E]">
                &ldquo;LinkOS is not just a tool, it&apos;s a movement to empower local businesses.&rdquo;
              </p>
              <p className="mt-2 text-[13px] text-[#6B7280]">— Asik Iqbal, Founder &amp; CEO</p>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-10">
          <div className="rounded-2xl border border-[#E5E5EA] bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#111827]">Ready to create your page?</h2>
              <p className="mt-1 text-[14px] text-[#3C3C43]">Join thousands of businesses already growing with LinkOS.</p>
            </div>
            <Link
              to="/signup"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] px-5 h-11 text-[14px] font-semibold text-white transition-colors shrink-0"
            >
              Create Your Free Page <ArrowRight className="w-4 h-4 text-white" />
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
