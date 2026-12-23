import React from 'react';
import {
  MessageCircle,
  Phone,
  Navigation,
  MapPin,
  Clock,
  Star,
  ChevronRight,
  Share2,
  Sparkles,
  Check,
  Link2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Profile, Product, LinkItem, Review } from '../../types';
import { StorageService } from '../../lib/storage';
import { toSafeMapsUrl } from '../../lib/safeUrl';
import { getTemplateById } from '../../data/templates';
import { ProductCard } from './ProductCard';
import { LinksList } from './LinksList';
import { ReviewsSection } from './ReviewsSection';
import { BusinessInfoCard } from './BusinessInfoCard';
import { QueueWidget } from './QueueWidget';
import { LinkosBrand } from '../common/LinkOsLogo';
import { ScrollReveal } from '../landing/ScrollMotion';
import { usePlanEntitlements, shouldShowLinkosBranding } from '../../lib/planLimits';
import {
  TerminalLayout, EditorialLayout, StorybookLayout, AuroraLayout, SwissLayout,
  VelvetLayout, BonfireLayout, DarkroomLayout, GraphiteLayout, BentoLayout,
  BlueprintLayout, BrutalLayout, NotebookLayout, StickerLayout, LinenLayout,
  CandyLayout, MonoLayout, DuskLayout, ForestLayout, MarketLayout,
  CafeProLayout, GarageProLayout, GodiProLayout,
} from './DesignLanguageLayouts';
import { SalonProLayout } from './SalonProLayout';
import { ClothingRailLayout } from './ClothingRailLayout';
import { PhotoStudioLayout } from './PhotoStudioLayout';
import { TableCafeLayout } from './TableCafeLayout';
import {
  IosClinicGlassLayout,
  IosBoutiqueGlassLayout,
  IosEstateGlassLayout,
  IosStudioGlassLayout,
  IosFitnessGlassLayout,
} from './IosGlassTemplates';
import { WebsiteInquiryForm } from './WebsiteInquiryForm';

interface TemplateSiteProps {
  profile: Profile;
  products: Product[];
  links: LinkItem[];
  reviews: Review[];
  onSelectProduct: (p: Product) => void;
  onShare: () => void;
}

const whatsappHref = (profile: Profile) =>
  `https://wa.me/${profile.whatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
    profile.whatsapp_message || `Hi ${profile.business_name}, I am reaching out from your LinkOS page!`
  )}`;

const telHref = (profile: Profile) => `tel:${profile.phone.replace(/[^0-9+]/g, '')}`;

const mapsHref = (profile: Profile) =>
  toSafeMapsUrl(
    profile.google_maps_url,
    [profile.address, profile.city, profile.state].filter(Boolean).join(', ') || profile.business_name
  );

function track(profile: Profile, event: Parameters<typeof StorageService.recordAnalyticsEvent>[1], source: string) {
  StorageService.recordAnalyticsEvent(profile.id, event, { source }).catch(() => {});
}

export function ActionRow({ profile, shape }: { profile: Profile; shape: Profile['button_style'] }) {
  const { entitlements } = usePlanEntitlements(profile.plan);
  const radius = shape === 'pill' ? '9999px' : shape === 'sharp' ? '6px' : '14px';
  const showWhatsApp = Boolean(profile.whatsapp && entitlements.canUseBookingAndWhatsappCta);
  const showCall = Boolean(profile.phone);
  const showDirections = entitlements.canUseContactLocation;
  const visibleCount = [showWhatsApp, showCall, showDirections].filter(Boolean).length;
  if (visibleCount === 0) return null;
  const gridClass = visibleCount === 1 ? 'grid-cols-1' : visibleCount === 2 ? 'grid-cols-2' : 'grid-cols-3';

  return (
    <div className={`grid ${gridClass} gap-2.5`}>
      {showWhatsApp && (
        <a
          href={whatsappHref(profile)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track(profile, 'whatsapp_click', 'action_row')}
          className="flex items-center justify-center gap-2 py-3 bg-[#25D366] text-white text-xs font-bold shadow-sm hover:opacity-90 active:scale-[0.98] transition-all"
          style={{ borderRadius: radius }}
        >
          <MessageCircle className="w-4 h-4 fill-current" />
          WhatsApp
        </a>
      )}
      {showCall && (
        <a
          href={telHref(profile)}
          onClick={() => track(profile, 'call_click', 'action_row')}
          className="flex items-center justify-center gap-2 py-3 bg-[var(--lk-accent,#18181B)] text-[var(--lk-accent-text,#fff)] text-xs font-bold shadow-sm hover:opacity-90 active:scale-[0.98] transition-all"
          style={{ borderRadius: radius }}
        >
          <Phone className="w-4 h-4" />
          Call
        </a>
      )}
      {showDirections && (
        <a
          href={mapsHref(profile)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track(profile, 'directions_click', 'action_row')}
          className="flex items-center justify-center gap-2 py-3 bg-[var(--lk-surface,#fff)] border border-[var(--lk-border,#E4E4E7)] text-[var(--lk-text,#27272A)] text-xs font-bold hover:opacity-85 active:scale-[0.98] transition-all"
          style={{ borderRadius: radius }}
        >
          <Navigation className="w-4 h-4" />
          Directions
        </a>
      )}
    </div>
  );
}

function SectionTitle({ children, count }: { children: React.ReactNode; count?: number }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--lk-text,#18181B)] flex items-center gap-1.5">
        <Sparkles className="w-3.5 h-3.5" />
        {children}
      </h2>
      {count !== undefined && <span className="text-[11px] text-[var(--lk-sub,#A1A1AA)] font-medium">{count} items</span>}
    </div>
  );
}

export function QueueSection({ profile }: { profile: Profile }) {
  const { entitlements } = usePlanEntitlements(profile.plan);
  if (!entitlements.canUseBookingAndWhatsappCta || !profile.queue_enabled || !profile.services?.length) return null;
  const template = getTemplateById(profile.template_id);
  return (
    <div className="max-w-md mx-auto w-full px-4 py-2">
      <QueueWidget profile={profile} queueLabel={template?.queue_label} />
    </div>
  );
}

function ProductGrid({ profile, products, onSelectProduct }: Pick<TemplateSiteProps, 'profile' | 'products' | 'onSelectProduct'>) {  if (products.length === 0) {
    return (
      <div className="p-6 rounded-2xl bg-[var(--lk-bg,#FAFAFA)] border border-dashed border-[var(--lk-border,#E4E4E7)] text-center">
        <p className="text-xs text-[var(--lk-sub,#71717A)]">No products published yet.</p>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {products.map((product, idx) => (
        <ProductCard key={`${product.id}-${idx}`} product={product} profile={profile} onSelectProduct={onSelectProduct} />
      ))}
    </div>
  );
}

export function OwnerBadge({ profile }: { profile: Profile }) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      <p className="text-[11px] font-semibold" style={{ color: 'var(--lk-text, currentColor)' }}>
        Owner: {profile.business_name}
      </p>
      {profile.email && (
        <a
          href={`mailto:${profile.email}`}
          className="text-[11px] opacity-70 hover:opacity-100 hover:underline transition-opacity"
        >
          {profile.email}
        </a>
      )}
    </div>
  );
}

export function SiteFooter({ profile }: { profile?: Profile }) {
  const { entitlements } = usePlanEntitlements(profile?.plan);
  const showLinkosBranding = shouldShowLinkosBranding(profile, entitlements);
  if (!profile && !showLinkosBranding) return null;

  const isEmbeddedPreview =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('embed') === '1';

  const navigateEmbed = (path: string) => {
    window.parent?.postMessage(
      { type: 'linkos:navigate', path },
      window.location.origin,
    );
  };

  return (
    <>
      {profile && <WebsiteInquiryForm profile={profile} />}
      <footer className="mt-auto pt-8 pb-10 text-center border-t border-[var(--lk-border,rgba(128,128,128,0.16))]">
        {profile && (
          <div className={`${showLinkosBranding ? 'mb-3.5' : ''} flex flex-col items-center gap-0.5 px-4`}>
            <p className="text-[11px] font-semibold text-[var(--lk-text,currentColor)] opacity-85">
              Owner: {profile.business_name}
            </p>
            {profile.email && (
              <a
                href={`mailto:${profile.email}`}
                className="text-[11px] opacity-65 hover:opacity-100 hover:underline transition-opacity"
              >
                {profile.email}
              </a>
            )}
          </div>
        )}
        {showLinkosBranding && (
          <div className="max-w-md mx-auto w-full px-4 flex items-center justify-between gap-3">
            {isEmbeddedPreview ? (
              <button
                type="button"
                onClick={() => navigateEmbed('/')}
                className="inline-flex items-center gap-1.5 text-xs text-[var(--lk-text,currentColor)] opacity-80 hover:opacity-100 transition-opacity cursor-pointer"
              >
                <span>Powered by</span>
                <LinkosBrand tone="current" className="h-[1.15em]" />
              </button>
            ) : (
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs text-[var(--lk-text,currentColor)] opacity-80 hover:opacity-100 transition-opacity"
              >
                <span>Powered by</span>
                <LinkosBrand tone="current" className="h-[1.15em]" />
              </Link>
            )}

            {isEmbeddedPreview ? (
              <button
                type="button"
                onClick={() => navigateEmbed('/templates')}
                className="text-xs font-semibold text-[#007AFF] hover:underline transition-opacity cursor-pointer whitespace-nowrap"
              >
                Create your own page →
              </button>
            ) : (
              <Link
                to="/templates"
                className="text-xs font-semibold text-[#007AFF] hover:underline transition-opacity whitespace-nowrap"
              >
                Create your own page →
              </Link>
            )}
          </div>
        )}
      </footer>
    </>
  );
}

function TemplateStickyNav({
  profile,
  onShare,
  hasLinks,
}: {
  profile: Profile;
  onShare: () => void;
  hasLinks: boolean;
}) {
  const navItems = [
    { id: 'tpl-top', label: 'Overview' },
    { id: 'tpl-catalog', label: 'Catalog' },
    { id: 'tpl-services', label: 'Services' },
    ...(hasLinks ? [{ id: 'tpl-links', label: 'Links' }] : []),
    { id: 'tpl-reviews', label: 'Reviews' },
    { id: 'tpl-info', label: 'Contact' },
  ];

  const scrollTo = (id: string) => {
    if (typeof document === 'undefined') return;
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--lk-border,#E4E4E7)] bg-[var(--lk-surface,#ffffff)]/90 backdrop-blur-md">
      <div className="max-w-xl mx-auto px-4 h-12 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => scrollTo('tpl-top')}
          className="flex items-center gap-2 min-w-0 text-left"
        >
          {profile.logo_url?.trim() ? (
            <img
              src={profile.logo_url.trim()}
              alt={profile.business_name}
              className="w-7 h-7 rounded-lg object-cover border border-[var(--lk-border,#E4E4E7)] shrink-0"
            />
          ) : (
            <span className="w-7 h-7 rounded-lg bg-[var(--lk-accent,#007AFF)] text-[var(--lk-accent-text,#fff)] text-xs font-bold flex items-center justify-center shrink-0">
              {profile.business_name.charAt(0).toUpperCase()}
            </span>
          )}
          <span className="text-[13.5px] font-semibold tracking-tight text-[var(--lk-text,#18181B)] truncate">
            {profile.business_name}
          </span>
        </button>

        <nav
          aria-label={`${profile.business_name} sections`}
          className="hidden sm:flex items-center gap-1 overflow-x-auto [scrollbar-width:none]"
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollTo(item.id)}
              className="px-2.5 py-1 rounded-lg text-[12px] font-medium text-[var(--lk-sub,#71717A)] hover:text-[var(--lk-text,#18181B)] hover:bg-black/[0.04] transition-colors whitespace-nowrap"
            >
              {item.label}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={onShare}
          aria-label="Share page"
          className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg border border-[var(--lk-border,#E4E4E7)] text-[11.5px] font-semibold text-[var(--lk-text,#18181B)] hover:opacity-80 transition-opacity shrink-0"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span className="hidden xs:inline">Share</span>
        </button>
      </div>
      <div className="sm:hidden border-t border-[var(--lk-border,#E4E4E7)]/60 px-3 py-1.5 flex items-center gap-1 overflow-x-auto [scrollbar-width:none]">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => scrollTo(item.id)}
            className="shrink-0 px-2.5 py-1 rounded-md text-[11.5px] font-medium text-[var(--lk-sub,#71717A)] hover:text-[var(--lk-text,#18181B)]"
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  );
}

export function ShareCard({ profile, onShare }: { profile: Profile; onShare: () => void }) {
  return (
    <div className="p-3.5 rounded-xl bg-[var(--lk-bg,#FAFAFA)] border border-[var(--lk-border,#E4E4E7)] flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-[var(--lk-accent,#18181B)] text-[var(--lk-accent-text,#fff)] flex items-center justify-center">
          <Share2 className="w-4 h-4" />
        </div>
        <div className="text-left">
          <h4 className="text-xs font-bold text-[var(--lk-text,#18181B)]">Scan or Share Page</h4>
          <p className="text-[11px] text-[var(--lk-sub,#71717A)]">Instant digital card & standee</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onShare}
        className="px-3 py-1.5 rounded-lg bg-[var(--lk-surface,#fff)] border border-[var(--lk-border,#E4E4E7)] text-xs font-medium text-[var(--lk-text,#27272A)] hover:opacity-80 shadow-2xs transition-all"
      >
        Share QR
      </button>
    </div>
  );
}

/* Shared "Our Services" checklist — fed by the owner's service tags */
function ServicesCard({ profile }: { profile: Profile }) {
  const fallbackTags = ['Dine-in', 'Takeaway', 'Home Delivery', 'Birthday & Event Bookings', 'Custom Orders', 'Free WiFi'];
  const tags = profile.service_tags?.length
    ? profile.service_tags
    : profile.services?.length
      ? profile.services.map((s) => s.name)
      : fallbackTags;
  return (
    <section className="py-2 max-w-md mx-auto w-full px-4">
      <SectionTitle>{profile.custom_texts?.services_heading || 'Our Services'}</SectionTitle>
      <ul className="p-4 rounded-2xl bg-[var(--lk-surface,#fff)] border border-[var(--lk-border,#E4E4E7)] grid grid-cols-1 sm:grid-cols-2 gap-2">
        {tags.slice(0, 8).map((s, idx) => (
          <li key={`${s}-${idx}`} className="flex items-center gap-2 text-[13px] font-medium text-[var(--lk-text,#27272A)]">
            <span className="w-4 h-4 rounded-full bg-emerald-500/15 flex items-center justify-center shrink-0">
              <Check className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400" strokeWidth={3} />
            </span>
            {s}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------------- Layout: CLASSIC ---------------- */
function ClassicLayout({ profile, products, links, reviews, onSelectProduct, onShare }: TemplateSiteProps) {
  const initials = profile.business_name.charAt(0).toUpperCase();
  return (
    <div className="flex flex-col min-h-full">
      <TemplateStickyNav profile={profile} onShare={onShare} hasLinks={links.length > 0} />
      <div id="tpl-top" className="scroll-mt-20">
        <ProfileBlock profile={profile} onShare={onShare} initials={initials} />
        <div className="px-4 max-w-md mx-auto w-full">
          <ActionRow profile={profile} shape={profile.button_style} />
        </div>
      </div>
      <QueueSection profile={profile} />
      <ScrollReveal direction="up" distance={20}>
        <section id="tpl-catalog" className="px-4 py-5 mt-2 max-w-md mx-auto w-full scroll-mt-20">
          <SectionTitle count={products.length}>{profile.custom_texts?.services_heading || 'Products & Catalog'}</SectionTitle>
          <ProductGrid profile={profile} products={products} onSelectProduct={onSelectProduct} />
        </section>
      </ScrollReveal>
      <ScrollReveal direction="up" distance={20} delay={0.04}>
        <div id="tpl-services" className="scroll-mt-20">
          <ServicesCard profile={profile} />
        </div>
      </ScrollReveal>
      {links.length > 0 && (
        <ScrollReveal direction="up" distance={20} delay={0.05}>
          <section id="tpl-links" className="py-2 max-w-md mx-auto w-full px-4 scroll-mt-20">
            <SectionTitle>{profile.custom_texts?.contact_heading || 'Social & Online Profiles'}</SectionTitle>
            <LinksList links={links} profile={profile} />
          </section>
        </ScrollReveal>
      )}
      <ScrollReveal direction="up" distance={20} delay={0.06}>
        <div id="tpl-reviews" className="max-w-md mx-auto w-full px-4 scroll-mt-20">
          <ReviewsSection reviews={reviews} />
          <div id="tpl-info" className="py-3 scroll-mt-20"><BusinessInfoCard profile={profile} /></div>
          <ShareCard profile={profile} onShare={onShare} />
        </div>
      </ScrollReveal>
      <SiteFooter profile={profile} />
    </div>
  );
}

function ProfileBlock({ profile, onShare, initials }: { profile: Profile; onShare: () => void; initials: string }) {
  return (
    <div className="pt-10 pb-6 px-4 text-center">
      <div className="relative inline-block">
        {profile.logo_url?.trim() ? (
          <img
            src={profile.logo_url.trim()}
            alt={profile.business_name}
            className="w-24 h-24 rounded-full object-cover border-2 border-white shadow-md ring-1 ring-zinc-200"
          />
        ) : (
          <div className="w-24 h-24 rounded-full bg-[var(--lk-accent,#18181B)] text-[var(--lk-accent-text,#fff)] flex items-center justify-center text-2xl font-bold border-2 border-white shadow-md ring-1 ring-zinc-200">
            {initials}
          </div>
        )}
        <button
          type="button"
          onClick={onShare}
          aria-label="Share page"
          className="absolute -right-1 bottom-0 p-2 rounded-full bg-white border border-zinc-200 shadow-sm text-zinc-600 hover:text-zinc-900 transition-colors"
        >
          <Share2 className="w-3.5 h-3.5" />
        </button>
      </div>
      <h1 className="mt-4 text-xl sm:text-2xl font-bold tracking-tight text-[var(--lk-text,#18181B)]">
        {profile.business_name}
      </h1>
      <div className="mt-1 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs sm:text-sm text-[var(--lk-sub,#71717A)]">
        {(profile.custom_texts?.tagline || profile.category) && (
          <span className="font-medium text-[var(--lk-text,#3F3F46)]">
            {profile.custom_texts?.tagline || profile.category}
          </span>
        )}
        {profile.verified && (
          <span className="inline-flex items-center gap-0.5 text-emerald-600 font-semibold">
            <Star className="w-3 h-3 fill-current" /> Verified
          </span>
        )}
        {(profile.city || profile.state) && (
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5" />
            {[profile.city, profile.state].filter(Boolean).join(', ')}
          </span>
        )}
      </div>
      {profile.description && (
        <p className="mt-2.5 text-xs sm:text-sm text-[var(--lk-sub,#52525B)] max-w-md mx-auto leading-relaxed">
          {profile.description}
        </p>
      )}
    </div>
  );
}

/* ---------------- Layout: BANNER ---------------- */
function BannerLayout({ profile, products, links, reviews, onSelectProduct, onShare }: TemplateSiteProps) {
  return (
    <div className="flex flex-col min-h-full">
      <TemplateStickyNav profile={profile} onShare={onShare} hasLinks={links.length > 0} />
      {/* Accent hero band */}
      <div id="tpl-top" className="relative px-5 pt-10 pb-16 bg-[var(--lk-accent,#18181B)] text-[var(--lk-accent-text,#fff)] scroll-mt-20">
        <button
          type="button"
          onClick={onShare}
          aria-label="Share page"
          className="absolute top-4 right-4 p-2 rounded-full bg-white/15 hover:bg-white/25 text-current transition-colors"
        >
          <Share2 className="w-4 h-4" />
        </button>
        {profile.logo_url?.trim() ? (
          <img
            src={profile.logo_url.trim()}
            alt={profile.business_name}
            className="w-14 h-14 rounded-2xl object-cover border-2 border-white/30 shadow-lg mb-4"
          />
        ) : null}
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] opacity-80">
          {profile.custom_texts?.tagline || profile.category}
        </p>
        <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight leading-tight max-w-sm">
          {profile.business_name}
        </h1>
        {profile.description && (
          <p className="mt-2 text-xs sm:text-sm opacity-85 leading-relaxed max-w-md">{profile.description}</p>
        )}
        {(profile.city || profile.state) && (
          <p className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold bg-white/15 rounded-full px-3 py-1">
            <MapPin className="w-3 h-3" />
            {[profile.city, profile.state].filter(Boolean).join(', ')}
          </p>
        )}
      </div>

      {/* Overlapping action card */}
      <div className="px-4 -mt-8 max-w-md mx-auto w-full">
        <div className="p-3 rounded-2xl bg-[var(--lk-surface,#fff)] border border-[var(--lk-border,#E4E4E7)] shadow-lg">
          <ActionRow profile={profile} shape={profile.button_style} />
        </div>
      </div>
      <QueueSection profile={profile} />

      <ScrollReveal direction="up" distance={20}>
        <section id="tpl-catalog" className="px-4 py-6 max-w-md mx-auto w-full scroll-mt-20">
          <SectionTitle count={products.length}>{profile.custom_texts?.services_heading || 'Products & Catalog'}</SectionTitle>
          <ProductGrid profile={profile} products={products} onSelectProduct={onSelectProduct} />
        </section>
      </ScrollReveal>
      <ScrollReveal direction="up" distance={20} delay={0.04}>
        <div id="tpl-services" className="scroll-mt-20">
          <ServicesCard profile={profile} />
        </div>
      </ScrollReveal>
      {links.length > 0 && (
        <ScrollReveal direction="up" distance={20} delay={0.05}>
          <section id="tpl-links" className="px-4 pb-2 max-w-md mx-auto w-full scroll-mt-20">
            <SectionTitle>{profile.custom_texts?.contact_heading || 'Find Us Online'}</SectionTitle>
            <LinksList links={links} profile={profile} />
          </section>
        </ScrollReveal>
      )}
      <ScrollReveal direction="up" distance={20} delay={0.06}>
        <div id="tpl-reviews" className="max-w-md mx-auto w-full px-4 scroll-mt-20">
          <ReviewsSection reviews={reviews} />
          <div id="tpl-info" className="py-3 scroll-mt-20"><BusinessInfoCard profile={profile} /></div>
          <ShareCard profile={profile} onShare={onShare} />
        </div>
      </ScrollReveal>
      <SiteFooter profile={profile} />
    </div>
  );
}

/* ---------------- Layout: SPLIT ---------------- */
function SplitLayout({ profile, products, links, reviews, onSelectProduct, onShare }: TemplateSiteProps) {
  return (
    <div className="flex flex-col min-h-full">
      <TemplateStickyNav profile={profile} onShare={onShare} hasLinks={links.length > 0} />
      {/* Split hero: identity left, info card right */}
      <div id="tpl-top" className="grid sm:grid-cols-2 gap-0 border-b border-[var(--lk-border,#E4E4E7)] scroll-mt-20">
        <div className="p-6 sm:p-8 flex flex-col justify-center">
          {profile.logo_url?.trim() ? (
            <img src={profile.logo_url.trim()} alt={profile.business_name} className="w-12 h-12 rounded-xl object-cover mb-3" />
          ) : (
            <div className="w-12 h-12 rounded-xl bg-[var(--lk-accent,#18181B)] text-[var(--lk-accent-text,#fff)] flex items-center justify-center text-lg font-bold mb-3">
              {profile.business_name.charAt(0).toUpperCase()}
            </div>
          )}
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--lk-sub,#71717A)]">
            {profile.custom_texts?.tagline || profile.category}
          </p>
          <h1 className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-[var(--lk-text,#18181B)] leading-snug">
            {profile.business_name}
          </h1>
          {profile.description && (
            <p className="mt-2 text-xs text-[var(--lk-sub,#52525B)] leading-relaxed">{profile.description}</p>
          )}
          <div className="mt-4">
            <ActionRow profile={profile} shape={profile.button_style} />
          </div>
        </div>
        <div className="p-6 sm:p-8 bg-[var(--lk-bg,#FAFAFA)] border-t sm:border-t-0 sm:border-l border-[var(--lk-border,#E4E4E7)] flex flex-col justify-center gap-3 text-xs">
          {(profile.address || profile.city) && (
            <a
              href={mapsHref(profile)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track(profile, 'directions_click', 'split_info')}
              className="flex items-start gap-2.5 group"
            >
              <MapPin className="w-4 h-4 mt-0.5 text-[var(--lk-accent,#18181B)] shrink-0" />
              <span className="text-[var(--lk-sub,#52525B)] group-hover:text-[var(--lk-text,#18181B)] group-hover:underline">
                {[profile.address, profile.city, profile.state].filter(Boolean).join(', ')}
              </span>
            </a>
          )}
          {profile.phone && (
            <a href={telHref(profile)} onClick={() => track(profile, 'call_click', 'split_info')} className="flex items-center gap-2.5 hover:underline">
              <Phone className="w-4 h-4 text-[var(--lk-accent,#18181B)] shrink-0" />
              <span className="text-[var(--lk-sub,#52525B)]">{profile.phone}</span>
            </a>
          )}
          {profile.whatsapp && (
            <a href={whatsappHref(profile)} target="_blank" rel="noopener noreferrer" onClick={() => track(profile, 'whatsapp_click', 'split_info')} className="flex items-center gap-2.5 hover:underline">
              <MessageCircle className="w-4 h-4 text-[#25D366] shrink-0" />
              <span className="text-[var(--lk-sub,#52525B)]">WhatsApp us anytime</span>
            </a>
          )}
          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-[var(--lk-accent,#18181B)] shrink-0" />
            <span className="text-[var(--lk-sub,#52525B)]">Open daily · 9 AM – 9 PM</span>
          </div>
          <button
            type="button"
            onClick={onShare}
            className="mt-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[var(--lk-accent,#18181B)] text-[var(--lk-accent-text,#fff)] text-[11px] font-bold hover:opacity-90 transition-opacity"
          >
            <Share2 className="w-3.5 h-3.5" />
            Share this page
          </button>
        </div>
      </div>
      <QueueSection profile={profile} />

      <ScrollReveal direction="up" distance={20}>
        <section id="tpl-catalog" className="px-4 py-6 max-w-md mx-auto w-full scroll-mt-20">
          <SectionTitle count={products.length}>{profile.custom_texts?.services_heading || 'Products & Catalog'}</SectionTitle>
          <ProductGrid profile={profile} products={products} onSelectProduct={onSelectProduct} />
        </section>
      </ScrollReveal>
      <ScrollReveal direction="up" distance={20} delay={0.03}>
        <div id="tpl-services" className="scroll-mt-20">
          <ServicesCard profile={profile} />
        </div>
      </ScrollReveal>
      {links.length > 0 && (
        <ScrollReveal direction="up" distance={20} delay={0.04}>
          <section id="tpl-links" className="px-4 pb-2 max-w-md mx-auto w-full scroll-mt-20">
            <SectionTitle>{profile.custom_texts?.contact_heading || 'Online Profiles'}</SectionTitle>
            <LinksList links={links} profile={profile} />
          </section>
        </ScrollReveal>
      )}
      <ScrollReveal direction="up" distance={20} delay={0.05}>
        <div id="tpl-reviews" className="max-w-md mx-auto w-full px-4 scroll-mt-20">
          <ReviewsSection reviews={reviews} />
          <div id="tpl-info" className="py-3 scroll-mt-20"><BusinessInfoCard profile={profile} /></div>
        </div>
      </ScrollReveal>
      <SiteFooter profile={profile} />
    </div>
  );
}

/* ---------------- Layout: MINIMAL ---------------- */
function MinimalLayout({ profile, products, links, reviews, onSelectProduct, onShare }: TemplateSiteProps) {
  return (
    <div className="flex flex-col min-h-full">
      <TemplateStickyNav profile={profile} onShare={onShare} hasLinks={links.length > 0} />
      <div id="tpl-top" className="px-5 sm:px-8 pt-12 pb-8 max-w-xl mx-auto w-full scroll-mt-20">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[var(--lk-sub,#A1A1AA)]">
              {profile.custom_texts?.tagline || profile.category}
            </p>
            <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight leading-[1.1] text-[var(--lk-text,#18181B)]">
              {profile.business_name}
            </h1>
          </div>
          <button
            type="button"
            onClick={onShare}
            aria-label="Share page"
            className="p-2.5 rounded-full border border-[var(--lk-border,#E4E4E7)] text-[var(--lk-sub,#52525B)] hover:text-[var(--lk-text,#18181B)] transition-colors shrink-0"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
        {profile.description && (
          <p className="mt-4 text-sm text-[var(--lk-sub,#52525B)] leading-relaxed max-w-md">{profile.description}</p>
        )}
        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[var(--lk-sub,#52525B)]">
          {profile.phone && (
            <a href={telHref(profile)} onClick={() => track(profile, 'call_click', 'minimal')} className="inline-flex items-center gap-1.5 hover:text-[var(--lk-text,#18181B)] hover:underline">
              <Phone className="w-3.5 h-3.5" /> {profile.phone}
            </a>
          )}
          {profile.whatsapp && (
            <a href={whatsappHref(profile)} target="_blank" rel="noopener noreferrer" onClick={() => track(profile, 'whatsapp_click', 'minimal')} className="inline-flex items-center gap-1.5 hover:text-[var(--lk-text,#18181B)] hover:underline">
              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
            </a>
          )}
          <a href={mapsHref(profile)} target="_blank" rel="noopener noreferrer" onClick={() => track(profile, 'directions_click', 'minimal')} className="inline-flex items-center gap-1.5 hover:text-[var(--lk-text,#18181B)] hover:underline">
            <MapPin className="w-3.5 h-3.5" /> Google Maps
          </a>
        </div>
      </div>

      <QueueSection profile={profile} />

      {/* Products as editorial list rows */}
      <ScrollReveal direction="up" distance={20}>
        <section id="tpl-catalog" className="px-5 sm:px-8 pb-6 max-w-xl mx-auto w-full scroll-mt-20">
          <div className="border-t border-[var(--lk-border,#E4E4E7)] pt-5">
            <h2 className="text-[10px] font-bold uppercase tracking-[0.25em] text-[var(--lk-sub,#A1A1AA)] mb-2">
              Catalog — {products.length}
            </h2>
          </div>
          {products.length === 0 ? (
            <p className="py-6 text-xs text-[var(--lk-sub,#71717A)]">No products published yet.</p>
          ) : (
            <div className="divide-y divide-[var(--lk-border,#F4F4F5)]">
              {products.map((product, idx) => (
                <button
                  key={`${product.id}-${idx}`}
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="w-full py-4 flex items-center justify-between gap-4 text-left group"
                >
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[var(--lk-text,#18181B)] group-hover:opacity-70 transition-opacity">
                      {product.name}
                    </h3>
                    {product.description && (
                      <p className="text-xs text-[var(--lk-sub,#71717A)] mt-0.5 line-clamp-1">{product.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-bold text-[var(--lk-text,#18181B)]">
                      {product.currency === 'INR' ? '₹' : product.currency === 'USD' ? '$' : ''}{product.price}
                    </span>
                    <ChevronRight className="w-4 h-4 text-[var(--lk-sub,#A1A1AA)] group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </ScrollReveal>

      {links.length > 0 && (
        <ScrollReveal direction="up" distance={20} delay={0.04}>
          <section id="tpl-links" className="px-5 sm:px-8 pb-6 max-w-xl mx-auto w-full scroll-mt-20">
            <div className="border-t border-[var(--lk-border,#E4E4E7)] pt-5">
              <h2 className="text-[10px] font-bold uppercase tracking-[0.25em] text-[var(--lk-sub,#A1A1AA)] mb-3">Elsewhere</h2>
              <LinksList links={links} profile={profile} />
            </div>
          </section>
        </ScrollReveal>
      )}

      <ScrollReveal direction="up" distance={20} delay={0.05}>
        <div id="tpl-reviews" className="px-5 sm:px-8 pb-4 max-w-xl mx-auto w-full scroll-mt-20">
          <ReviewsSection reviews={reviews} />
          <div id="tpl-info" className="py-3 scroll-mt-20"><BusinessInfoCard profile={profile} /></div>
        </div>
      </ScrollReveal>
      <SiteFooter profile={profile} />
    </div>
  );
}

/* ---------------- Layout: BOLD ---------------- */
function BoldLayout({ profile, products, links, reviews, onSelectProduct, onShare }: TemplateSiteProps) {
  return (
    <div className="flex flex-col min-h-full">
      <TemplateStickyNav profile={profile} onShare={onShare} hasLinks={links.length > 0} />
      {/* Oversized accent header */}
      <div id="tpl-top" className="px-5 pt-10 pb-8 bg-[var(--lk-accent,#18181B)] text-[var(--lk-accent-text,#fff)] scroll-mt-20">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-black uppercase tracking-[0.3em] opacity-80">
            {profile.custom_texts?.tagline || profile.category}
          </p>
          <button
            type="button"
            onClick={onShare}
            aria-label="Share page"
            className="p-2 rounded-lg bg-white/15 hover:bg-white/25 transition-colors"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
        <h1 className="mt-3 text-4xl sm:text-5xl font-black tracking-tighter leading-[0.95] uppercase max-w-md">
          {profile.business_name}
        </h1>
        {profile.description && (
          <p className="mt-3 text-xs sm:text-sm opacity-85 leading-relaxed max-w-md">{profile.description}</p>
        )}
        <div className="mt-5">
          <ActionRow profile={profile} shape={profile.button_style} />
        </div>
      </div>

      {/* Category strip */}
      <div className="px-5 py-2.5 bg-[var(--lk-bg,#FAFAFA)] border-b border-[var(--lk-border,#E4E4E7)] overflow-x-auto [scrollbar-width:none]">
        <div className="flex gap-4 text-[10px] font-black uppercase tracking-[0.2em] text-[var(--lk-sub,#71717A)] whitespace-nowrap">
          <a href="#tpl-catalog" className="hover:text-[var(--lk-text,#18181B)]">Products</a>
          <span>·</span>
          <a href="#tpl-info" className="hover:text-[var(--lk-text,#18181B)]">Contact</a>
          <span>·</span>
          <a href="#tpl-info" className="hover:text-[var(--lk-text,#18181B)]">Location</a>
          <span>·</span>
          <a href="#tpl-reviews" className="hover:text-[var(--lk-text,#18181B)]">Reviews</a>
        </div>
      </div>
      <QueueSection profile={profile} />

      <ScrollReveal direction="up" distance={20}>
        <section id="tpl-catalog" className="px-4 py-6 max-w-md mx-auto w-full scroll-mt-20">
          <SectionTitle count={products.length}>{profile.custom_texts?.services_heading || 'Products & Catalog'}</SectionTitle>
          <ProductGrid profile={profile} products={products} onSelectProduct={onSelectProduct} />
        </section>
      </ScrollReveal>
      {links.length > 0 && (
        <ScrollReveal direction="up" distance={20} delay={0.04}>
          <section id="tpl-links" className="px-4 pb-2 max-w-md mx-auto w-full scroll-mt-20">
            <SectionTitle>{profile.custom_texts?.contact_heading || 'Follow & Connect'}</SectionTitle>
            <LinksList links={links} profile={profile} />
          </section>
        </ScrollReveal>
      )}
      <ScrollReveal direction="up" distance={20} delay={0.05}>
        <div id="tpl-reviews" className="max-w-md mx-auto w-full px-4 scroll-mt-20">
          <ReviewsSection reviews={reviews} />
          <div id="tpl-info" className="py-3 scroll-mt-20"><BusinessInfoCard profile={profile} /></div>
          <ShareCard profile={profile} onShare={onShare} />
        </div>
      </ScrollReveal>
      <SiteFooter profile={profile} />
    </div>
  );
}

/* ---------------- Dispatcher ---------------- */
const TemplateSiteLayout: React.FC<TemplateSiteProps> = (props) => {
  const template = getTemplateById(props.profile.template_id);
  switch (template?.layout) {
    case 'banner':
      return <BannerLayout {...props} />;
    case 'split':
      return <SplitLayout {...props} />;
    case 'minimal':
      return <MinimalLayout {...props} />;
    case 'bold':
      return <BoldLayout {...props} />;
    case 'terminal':
      return <TerminalLayout {...props} />;
    case 'editorial':
      return <EditorialLayout {...props} />;
    case 'storybook':
      return <StorybookLayout {...props} />;
    case 'aurora':
      return <AuroraLayout {...props} />;
    case 'swiss':
      return <SwissLayout {...props} />;
    case 'velvet':
      return <VelvetLayout {...props} />;
    case 'bonfire':
      return <BonfireLayout {...props} />;
    case 'darkroom':
      return <DarkroomLayout {...props} />;
    case 'graphite':
      return <GraphiteLayout {...props} />;
    case 'bento':
      return <BentoLayout {...props} />;
    case 'blueprint':
      return <BlueprintLayout {...props} />;
    case 'brutal':
      return <BrutalLayout {...props} />;
    case 'notebook':
      return <NotebookLayout {...props} />;
    case 'sticker':
      return <StickerLayout {...props} />;
    case 'linen':
      return <LinenLayout {...props} />;
    case 'candy':
      return <CandyLayout {...props} />;
    case 'mono':
      return <MonoLayout {...props} />;
    case 'dusk':
      return <DuskLayout {...props} />;
    case 'forest':
      return <ForestLayout {...props} />;
    case 'market':
      return <MarketLayout {...props} />;
    case 'cafe':
      return <CafeProLayout {...props} />;
    case 'garage':
      return <GarageProLayout {...props} />;
    case 'godi':
      return <GodiProLayout {...props} />;
    case 'salon':
      return <SalonProLayout {...props} />;
    case 'clothing-rail':
      return <ClothingRailLayout {...props} />;
    case 'photo-studio':
      return <PhotoStudioLayout {...props} />;
    case 'table-cafe':
      return <TableCafeLayout {...props} />;
    case 'ios-clinic':
      return <IosClinicGlassLayout {...props} />;
    case 'ios-boutique':
      return <IosBoutiqueGlassLayout {...props} />;
    case 'ios-estate':
      return <IosEstateGlassLayout {...props} />;
    case 'ios-studio':
      return <IosStudioGlassLayout {...props} />;
    case 'ios-fitness':
      return <IosFitnessGlassLayout {...props} />;
    case 'classic':
    default:
      return <ClassicLayout {...props} />;
  }
};

/**
 * Wraps the layout with the page's light/dark mode and any custom
 * text / background / surface / button colors configured by admin or owner.
 */
export const TemplateSite: React.FC<TemplateSiteProps> = (props) => {
  const mode = props.profile.theme_mode || 'light';
  const tc = props.profile.text_colors;
  const scopeId = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const scopeClass = `lk-site-${scopeId}`;

  const hasCustomColors = Boolean(
    tc && (tc.heading || tc.body || tc.muted || tc.bg || tc.surface || tc.button_bg || tc.button_text),
  );

  const customVars: React.CSSProperties = {};
  if (tc?.bg) (customVars as any)['--lk-bg'] = tc.bg;
  if (tc?.surface) (customVars as any)['--lk-surface'] = tc.surface;
  if (tc?.body) (customVars as any)['--lk-text'] = tc.body;
  if (tc?.heading) (customVars as any)['--lk-heading'] = tc.heading;
  if (tc?.muted) (customVars as any)['--lk-sub'] = tc.muted;
  if (tc?.button_bg) (customVars as any)['--lk-accent'] = tc.button_bg;
  else if (props.profile.accent_color) (customVars as any)['--lk-accent'] = props.profile.accent_color;
  if (tc?.button_text) (customVars as any)['--lk-accent-text'] = tc.button_text;

  const customCss = React.useMemo(() => {
    if (!hasCustomColors || !tc) return '';
    const rules: string[] = [];
    if (tc.bg) {
      rules.push(`.${scopeClass}, .${scopeClass} > div { background-color: ${tc.bg} !important; }`);
    }
    if (tc.surface) {
      rules.push(
        `.${scopeClass} section > div, .${scopeClass} article, .${scopeClass} [class*="rounded-2xl"][class*="border"] { background-color: ${tc.surface} !important; }`,
      );
    }
    if (tc.heading) {
      rules.push(`.${scopeClass} h1, .${scopeClass} h2, .${scopeClass} h3, .${scopeClass} h4 { color: ${tc.heading} !important; }`);
    }
    if (tc.body) {
      rules.push(`.${scopeClass}, .${scopeClass} p, .${scopeClass} li { color: ${tc.body} !important; }`);
    }
    if (tc.muted) {
      rules.push(`.${scopeClass} [class*="text-zinc-4"], .${scopeClass} [class*="text-zinc-5"], .${scopeClass} [class*="text-slate-5"], .${scopeClass} [class*="text-[#6B7280]"], .${scopeClass} [class*="text-[#8E8E93]"] { color: ${tc.muted} !important; }`);
    }
    if (tc.button_bg || tc.button_text) {
      const bgRule = tc.button_bg ? `background-color: ${tc.button_bg} !important;` : '';
      const txtRule = tc.button_text ? `color: ${tc.button_text} !important;` : '';
      rules.push(`.${scopeClass} button[type="submit"], .${scopeClass} a[class*="bg-["], .${scopeClass} button[class*="bg-["] { ${bgRule} ${txtRule} }`);
    }
    return rules.join('\n');
  }, [hasCustomColors, tc, scopeClass]);

  return (
    <div
      className={`${scopeClass} lk-template-shell lk-smooth-scroll ${mode === 'dark' ? 'lk-dark' : ''}`}
      style={customVars}
    >
      {customCss && <style>{customCss}</style>}
      <TemplateSiteLayout {...props} />
    </div>
  );
};
