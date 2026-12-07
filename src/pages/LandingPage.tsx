import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Search,
  Play,
  Star,
  Users,
  Eye,
  Globe,
  UtensilsCrossed,
  Coffee,
  Scissors,
  Car,
  ShoppingBag,
  LayoutGrid,
  UserPlus,
  Paintbrush,
  Share2,
  Heart,
  BadgeCheck,
  MapPin,
  MessageCircle,
  Phone,
  Navigation,
  ChevronRight,
} from 'lucide-react';
import { LinkOsLogo } from '../components/common/LinkOsLogo';
import { PublicNavbar } from '../components/common/PublicNavbar';
import { IosIcon, type IosIconColor } from '../components/common/IosIcon';

const CATEGORIES: { icon: React.ElementType; label: string; color: IosIconColor }[] = [
  { icon: UtensilsCrossed, label: 'Restaurants', color: 'orange' },
  { icon: Coffee, label: 'Cafés', color: 'orange' },
  { icon: Scissors, label: 'Salons', color: 'purple' },
  { icon: Car, label: 'Car Services', color: 'teal' },
  { icon: ShoppingBag, label: 'Retail Shops', color: 'blue' },
  { icon: LayoutGrid, label: 'More', color: 'green' },
];

const TEMPLATE_CARDS = [
  { img: '/images/cafe/cover.webp', title: 'Café & Restaurant', count: '12+ Templates', to: '/templates' },
  { img: '/images/cards/salon.webp', title: 'Salon & Beauty', count: '10+ Templates', to: '/templates' },
  { img: '/images/cards/car.webp', title: 'Car & Bike Service', count: '8+ Templates', to: '/templates' },
];

const STATS: { icon: React.ElementType; color: IosIconColor; top: string; sub: string }[] = [
  { icon: Users, color: 'blue', top: '10K+', sub: 'Active Businesses' },
  { icon: Eye, color: 'orange', top: '1M+', sub: 'Monthly Visitors' },
  { icon: Star, color: 'orange', top: '4.8/5', sub: 'Average Rating' },
  { icon: Globe, color: 'teal', top: '50+', sub: 'Business Categories' },
];

const STEPS: { n: string; icon: React.ElementType; color: IosIconColor; title: string; description: string }[] = [
  {
    n: '1',
    icon: UserPlus,
    color: 'blue',
    title: 'Create Account',
    description: 'Sign up for free and get started in seconds.',
  },
  {
    n: '2',
    icon: Paintbrush,
    color: 'purple',
    title: 'Customize',
    description: 'Add your business details, photos, menu, and links.',
  },
  {
    n: '3',
    icon: Share2,
    color: 'green',
    title: 'Share Your Link',
    description: 'Go live and share your Linkos page with customers.',
  },
];

const POPULAR_ITEMS = [
  { img: '/images/cafe/cappuccino.webp', name: 'Cappuccino', price: '₹120' },
  { img: '/images/cafe/burger.webp', name: 'Classic Burger', price: '₹180' },
  { img: '/images/cafe/fries.webp', name: 'French Fries', price: '₹99' },
];

/* Mini phone mockup showing the Urban Brew Café page */
const HeroPhone: React.FC = () => (
  <div className="relative w-[270px] sm:w-[300px] mx-auto">
    <div className="rounded-[2.4rem] border-[6px] border-[#1C1C1E] bg-[#0B0F14] overflow-hidden ring-1 ring-black/10">
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <div className="flex items-center gap-1.5">
          <LinkOsLogo size="sm" tone="light" />
        </div>
        <div className="flex items-center gap-2 text-zinc-400">
          <Search className="w-3.5 h-3.5" />
          <Share2 className="w-3.5 h-3.5" />
        </div>
      </div>
      <div className="relative h-24">
        <img src="/images/cafe/cover.webp" alt="Urban Brew Café cover" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-black/25" />
      </div>
      <div className="px-3.5 -mt-6 relative pb-4">
        <div className="relative w-14 h-14 rounded-full border-[3px] border-[#0B0F14] overflow-hidden bg-[#141B24]">
          <img src="/images/cafe/logo.webp" alt="Urban Brew Café logo" className="w-full h-full object-cover" />
        </div>
        <p className="mt-1.5 text-[14px] font-bold text-white">Urban Brew Café</p>
        <p className="mt-0.5 text-[9px] text-zinc-300 flex items-center gap-1">
          <UtensilsCrossed className="w-2.5 h-2.5" /> Café &amp; Restaurant
          <span className="text-zinc-600">·</span>
          <span className="text-[#34C759] font-semibold inline-flex items-center gap-0.5"><BadgeCheck className="w-2.5 h-2.5" /> Verified</span>
        </p>
        <p className="mt-0.5 text-[9px] text-zinc-400 flex items-center gap-1"><MapPin className="w-2.5 h-2.5" /> Berhampore, West Bengal</p>
        <p className="mt-1 text-[9px] leading-snug text-zinc-300">Great coffee, delicious food and a cozy ambience. Your everyday escape.</p>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          <span className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#34C759] text-white text-[8px] font-semibold"><MessageCircle className="w-2.5 h-2.5" /> WhatsApp</span>
          <span className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#1A2330] text-white text-[8px] font-semibold"><Phone className="w-2.5 h-2.5" /> Call</span>
          <span className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#1A2330] text-white text-[8px] font-semibold"><Navigation className="w-2.5 h-2.5" /> Directions</span>
        </div>
        <div className="mt-2.5 flex gap-3 border-b border-white/10 text-[9px] font-semibold">
          <span className="pb-1 text-white border-b-2 border-[#007AFF]">Menu</span>
          <span className="pb-1 text-zinc-500">About</span>
          <span className="pb-1 text-zinc-500">Gallery</span>
          <span className="pb-1 text-zinc-500">Reviews</span>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <p className="text-[9px] font-bold text-white">Popular Items</p>
          <p className="text-[8px] font-semibold text-[#5AC8FA]">View All →</p>
        </div>
        <div className="mt-1.5 flex gap-1.5">
          {POPULAR_ITEMS.map((item) => (
            <div key={item.name} className="flex-1 rounded-lg overflow-hidden bg-[#121924] border border-white/10">
              <img src={item.img} alt={item.name} className="w-full h-10 object-cover" />
              <div className="p-1">
                <p className="text-[7px] font-bold text-white truncate">{item.name}</p>
                <p className="text-[7px] font-bold text-[#34C759] tabular-nums">{item.price}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F2F2F7] text-[#1C1C1E] font-sans">
      <PublicNavbar />

      {/* HERO */}
      <section className="bg-white border-b border-[#E5E5EA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-12 grid md:grid-cols-2 gap-12 items-center">
          <div>
            <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
              Your business, one link
            </p>
            <h1 className="mt-3 text-[28px] sm:text-[36px] md:text-[42px] font-bold leading-[1.12] tracking-[-0.02em] text-[#111827] text-balance">
              Turn Your Business Into a Beautiful{' '}
              <span className="text-[#007AFF]">Online Page</span>
            </h1>
            <p className="mt-4 text-[15px] text-[#3C3C43] max-w-md leading-[1.45] text-pretty">
              Linkos helps local businesses create a powerful online presence with a single link. No coding. No hassle. Just results.
            </p>
            <div className="mt-7 flex flex-col sm:flex-row gap-3 max-w-md">
              <Link
                to="/signup"
                className="inline-flex items-center justify-center gap-2 px-6 h-12 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[15px] font-semibold tracking-normal transition-colors"
              >
                Create Your Page
                <ArrowRight className="w-4 h-4 text-white" />
              </Link>
              <a
                href="#how"
                className="inline-flex items-center justify-center gap-2 px-6 h-12 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] hover:bg-[#E5E5EA]/70 text-[15px] font-medium tracking-normal text-[#1C1C1E] transition-colors"
              >
                <span className="w-6 h-6 rounded-full bg-white border border-[#E5E5EA] flex items-center justify-center">
                  <Play className="w-2.5 h-2.5 fill-[#1C1C1E] text-[#1C1C1E]" />
                </span>
                Watch Demo
              </a>
            </div>
            <div className="mt-7 flex items-center gap-3">
              <div className="flex -space-x-2.5">
                {['A', 'R', 'M', 'S'].map((ch, i) => (
                  <span
                    key={ch}
                    className="w-9 h-9 rounded-full border-2 border-white flex items-center justify-center text-[12px] font-semibold text-white"
                    style={{ background: ['#007AFF', '#30B0C7', '#AF52DE', '#34C759'][i] }}
                  >
                    {ch}
                  </span>
                ))}
              </div>
              <p className="text-[13px] text-[#6B7280] leading-[1.45]">
                <span className="font-semibold text-[#111827] tabular-nums">10K+ businesses</span>
                <br />
                already online with Linkos
              </p>
            </div>
          </div>
          <div className="relative flex justify-center md:justify-end">
            <HeroPhone />
          </div>
        </div>

        {/* CATEGORY CHIPS */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-10">
          <div className="rounded-2xl bg-[#F2F2F7] border border-[#E5E5EA] px-3 py-4 grid grid-cols-3 sm:grid-cols-6 gap-2">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.label}
                to="/templates"
                className="flex flex-col items-center gap-2 py-2.5 rounded-xl bg-white border border-[#E5E5EA] hover:border-[#C7C7CC] transition-colors"
              >
                <IosIcon icon={cat.icon} color={cat.color} size="feature" />
                <span className="text-[13px] font-medium text-[#1C1C1E]">{cat.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* TEMPLATES */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">Templates</p>
            <h2 className="mt-1.5 text-[26px] sm:text-[30px] font-bold tracking-[-0.02em] leading-[1.18] text-balance max-w-md text-[#111827]">
              Ready-to-use templates for every business
            </h2>
          </div>
          <Link
            to="/templates"
            className="shrink-0 inline-flex items-center gap-1.5 px-4 h-9 rounded-xl bg-white border border-[#E5E5EA] text-[#007AFF] text-[14px] font-semibold tracking-normal hover:bg-[#F9F9FB] transition-colors"
          >
            View All <ChevronRight className="w-4 h-4 text-[#007AFF]" />
          </Link>
        </div>
        <div className="mt-6 grid sm:grid-cols-3 gap-4">
          {TEMPLATE_CARDS.map((card) => (
            <Link
              key={card.title}
              to={card.to}
              className="group rounded-2xl border border-[#E5E5EA] bg-white overflow-hidden hover:border-[#C7C7CC] transition-colors"
            >
              <div className="h-36 overflow-hidden bg-[#F2F2F7]">
                <img
                  src={card.img}
                  alt={`${card.title} template`}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">{card.title}</p>
                  <p className="text-[13px] text-[#6B7280] mt-0.5">{card.count}</p>
                </div>
                <ChevronRight className="w-5 h-5 text-[#C7C7CC] group-hover:text-[#007AFF] transition-colors" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* STATS */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          {STATS.map((stat) => (
            <div key={stat.sub} className="rounded-2xl bg-white border border-[#E5E5EA] px-4 py-5 flex items-center gap-3.5">
              <IosIcon icon={stat.icon} color={stat.color} size="feature" />
              <div>
                <p className="text-[22px] font-bold tracking-[-0.02em] leading-none text-[#111827] tabular-nums">{stat.top}</p>
                <p className="mt-1 text-[13px] text-[#6B7280] leading-tight">{stat.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3 STEPS */}
      <section id="how" className="max-w-6xl mx-auto px-4 sm:px-6 pb-14">
        <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">How it works</p>
        <h2 className="mt-1.5 text-[26px] sm:text-[30px] font-bold tracking-[-0.02em] text-[#111827]">
          Get online in 3 simple steps
        </h2>
        <p className="mt-1.5 text-[15px] text-[#6B7280] leading-[1.45]">
          No technical skills needed. Just a few clicks and you&apos;re live.
        </p>

        <div className="mt-6 grid md:grid-cols-3 gap-4">
          {STEPS.map((step) => (
            <div key={step.n} className="rounded-2xl border border-[#E5E5EA] bg-white p-5">
              <div className="flex items-center justify-between">
                <IosIcon icon={step.icon} color={step.color} size="feature" />
                <span className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280] tabular-nums">
                  Step {step.n}
                </span>
              </div>
              <h3 className="mt-4 text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">
                {step.title}
              </h3>
              <p className="mt-1.5 text-[14px] text-[#3C3C43] leading-[1.45] text-pretty">
                {step.description}
              </p>
            </div>
          ))}
        </div>

        <Link
          to="/signup"
          className="mt-8 w-full inline-flex items-center justify-center gap-2 h-12 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[15px] font-semibold tracking-normal transition-colors"
        >
          Create Your Free Page
          <ArrowRight className="w-4 h-4 text-white" />
        </Link>

        <p className="mt-6 text-center text-[13px] text-[#6B7280] flex items-center justify-center gap-1.5">
          Local Businesses. Stronger Together.
          <Heart className="w-3.5 h-3.5 text-[#FF3B30] fill-[#FF3B30]" />
        </p>
      </section>
    </div>
  );
};
