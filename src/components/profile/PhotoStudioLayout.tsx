import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Share2,
  Star,
  X,
} from 'lucide-react';
import type { LinkItem, Product, Profile, Review } from '../../types';
import { StorageService } from '../../lib/storage';
import { toSafeHref, toSafeMapsUrl } from '../../lib/safeUrl';
import { usePlanEntitlements } from '../../lib/planLimits';
import { SiteFooter } from './TemplatePrimitives';
import { WebsiteInquiryForm } from './WebsiteInquiryForm';
import { ProgressiveBlur } from '../common/ProgressiveBlur';

interface PhotoStudioLayoutProps {
  profile: Profile;
  products: Product[];
  links: LinkItem[];
  reviews: Review[];
  onSelectProduct: (p: Product) => void;
  onShare: () => void;
}

type PortfolioCategory = 'All' | 'Weddings' | 'Portraits' | 'Editorial' | 'Brand';

interface PortfolioFrame {
  id: string;
  src: string;
  title: string;
  category: Exclude<PortfolioCategory, 'All'>;
  caption: string;
  year: string;
}

const DEFAULT_PORTFOLIO: PortfolioFrame[] = [
  {
    id: 'frame-wedding',
    src: '/images/lumina/wedding.webp',
    title: 'Courtyard Vows',
    category: 'Weddings',
    caption: 'Golden-hour destination ceremony shot on medium format film.',
    year: '2026',
  },
  {
    id: 'frame-portrait',
    src: '/images/lumina/portrait.webp',
    title: 'Quiet Stillness',
    category: 'Portraits',
    caption: 'Chiaroscuro natural window light over raw Belgian linen.',
    year: '2026',
  },
  {
    id: 'frame-editorial',
    src: '/images/lumina/editorial.webp',
    title: 'Limewash & Shadow',
    category: 'Editorial',
    caption: 'Architectural interior story for a boutique hospitality retreat.',
    year: '2025',
  },
  {
    id: 'frame-brand',
    src: '/images/lumina/brand.webp',
    title: 'Botanical Amber',
    category: 'Brand',
    caption: 'Sculptural product campaign staged on honed travertine stone.',
    year: '2026',
  },
];

interface StarterPackage {
  id: string;
  name: string;
  price: number;
  duration: string;
  description: string;
  deliverables: string[];
  featured?: boolean;
}

const STARTER_PACKAGES: StarterPackage[] = [
  {
    id: 'pkg-portrait',
    name: 'Editorial Portrait Session',
    price: 8500,
    duration: '2 hours',
    description: 'Relaxed natural-light portrait or personal brand shoot in our sunlit studio.',
    deliverables: [
      '2-hour private studio session',
      '25 hand-retouched high-res frames',
      'Private online proofing gallery',
      '48-hour sneak peek delivery',
    ],
  },
  {
    id: 'pkg-wedding',
    name: 'Signature Wedding Story',
    price: 42000,
    duration: 'Full day',
    description: 'Unobtrusive editorial coverage capturing candid emotion, details, and golden hour.',
    deliverables: [
      'Up to 10 hours · Lead + 2nd shooter',
      '350+ curated color-graded photographs',
      'Fine-art linen-bound print album',
      'Dedicated timeline & light planning',
    ],
    featured: true,
  },
  {
    id: 'pkg-brand',
    name: 'Brand & Campaign Lookbook',
    price: 18000,
    duration: 'Half day',
    description: 'Tactile product, interior, or hospitality visuals built for print and web.',
    deliverables: [
      'Creative direction & prop styling',
      '40 commercial-licensed final images',
      'Vertical & landscape social crops',
      'Full print & digital usage rights',
    ],
  },
];

const PROCESS_STEPS = [
  {
    num: '01',
    title: 'Consultation & Moodboard',
    body: 'We align on your story, lighting mood, wardrobe palette, and ideal shooting window.',
  },
  {
    num: '02',
    title: 'Unrushed Shoot Day',
    body: 'Guided direction in warm natural light so every frame feels effortless and genuine.',
  },
  {
    num: '03',
    title: 'Curated Final Delivery',
    body: 'Hand-edited high-resolution galleries delivered promptly with heirloom print options.',
  },
];

const STARTER_REVIEWS: Review[] = [
  {
    id: 'rev-1',
    author_name: 'Meera & Rohan K.',
    rating: 5,
    text: 'Every single photograph feels like a frame from an art book. They captured quiet moments we never even noticed happening.',
    date: 'Nov 2026',
  },
  {
    id: 'rev-2',
    author_name: 'Ananya Sen',
    rating: 5,
    text: 'The studio light is extraordinary. Our skincare campaign looked immediately elevated without feeling over-produced.',
    date: 'Oct 2026',
  },
];

const PORTFOLIO_FILTERS: PortfolioCategory[] = ['All', 'Weddings', 'Portraits', 'Editorial', 'Brand'];

function formatInr(amount: number, currency?: string): string {
  const sym = !currency || currency === 'INR' ? '₹' : currency === 'USD' ? '$' : currency;
  return `${sym}${Number(amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

function trackEvent(
  profile: Profile,
  event: Parameters<typeof StorageService.recordAnalyticsEvent>[1],
  source: string,
) {
  StorageService.recordAnalyticsEvent(profile.id, event, { source }).catch(() => {});
}

/**
 * Editorial luxury photography & visual storytelling template (`photo-studio`).
 * Warm alabaster paper ground, deep espresso typography, hairline dividers,
 * filterable portfolio with lightbox, interactive package selector, and CRM inquiry form.
 */
export const PhotoStudioLayout: React.FC<PhotoStudioLayoutProps> = ({
  profile,
  products,
  links,
  reviews,
  onSelectProduct,
  onShare,
}) => {
  const { entitlements } = usePlanEntitlements(profile.plan);
  const [activeFilter, setActiveFilter] = useState<PortfolioCategory>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [selectedPackageName, setSelectedPackageName] = useState<string>('');

  const businessName = profile.business_name?.trim() || 'Lumina Frame Studio';
  const coverImage = profile.cover_url?.trim() || '/images/lumina/hero.webp';
  const locationText = [profile.city, profile.state].filter(Boolean).join(', ') || 'Jaipur & Worldwide';
  const accentColor = profile.accent_color?.trim() || '#8F7248';
  const displayReviews = reviews.length > 0 ? reviews : STARTER_REVIEWS;

  const filteredPortfolio = useMemo(
    () =>
      activeFilter === 'All'
        ? DEFAULT_PORTFOLIO
        : DEFAULT_PORTFOLIO.filter((f) => f.category === activeFilter),
    [activeFilter],
  );

  const hasMerchantProducts = products.length > 0;

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((i) => (i === null ? null : (i + 1) % filteredPortfolio.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((i) =>
          i === null ? null : (i - 1 + filteredPortfolio.length) % filteredPortfolio.length,
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIndex, filteredPortfolio.length]);

  const handleChoosePackage = (name: string) => {
    setSelectedPackageName(name);
    const el = document.getElementById('studio-book');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const whatsappUrl = profile.whatsapp
    ? `https://wa.me/${profile.whatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
        profile.whatsapp_message ||
          `Hi ${businessName}, I'd love to check availability${selectedPackageName ? ` for ${selectedPackageName}` : ''}.`,
      )}`
    : null;

  const telUrl = profile.phone ? `tel:${profile.phone.replace(/[^0-9+]/g, '')}` : null;
  const mapsUrl = toSafeMapsUrl(
    profile.google_maps_url,
    [profile.address, profile.city, profile.state].filter(Boolean).join(', ') || businessName,
  );
  const showWhatsApp = Boolean(whatsappUrl && entitlements.canUseBookingAndWhatsappCta);

  const activeLightboxFrame = lightboxIndex !== null ? filteredPortfolio[lightboxIndex] : null;

  return (
    <div
      className="min-h-screen bg-[#FAF8F4] text-[#1B1814] antialiased selection:bg-[#1B1814] selection:text-[#FAF8F4]"
      style={{ fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif" }}
    >
      {/* Minimal Editorial Sticky Header */}
      <ProgressiveBlur edge="viewport-top" tone="neutral" className="z-30" />
      <header className="sticky top-0 z-40 bg-[#FAF8F4]/68 backdrop-blur-xl border-b border-[#1B1814]/10">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <a
            href="#studio-top"
            className="text-[19px] tracking-[-0.02em] text-[#1B1814] font-semibold truncate"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            {businessName}
          </a>

          <nav className="hidden md:flex items-center gap-7 text-[13px] font-medium text-[#6B6257]" aria-label="Studio navigation">
            <a href="#studio-work" className="hover:text-[#1B1814] transition-colors">
              Portfolio
            </a>
            <a href="#studio-packages" className="hover:text-[#1B1814] transition-colors">
              Packages
            </a>
            <a href="#studio-process" className="hover:text-[#1B1814] transition-colors">
              Process
            </a>
            <a href="#studio-book" className="hover:text-[#1B1814] transition-colors">
              Book
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onShare}
              aria-label="Share studio page"
              className="w-9 h-9 rounded-full border border-[#1B1814]/12 hover:bg-[#1B1814]/5 flex items-center justify-center text-[#1B1814] transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <a
              href="#studio-book"
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#1B1814] hover:bg-[#2E2923] text-[#FAF8F4] text-[13px] font-medium transition-colors"
            >
              <span>Inquire</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </header>

      {/* Full-Bleed Sunlit Hero */}
      <section id="studio-top" className="relative overflow-hidden">
        <div className="relative h-[520px] sm:h-[580px] w-full">
          <img
            src={coverImage}
            alt={`${businessName} sunlit photography studio`}
            className="w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#16130F]/82 via-[#16130F]/30 to-[#16130F]/15"
          />

          <div className="absolute inset-x-0 bottom-0 max-w-5xl mx-auto px-5 sm:px-8 pb-10 sm:pb-14">
            <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-[#E8DFD1] mb-3 flex items-center gap-2">
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{profile.category || 'Photography & Film'} · {locationText}</span>
            </p>
            <h1
              className="text-[38px] sm:text-[54px] font-medium tracking-[-0.025em] leading-[1.05] text-[#FAF8F4] max-w-2xl"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              {businessName}
            </h1>
            <p className="mt-4 text-[15.5px] sm:text-[17px] leading-[1.6] text-[#EDE7DC] max-w-xl">
              {profile.description?.trim() ||
                'Timeless editorial photography for weddings, portraits, interiors, and craft-led brands — shaped in natural light.'}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <a
                href="#studio-book"
                className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-[#FAF8F4] hover:bg-white text-[#1B1814] text-[14px] font-semibold transition-colors"
              >
                <span>Reserve a Date</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              {showWhatsApp && whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent(profile, 'whatsapp_click', 'photo_studio_hero')}
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white text-[14px] font-medium transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp</span>
                </a>
              )}
              {telUrl && (
                <a
                  href={telUrl}
                  onClick={() => trackEvent(profile, 'call_click', 'photo_studio_hero')}
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white text-[14px] font-medium transition-colors"
                >
                  <Phone className="w-4 h-4" />
                  <span>Call</span>
                </a>
              )}
              {entitlements.canUseContactLocation && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent(profile, 'directions_click', 'photo_studio_hero')}
                  className="inline-flex items-center gap-2 h-11 px-4 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white text-[14px] font-medium transition-colors"
                >
                  <Navigation className="w-4 h-4" />
                  <span className="hidden sm:inline">Directions</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Editorial Metrics Strip */}
      <section className="border-b border-[#1B1814]/10 bg-[#F2EDE4]/65">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 py-6 grid grid-cols-3 gap-4 text-center sm:text-left">
          <div>
            <p
              className="text-[24px] sm:text-[28px] font-medium text-[#1B1814] tabular-nums leading-none"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              140+
            </p>
            <p className="mt-1.5 text-[12px] uppercase tracking-[0.08em] text-[#6B6257]">
              Stories Photographed
            </p>
          </div>
          <div>
            <p
              className="text-[24px] sm:text-[28px] font-medium text-[#1B1814] tabular-nums leading-none"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              48h
            </p>
            <p className="mt-1.5 text-[12px] uppercase tracking-[0.08em] text-[#6B6257]">
              First Preview Gallery
            </p>
          </div>
          <div>
            <p
              className="text-[24px] sm:text-[28px] font-medium text-[#1B1814] tabular-nums leading-none inline-flex items-center gap-1"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              5.0 <Star className="w-4 h-4 fill-[#8F7248] text-[#8F7248]" aria-hidden="true" />
            </p>
            <p className="mt-1.5 text-[12px] uppercase tracking-[0.08em] text-[#6B6257]">
              Client Rating
            </p>
          </div>
        </div>
      </section>

      <main className="max-w-5xl mx-auto px-5 sm:px-8">
        {/* Portfolio Gallery with Category Filter + Lightbox */}
        <section id="studio-work" className="py-16 sm:py-20 border-b border-[#1B1814]/10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-10">
            <div>
              <p
                className="text-[12px] font-semibold uppercase tracking-[0.14em] mb-2"
                style={{ color: accentColor }}
              >
                Selected Works
              </p>
              <h2
                className="text-[30px] sm:text-[38px] font-medium tracking-[-0.02em] leading-[1.1] text-[#1B1814]"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                Stories told in quiet light
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter portfolio">
              {PORTFOLIO_FILTERS.map((cat) => {
                const isActive = activeFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveFilter(cat)}
                    className={`h-9 px-3.5 rounded-full text-[13px] font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#1B1814] text-[#FAF8F4]'
                        : 'bg-transparent text-[#6B6257] border border-[#1B1814]/12 hover:border-[#1B1814]/30 hover:text-[#1B1814]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredPortfolio.map((frame, index) => (
              <button
                key={frame.id}
                type="button"
                onClick={() => setLightboxIndex(index)}
                className="group text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F7248] rounded-xl cursor-pointer"
              >
                <div className="aspect-[3/4] w-full overflow-hidden rounded-xl bg-[#EAE3D6]">
                  <img
                    src={frame.src}
                    alt={frame.title}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                </div>
                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <h3
                    className="text-[17px] font-medium text-[#1B1814] group-hover:text-[#8F7248] transition-colors truncate"
                    style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                  >
                    {frame.title}
                  </h3>
                  <span className="text-[11.5px] text-[#6B6257] tabular-nums shrink-0">
                    {frame.year}
                  </span>
                </div>
                <p className="text-[12.5px] text-[#6B6257] mt-0.5">{frame.category}</p>
              </button>
            ))}
          </div>
        </section>

        {/* Packages / Offerings */}
        <section id="studio-packages" className="py-16 sm:py-20 border-b border-[#1B1814]/10">
          <div className="max-w-xl mb-10">
            <p
              className="text-[12px] font-semibold uppercase tracking-[0.14em] mb-2"
              style={{ color: accentColor }}
            >
              Commissions & Packages
            </p>
            <h2
              className="text-[30px] sm:text-[38px] font-medium tracking-[-0.02em] leading-[1.1] text-[#1B1814]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Simple, transparent collections
            </h2>
          </div>

          {hasMerchantProducts ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {products.map((product) => (
                <article
                  key={product.id}
                  className="flex flex-col rounded-2xl bg-[#FFFDF9] border border-[#1B1814]/10 p-6 hover:border-[#1B1814]/25 transition-colors"
                >
                  {product.image_url && (
                    <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#EAE3D6] mb-5">
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <h3
                    className="text-[21px] font-medium text-[#1B1814] leading-snug"
                    style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                  >
                    {product.name}
                  </h3>
                  <p className="mt-2 text-[22px] font-semibold text-[#1B1814] tabular-nums">
                    {formatInr(product.price, product.currency)}
                  </p>
                  {product.description && (
                    <p className="mt-3 text-[14px] leading-[1.55] text-[#6B6257] flex-1">
                      {product.description}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="mt-6 h-11 w-full rounded-full bg-[#1B1814] hover:bg-[#2E2923] text-[#FAF8F4] text-[13.5px] font-medium transition-colors cursor-pointer"
                  >
                    View & Inquire
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {STARTER_PACKAGES.map((pkg) => {
                const isSelected = selectedPackageName === pkg.name;
                return (
                  <article
                    key={pkg.id}
                    className={`flex flex-col rounded-2xl p-6 sm:p-7 border transition-colors ${
                      pkg.featured
                        ? 'bg-[#1B1814] text-[#FAF8F4] border-[#1B1814]'
                        : 'bg-[#FFFDF9] text-[#1B1814] border-[#1B1814]/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`text-[11.5px] font-medium uppercase tracking-[0.12em] ${
                          pkg.featured ? 'text-[#D6C6AE]' : 'text-[#8F7248]'
                        }`}
                      >
                        {pkg.duration}
                      </span>
                      {pkg.featured && (
                        <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-[#D6C6AE]">
                          Most Requested
                        </span>
                      )}
                    </div>
                    <h3
                      className="text-[22px] font-medium leading-snug"
                      style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                    >
                      {pkg.name}
                    </h3>
                    <p className="mt-3 text-[26px] font-semibold tabular-nums">
                      {formatInr(pkg.price)}
                    </p>
                    <p
                      className={`mt-2.5 text-[14px] leading-[1.55] ${
                        pkg.featured ? 'text-[#D8D0C4]' : 'text-[#6B6257]'
                      }`}
                    >
                      {pkg.description}
                    </p>

                    <ul className="mt-6 space-y-2.5 flex-1">
                      {pkg.deliverables.map((item) => (
                        <li
                          key={item}
                          className={`flex items-start gap-2.5 text-[13.5px] ${
                            pkg.featured ? 'text-[#EDE7DC]' : 'text-[#3B352E]'
                          }`}
                        >
                          <Check
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              pkg.featured ? 'text-[#D6C6AE]' : 'text-[#8F7248]'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      onClick={() => handleChoosePackage(pkg.name)}
                      className={`mt-7 h-11 w-full rounded-full text-[13.5px] font-semibold transition-colors cursor-pointer ${
                        pkg.featured
                          ? 'bg-[#FAF8F4] hover:bg-white text-[#1B1814]'
                          : isSelected
                          ? 'bg-[#8F7248] text-white'
                          : 'bg-[#1B1814] hover:bg-[#2E2923] text-[#FAF8F4]'
                      }`}
                    >
                      {isSelected ? 'Selected — Complete Inquiry ↓' : 'Select Collection'}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Quiet 3-Step Process */}
        <section id="studio-process" className="py-16 sm:py-20 border-b border-[#1B1814]/10">
          <p
            className="text-[12px] font-semibold uppercase tracking-[0.14em] mb-2"
            style={{ color: accentColor }}
          >
            The Experience
          </p>
          <h2
            className="text-[30px] sm:text-[38px] font-medium tracking-[-0.02em] leading-[1.1] text-[#1B1814] mb-10"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            Thoughtful from first note to final print
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10">
            {PROCESS_STEPS.map((step) => (
              <div key={step.num} className="pt-5 border-t border-[#1B1814]/15">
                <span
                  className="text-[13px] font-medium tracking-[0.12em] tabular-nums"
                  style={{ color: accentColor }}
                >
                  {step.num}
                </span>
                <h3
                  className="mt-2.5 text-[21px] font-medium text-[#1B1814]"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                >
                  {step.title}
                </h3>
                <p className="mt-2 text-[14.5px] leading-[1.6] text-[#6B6257]">{step.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Client Words */}
        <section className="py-16 sm:py-20 border-b border-[#1B1814]/10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
            {displayReviews.slice(0, 2).map((rev) => (
              <blockquote key={rev.id} className="space-y-4">
                <div className="flex items-center gap-0.5 text-[#8F7248]" aria-label={`${rev.rating} out of 5 stars`}>
                  {Array.from({ length: Math.max(1, Math.min(5, rev.rating || 5)) }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-current" aria-hidden="true" />
                  ))}
                </div>
                <p
                  className="text-[21px] sm:text-[23px] font-normal leading-[1.42] text-[#1B1814]"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                >
                  “{rev.text}”
                </p>
                <footer className="text-[13px] font-medium uppercase tracking-[0.1em] text-[#6B6257]">
                  — {rev.author_name}
                </footer>
              </blockquote>
            ))}
          </div>
        </section>

        {/* Booking Inquiry + Studio Details */}
        <section id="studio-book" className="py-16 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-10 items-start">
            <div className="space-y-6">
              <div>
                <p
                  className="text-[12px] font-semibold uppercase tracking-[0.14em] mb-2"
                  style={{ color: accentColor }}
                >
                  Bookings & Inquiries
                </p>
                <h2
                  className="text-[30px] sm:text-[38px] font-medium tracking-[-0.02em] leading-[1.1] text-[#1B1814]"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                >
                  Let&apos;s plan your session
                </h2>
                <p className="mt-3 text-[15px] leading-[1.6] text-[#6B6257]">
                  Share your preferred dates and vision. We respond to every inquiry within 24 hours.
                </p>
              </div>

              <div className="space-y-3.5 pt-2 border-t border-[#1B1814]/10 text-[14px] text-[#3B352E]">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#8F7248] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{profile.address || locationText}</span>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-[#8F7248] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    {Array.isArray(profile.business_hours) && profile.business_hours.length > 0
                      ? profile.business_hours.map((h) => `${h.days}: ${h.hours}`).join(' · ')
                      : 'Tue – Sun · 10:00 AM – 7:00 PM'}
                  </span>
                </div>
                {profile.phone && (
                  <div className="flex items-start gap-3">
                    <Phone className="w-4 h-4 text-[#8F7248] shrink-0 mt-0.5" aria-hidden="true" />
                    <a href={telUrl || undefined} className="hover:underline">
                      {profile.phone}
                    </a>
                  </div>
                )}
              </div>

              {links.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {links.slice(0, 4).map((l) => {
                    const safeHref = toSafeHref(l.url);
                    if (!safeHref) return null;
                    return (
                      <a
                        key={l.id}
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[#1B1814]/14 text-[13px] font-medium text-[#1B1814] hover:bg-[#1B1814]/5 transition-colors"
                      >
                        {l.title}
                      </a>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-[#FFFDF9] border border-[#1B1814]/10 p-6 sm:p-7">
              {selectedPackageName && (
                <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-[#F2EDE4] text-[13px] text-[#3B352E] flex items-center justify-between gap-2">
                  <span>
                    Selected: <strong className="font-semibold text-[#1B1814]">{selectedPackageName}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedPackageName('')}
                    className="text-[#6B6257] hover:text-[#1B1814] cursor-pointer"
                    aria-label="Clear selected package"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
              {profile.id && !profile.id.startsWith('preview_') ? (
                <WebsiteInquiryForm profile={profile} />
              ) : (
                <div className="space-y-3 text-center py-6">
                  <p
                    className="text-[20px] font-medium text-[#1B1814]"
                    style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                  >
                    Client Booking Inquiry Form
                  </p>
                  <p className="text-[13.5px] leading-[1.55] text-[#6B6257] max-w-sm mx-auto">
                    When you publish this template, visitors can send date requests directly into your Linkos Customers inbox.
                  </p>
                  {showWhatsApp && whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[#1B1814] text-[#FAF8F4] text-[13.5px] font-medium mt-2"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Chat on WhatsApp
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <div className="border-t border-[#1B1814]/10">
        <SiteFooter profile={profile} />
      </div>

      {/* Interactive Portfolio Lightbox */}
      {activeLightboxFrame && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeLightboxFrame.title}
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-50 bg-[#14110D]/90 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close preview"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {filteredPortfolio.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((i) =>
                    i === null ? null : (i - 1 + filteredPortfolio.length) % filteredPortfolio.length,
                  );
                }}
                className="absolute left-3 sm:left-6 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((i) => (i === null ? null : (i + 1) % filteredPortfolio.length));
                }}
                className="absolute right-3 sm:right-6 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg w-full text-center space-y-3"
          >
            <img
              src={activeLightboxFrame.src}
              alt={activeLightboxFrame.title}
              className="max-h-[75vh] w-auto mx-auto rounded-xl object-contain"
            />
            <div className="text-[#FAF8F4]">
              <h3
                className="text-[22px] font-medium"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                {activeLightboxFrame.title}
              </h3>
              <p className="text-[13.5px] text-[#D8D0C4] mt-1">{activeLightboxFrame.caption}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
