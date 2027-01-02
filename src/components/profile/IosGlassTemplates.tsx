import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  Calculator,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Code2,
  Dumbbell,
  Flame,
  Globe,
  Heart,
  HeartPulse,
  Home,
  Images,
  Layers,
  Mail,
  MapPin,
  MessageCircle,
  Minus,
  Navigation,
  Phone,
  Plus,
  Rocket,
  Search,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Stethoscope,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import type { Customer, LinkItem, Order, Product, Profile, Review } from '../../types';
import { StorageService } from '../../lib/storage';
import { resolveStorefrontSubmissionTargets } from '../../lib/orderScope';
import { usePlanEntitlements } from '../../lib/planLimits';
import { ProgressiveBlur } from '../common/ProgressiveBlur';
import { toSafeHref, toSafeMapsUrl } from '../../lib/safeUrl';
import { IosIcon, type IosIconColor } from '../common/IosIcon';
import { SiteFooter } from './TemplatePrimitives';

export interface IosGlassLayoutProps {
  profile: Profile;
  products: Product[];
  links: LinkItem[];
  reviews: Review[];
  onSelectProduct: (p: Product) => void;
  onShare: () => void;
}

const GLASS_BG_POSTER = '/assets/aistudio/auth-bg-poster.webp';

export interface GlassSubmissionRecord {
  id: string;
  ref: string;
  title: string;
  subtitle: string;
  customerName: string;
  customerPhone: string;
  amount: number;
  currency?: string;
  createdAt: string;
}

export interface GlassNavTab<T extends string> {
  id: T;
  label: string;
  icon: React.ElementType;
  color: IosIconColor;
  badge?: number;
}

/* =========================================================================
 * SHARED CLASSIC GLASS UTILITIES & PRIMITIVES
 * ========================================================================= */

function formatMoney(amount: number, currency?: string): string {
  const sym = currency === 'INR' || !currency ? '₹' : currency === 'USD' ? '$' : currency;
  const formatted = Number.isFinite(amount)
    ? amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })
    : '0';
  return `${sym}${formatted}`;
}

function getEffectivePrice(product: Product, allowDiscounts: boolean): {
  finalPrice: number;
  originalPrice?: number;
  savingsPct?: number;
} {
  if (!allowDiscounts) {
    return { finalPrice: product.price };
  }
  if (typeof product.offer_price === 'number' && product.offer_price > 0 && product.offer_price < product.price) {
    const pct = Math.round(((product.price - product.offer_price) / product.price) * 100);
    return { finalPrice: product.offer_price, originalPrice: product.price, savingsPct: pct };
  }
  if (typeof product.discount_pct === 'number' && product.discount_pct > 0 && product.discount_pct < 100) {
    const discounted = Math.round(product.price * (1 - product.discount_pct / 100));
    return { finalPrice: discounted, originalPrice: product.price, savingsPct: Math.round(product.discount_pct) };
  }
  return { finalPrice: product.price };
}

function buildWhatsAppUrl(profile: Profile, customText?: string): string {
  const digits = (profile.whatsapp || profile.phone || '').replace(/[^0-9]/g, '');
  const text = customText || profile.whatsapp_message || `Hi ${profile.business_name}, I found your website on LinkOS!`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

function buildTelUrl(profile: Profile): string {
  return `tel:${(profile.phone || '').replace(/[^0-9+]/g, '')}`;
}

function buildMapsUrl(profile: Profile): string {
  return toSafeMapsUrl(
    profile.google_maps_url,
    [profile.address, profile.city, profile.state].filter(Boolean).join(', ') || profile.business_name,
  );
}

function isPreviewProfile(profile: Profile): boolean {
  return !profile.id || profile.id.startsWith('preview_');
}

function trackGlassEvent(
  profile: Profile,
  event: Parameters<typeof StorageService.recordAnalyticsEvent>[1],
  source: string,
) {
  if (isPreviewProfile(profile)) return;
  StorageService.recordAnalyticsEvent(profile.id, event, { source }).catch(() => {});
}

async function submitFullStackRecord(
  profile: Profile,
  payload: Omit<Order, 'id' | 'profile_id' | 'created_at' | 'status'> & { customerEmail?: string },
  ref: string,
): Promise<GlassSubmissionRecord> {
  const now = new Date().toISOString();
  const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const { orderTargetId, ownerProfileId } = resolveStorefrontSubmissionTargets(profile);

  if (!isPreviewProfile(profile) && orderTargetId) {
    const customer: Customer = {
      id: `cust_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      profile_id: ownerProfileId,
      name: payload.customer_name,
      phone: payload.customer_phone,
      email: payload.customerEmail || '',
      notes: payload.notes,
      total_orders: 1,
      total_spent: payload.total_amount,
      last_order_at: now,
      created_at: now,
    };

    const order: Order = {
      id: orderId,
      profile_id: orderTargetId,
      customer_id: customer.id,
      customer_name: payload.customer_name,
      customer_phone: payload.customer_phone,
      product_name: payload.product_name,
      quantity: payload.quantity,
      total_amount: payload.total_amount,
      items: payload.items,
      notes: payload.notes,
      status: 'pending',
      created_at: now,
    };

    StorageService.saveCustomer(customer).catch(() => null);
    await StorageService.createOrder(order);
  }

  return {
    id: orderId,
    ref,
    title: payload.product_name || 'Booking / Order',
    subtitle: payload.notes || 'Confirmed request',
    customerName: payload.customer_name,
    customerPhone: payload.customer_phone,
    amount: payload.total_amount ?? 0,
    createdAt: 'Just now',
  };
}

function GlassImg({
  src,
  alt,
  fallback,
  className = '',
}: {
  src?: string | null;
  alt: string;
  fallback: string;
  className?: string;
}) {
  const [imgSrc, setImgSrc] = useState(src?.trim() || fallback);
  React.useEffect(() => {
    setImgSrc(src?.trim() || fallback);
  }, [src, fallback]);

  return (
    <img
      src={imgSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => {
        if (imgSrc !== fallback) setImgSrc(fallback);
      }}
      className={className}
    />
  );
}

const IosGlassBackdropLayer: React.FC<{ variant?: 'sky' | 'rose' | 'slate' | 'midnight' | 'meadow' }> = ({
  variant = 'sky',
}) => {
  const gradientByVariant: Record<string, string> = {
    sky: 'linear-gradient(180deg, #CFE8FF 0%, #E7F3FF 48%, #DFF4EC 100%)',
    rose: 'linear-gradient(180deg, #DCEBFF 0%, #F1ECFF 48%, #FFEBF2 100%)',
    slate: 'linear-gradient(180deg, #C9E2FA 0%, #E4EFFA 50%, #DCEAEF 100%)',
    midnight: 'linear-gradient(180deg, #B8DBFF 0%, #D9ECFF 46%, #DCF2EE 100%)',
    meadow: 'linear-gradient(180deg, #CBE8FF 0%, #E3F6EE 52%, #D7F5E3 100%)',
  };

  return (
    <div
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      style={{ background: gradientByVariant[variant] }}
      aria-hidden="true"
    >
      <img src={GLASS_BG_POSTER} alt="" decoding="async" className="ios-glass-global-photo" />
      <div className="ios-glass-global-veil" />
      <div className="ios-glass-global-orb ios-glass-global-orb--sky" />
      <div className="ios-glass-global-orb ios-glass-global-orb--aqua" />
      <div className="ios-glass-global-orb ios-glass-global-orb--meadow" />
    </div>
  );
};

function IosGlassTopNav<T extends string>({
  profile,
  onShare,
  accentTileColor = 'blue',
  fallbackIcon,
  tabs,
  activeTab,
  onTabChange,
  rightSlot,
}: {
  profile: Profile;
  onShare: () => void;
  accentTileColor?: IosIconColor;
  fallbackIcon: React.ElementType;
  tabs: GlassNavTab<T>[];
  activeTab: T;
  onTabChange: (tab: T) => void;
  rightSlot?: React.ReactNode;
}) {
  return (
    <>
      <ProgressiveBlur edge="viewport-top" tone="neutral" className="z-20" />
      <header className="ios-glass-nav sticky top-0 z-30">
      <div className="mx-auto max-w-3xl px-4 pt-3 pb-2.5 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onTabChange(tabs[0].id)}
            className="flex min-w-0 items-center gap-2.5 text-left"
          >
            {profile.logo_url?.trim() ? (
              <GlassImg
                src={profile.logo_url}
                alt={profile.business_name}
                fallback={GLASS_BG_POSTER}
                className="h-9 w-9 shrink-0 rounded-[11px] border border-white/80 object-cover shadow-xs"
              />
            ) : (
              <IosIcon icon={fallbackIcon} color={accentTileColor} size="row" />
            )}
            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold tracking-[-0.02em] text-[#111827]">
                {profile.business_name}
              </p>
              <p className="truncate text-[12px] font-medium text-[#526784]">
                {profile.custom_texts?.tagline || profile.category}
              </p>
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-2">
            {rightSlot}
            {profile.phone && (
              <a
                href={buildTelUrl(profile)}
                onClick={() => trackGlassEvent(profile, 'call_click', 'ios_glass_nav')}
                aria-label={`Call ${profile.business_name}`}
                className="ios-glass-pill inline-flex h-[40px] w-[40px] items-center justify-center"
                style={{ height: 40 }}
              >
                <IosIcon icon={Phone} color="blue" size="compact" />
              </a>
            )}
            <button
              type="button"
              onClick={onShare}
              aria-label="Share page"
              className="ios-glass-pill inline-flex h-[40px] w-[40px] items-center justify-center"
              style={{ height: 40 }}
            >
              <IosIcon icon={Share2} color="indigo" size="compact" />
            </button>
          </div>
        </div>

        {/* Top Multi-Page Glass Segmented Bar */}
        <nav
          aria-label={`${profile.business_name} pages`}
          className="ios-glass-segmented mt-2.5 grid grid-cols-4 gap-1"
          role="tablist"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  onTabChange(tab.id);
                  if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`flex min-h-[38px] items-center justify-center gap-1 rounded-[11px] px-1 text-[11.5px] font-semibold transition-all whitespace-nowrap sm:gap-1.5 sm:px-1.5 sm:text-[12px] ${
                  active ? 'ios-glass-thumb text-[#111827]' : 'text-[#526784] hover:text-[#111827]'
                }`}
              >
                <span className="hidden sm:inline-flex">
                  <IosIcon icon={tab.icon} color={active ? tab.color : 'gray'} size="micro" />
                </span>
                <span className="truncate">{tab.label}</span>
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span className="inline-flex h-4 min-w-[16px] shrink-0 items-center justify-center rounded-full bg-[#007AFF] px-1 text-[10px] font-bold text-white tabular-nums">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
      </header>
    </>
  );
}

function IosGlassBottomTabDock<T extends string>({
  tabs,
  activeTab,
  onTabChange,
}: {
  tabs: GlassNavTab<T>[];
  activeTab: T;
  onTabChange: (tab: T) => void;
}) {
  return (
    <>
      <ProgressiveBlur edge="viewport-bottom" tone="neutral" className="sm:hidden z-20" />
      <div className="sticky bottom-3 z-30 mx-auto mt-2 w-full max-w-md px-4 sm:hidden">
        <div className="ios-glass-dock grid grid-cols-4 gap-1 rounded-[22px] p-1.5">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                onTabChange(tab.id);
                if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`relative flex flex-col items-center justify-center gap-1 rounded-[16px] py-1.5 transition-all ${
                active ? 'bg-white/95 shadow-xs' : 'hover:bg-white/45'
              }`}
            >
              <div className="relative">
                <IosIcon icon={tab.icon} color={active ? tab.color : 'gray'} size="compact" />
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span className="absolute -top-1 -right-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FF3B30] px-1 text-[9px] font-bold text-white tabular-nums">
                    {tab.badge}
                  </span>
                )}
              </div>
              <span
                className={`text-[10.5px] font-semibold tracking-tight ${
                  active ? 'text-[#111827]' : 'text-[#526784]'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
        </div>
      </div>
    </>
  );
}

const IosGlassSubmissionsHistory: React.FC<{
  heading: string;
  items: GlassSubmissionRecord[];
  emptyText: string;
}> = ({ heading, items, emptyText }) => (
  <section className="ios-glass-panel rounded-[26px] border p-5 sm:p-6">
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5">
        <IosIcon icon={CheckCircle2} color="green" size="row" />
        <div>
          <h2 className="text-[16px] font-bold tracking-[-0.01em] text-[#111827]">{heading}</h2>
          <p className="text-[12px] text-[#526784]">Live confirmation status saved for this session</p>
        </div>
      </div>
      <span className="text-[12px] font-semibold text-[#007AFF] tabular-nums">{items.length} saved</span>
    </div>

    {items.length === 0 ? (
      <div className="mt-3.5 rounded-[18px] border border-white/80 bg-white/60 p-4 text-center text-[13px] text-[#526784]">
        {emptyText}
      </div>
    ) : (
      <div className="mt-3.5 divide-y divide-[#DCE7F4]/85 overflow-hidden rounded-[18px] border border-white/85 bg-white/70">
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-semibold text-[#007AFF]">{item.ref}</span>
                <span className="text-[11px] font-semibold text-[#248A3D]">Confirmed</span>
              </div>
              <p className="mt-0.5 truncate text-[14px] font-semibold text-[#111827]">{item.title}</p>
              <p className="truncate text-[12px] text-[#526784]">
                {item.customerName} · {item.customerPhone}
              </p>
            </div>
            <div className="shrink-0 text-right tabular-nums">
              {item.amount > 0 && (
                <p className="text-[14px] font-bold text-[#111827]">{formatMoney(item.amount, item.currency)}</p>
              )}
              <p className="text-[11px] text-[#68809D]">{item.createdAt}</p>
            </div>
          </div>
        ))}
      </div>
    )}
  </section>
);

const IosGlassGalleryAndAboutPage: React.FC<{
  profile: Profile;
  links: LinkItem[];
  reviews: Review[];
  onShare: () => void;
  fallbackImg: string;
  reviewsHeading?: string;
  hoursHeading?: string;
  galleryHeading?: string;
}> = ({
  profile,
  links,
  reviews,
  onShare,
  fallbackImg,
  reviewsHeading = 'Client Reviews',
  hoursHeading = 'Hours & Location',
  galleryHeading = 'Spaces & Gallery',
}) => {
  const { entitlements } = usePlanEntitlements(profile.plan);
  const hours = profile.business_hours?.length
    ? profile.business_hours
    : [
        { days: 'Mon – Sat', hours: '9:00 AM – 8:00 PM' },
        { days: 'Sunday', hours: '10:00 AM – 5:00 PM' },
      ];
  const fullAddress = [profile.address, profile.city, profile.state].filter(Boolean).join(', ');
  const galleryImages = profile.gallery?.length ? profile.gallery : [profile.cover_url || fallbackImg, fallbackImg];

  return (
    <div className="space-y-5">
      {/* Gallery Showcase */}
      <section className="ios-glass-panel rounded-[26px] border p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <IosIcon icon={Images} color="purple" size="row" />
            <div>
              <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[#111827]">{galleryHeading}</h2>
              <p className="text-[12px] text-[#526784]">Verified photos from {profile.business_name}</p>
            </div>
          </div>
          <span className="text-[12px] font-semibold text-[#526784] tabular-nums">{galleryImages.length} photos</span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {galleryImages.slice(0, 6).map((img, idx) => (
            <div key={`${img}-${idx}`} className="aspect-4/3 overflow-hidden rounded-[18px] border border-white/85 bg-white/50">
              <GlassImg src={img} alt={`${profile.business_name} gallery ${idx + 1}`} fallback={fallbackImg} className="h-full w-full object-cover" />
            </div>
          ))}
        </div>
      </section>

      {/* Reviews */}
      {reviews.length > 0 && (
        <section className="ios-glass-panel rounded-[26px] border p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <IosIcon icon={Star} color="orange" size="row" />
              <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[#111827]">{reviewsHeading}</h2>
            </div>
            <span className="text-[13px] font-semibold text-[#111827] tabular-nums">
              {profile.stats?.rating || 4.9} / 5.0
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {reviews.slice(0, 4).map((rev, idx) => (
              <article
                key={`${rev.id}-${idx}`}
                className="rounded-[18px] border border-white/85 bg-white/70 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[14px] font-bold text-[#111827]">{rev.author_name}</p>
                  <div className="flex items-center gap-0.5 text-[#FF9500]" aria-label={`${rev.rating} out of 5 stars`}>
                    {Array.from({ length: Math.min(5, Math.max(1, Math.round(rev.rating))) }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    ))}
                  </div>
                </div>
                <p className="mt-2 text-[13.5px] leading-[1.5] text-[#3C3C43]">&ldquo;{rev.text}&rdquo;</p>
                <p className="mt-2 text-[12px] font-medium text-[#6B7280]">{rev.date}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Hours & Native Grouped Contact Rows */}
      {entitlements.canUseContactLocation && (
        <section className="ios-glass-panel rounded-[26px] border p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <IosIcon icon={MapPin} color="red" size="row" />
            <div>
              <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[#111827]">
                {profile.custom_texts?.contact_heading || hoursHeading}
              </h2>
              <p className="text-[12px] text-[#526784]">Tap any row for directions, calling, or sharing</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-[18px] border border-white/85 bg-white/70 p-4">
              <div className="mb-2.5 flex items-center gap-2">
                <IosIcon icon={Clock} color="orange" size="compact" />
                <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6B7280]">Opening Hours</p>
              </div>
              <dl className="divide-y divide-[#E5E5EA]">
                {hours.map((row, idx) => (
                  <div key={`${row.days}-${idx}`} className="flex items-center justify-between gap-2 py-2.5 text-[13.5px]">
                    <dt className="font-semibold text-[#1C1C1E]">{row.days}</dt>
                    <dd className="font-medium text-[#526784] tabular-nums">{row.hours}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="divide-y divide-[#E5E5EA] overflow-hidden rounded-[18px] border border-white/85 bg-white/70">
              {fullAddress && (
                <a
                  href={buildMapsUrl(profile)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackGlassEvent(profile, 'directions_click', 'ios_glass_footer')}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-white/90"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <IosIcon icon={Navigation} color="red" size="compact" />
                    <div className="min-w-0">
                      <p className="text-[12px] font-medium text-[#6B7280]">Address</p>
                      <p className="truncate text-[13.5px] font-semibold text-[#1C1C1E]">{fullAddress}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#C7C7CC]" aria-hidden="true" />
                </a>
              )}

              {profile.phone && (
                <a
                  href={buildTelUrl(profile)}
                  onClick={() => trackGlassEvent(profile, 'call_click', 'ios_glass_footer')}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-white/90"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <IosIcon icon={Phone} color="blue" size="compact" />
                    <div className="min-w-0">
                      <p className="text-[12px] font-medium text-[#6B7280]">Phone</p>
                      <p className="truncate text-[13.5px] font-semibold text-[#1C1C1E] tabular-nums">{profile.phone}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#C7C7CC]" aria-hidden="true" />
                </a>
              )}

              {profile.email && (
                <a
                  href={`mailto:${profile.email}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-white/90"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <IosIcon icon={Mail} color="indigo" size="compact" />
                    <div className="min-w-0">
                      <p className="text-[12px] font-medium text-[#6B7280]">Email</p>
                      <p className="truncate text-[13.5px] font-semibold text-[#1C1C1E]">{profile.email}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#C7C7CC]" aria-hidden="true" />
                </a>
              )}

              <button
                type="button"
                onClick={onShare}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-white/90"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <IosIcon icon={Share2} color="teal" size="compact" />
                  <div className="min-w-0">
                    <p className="text-[12px] font-medium text-[#6B7280]">QR &amp; Link</p>
                    <p className="truncate text-[13.5px] font-semibold text-[#1C1C1E]">Share Business Card</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#C7C7CC]" aria-hidden="true" />
              </button>
            </div>
          </div>

          {links.length > 0 && (
            <div className="mt-4 border-t border-[#E5E5EA] pt-4">
              <p className="mb-2.5 text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">Connected Links</p>
              <div className="divide-y divide-[#E5E5EA] overflow-hidden rounded-[18px] border border-white/85 bg-white/70">
                {links.slice(0, 6).map((lnk, idx) => {
                  const safeHref = toSafeHref(lnk.url);
                  if (!safeHref) return null;
                  return (
                  <a
                    key={`${lnk.id}-${idx}`}
                    href={safeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackGlassEvent(profile, 'link_click', lnk.title)}
                    className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-white/90"
                  >
                    <div className="flex items-center gap-3">
                      <IosIcon icon={Globe} color="blue" size="compact" />
                      <span className="text-[14px] font-semibold text-[#1C1C1E]">{lnk.title}</span>
                    </div>
                    <ChevronRight className="h-4 w-4 text-[#C7C7CC]" aria-hidden="true" />
                  </a>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};

/* =========================================================================
 * TEMPLATE 1: APPLE iOS GLASS — MEDICAL & DENTAL CLINIC (4-PAGE FULL-STACK)
 * ========================================================================= */

const CLINIC_SLOTS = ['09:30 AM', '11:30 AM', '02:00 PM', '04:30 PM', '06:30 PM'];
const CLINIC_DOCTORS = [
  { name: 'Dr. Aarav Mehta, MDS', role: 'Chief Dental & Implant Specialist', exp: '14 yrs' },
  { name: 'Dr. Priya Nair, MD', role: 'Preventive & Family Medicine', exp: '11 yrs' },
];

export const IosClinicGlassLayout: React.FC<IosGlassLayoutProps> = ({
  profile,
  products,
  links,
  reviews,
  onSelectProduct,
  onShare,
}) => {
  const { entitlements } = usePlanEntitlements(profile.plan);
  type ClinicPage = 'overview' | 'treatments' | 'book' | 'clinic';
  const [page, setPage] = useState<ClinicPage>('overview');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category || 'Care').filter(Boolean)));
    return ['All', ...unique.slice(0, 3)];
  }, [products]);

  const [activeDept, setActiveDept] = useState('All');
  const [careQuery, setCareQuery] = useState('');
  const [selectedTreatment, setSelectedTreatment] = useState<string>(products[0]?.name || 'General Consultation');
  const [selectedDoctor, setSelectedDoctor] = useState<string>(CLINIC_DOCTORS[0].name);
  const [selectedDate, setSelectedDate] = useState<string>('Tomorrow');
  const [selectedSlot, setSelectedSlot] = useState<string>(CLINIC_SLOTS[0]);
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [bookingRef, setBookingRef] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [appointments, setAppointments] = useState<GlassSubmissionRecord[]>([]);

  const filteredTreatments = useMemo(() => {
    const byCat = activeDept === 'All' ? products : products.filter((p) => (p.category || 'Care') === activeDept);
    const q = careQuery.trim().toLowerCase();
    if (!q) return byCat;
    return byCat.filter((p) => p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q));
  }, [activeDept, careQuery, products]);

  const highlights = profile.service_tags?.length
    ? profile.service_tags
    : ['Board-Certified Specialists', 'Same-Day Digital Reports', 'Painless Modern Care', 'Cashless & UPI Accepted'];

  const clinicTabs: GlassNavTab<ClinicPage>[] = [
    { id: 'overview', label: 'Overview', icon: Stethoscope, color: 'blue' },
    { id: 'treatments', label: 'Care', icon: HeartPulse, color: 'red' },
    { id: 'book', label: 'Book', icon: Calendar, color: 'green', badge: appointments.length },
    { id: 'clinic', label: 'Clinic', icon: MapPin, color: 'indigo' },
  ];

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim() || !patientPhone.trim()) return;
    setSubmitting(true);
    setBookingError(null);
    const ref = `APT-${Math.floor(1000 + Math.random() * 9000)}`;
    const matched = products.find((p) => p.name === selectedTreatment);
    try {
      const created = await submitFullStackRecord(
        profile,
        {
          customer_name: patientName.trim(),
          customer_phone: patientPhone.trim(),
          product_name: `${selectedTreatment} (${selectedDate} · ${selectedSlot})`,
          quantity: 1,
          total_amount: matched?.price ?? 0,
          items: matched
            ? [{ productId: matched.id, name: matched.name, price: matched.price, quantity: 1 }]
            : [],
          notes: `Appointment Ref: ${ref} · Doctor: ${selectedDoctor} · ${selectedDate} at ${selectedSlot}`,
        },
        ref,
      );
      created.currency = matched?.currency;
      setAppointments((prev) => [created, ...prev]);
      setBookingRef(ref);
    } catch (err) {
      setBookingError(
        err instanceof Error && err.message
          ? `Could not confirm appointment: ${err.message}`
          : 'Could not confirm appointment. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="ios-glass-canvas relative flex min-h-full flex-col overflow-x-clip text-[#1C1C1E]"
      style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", sans-serif' }}
    >
      <IosGlassBackdropLayer variant="sky" />

      <div className="relative z-10 flex min-h-full flex-col">
        <IosGlassTopNav
          profile={profile}
          onShare={onShare}
          accentTileColor="blue"
          fallbackIcon={Stethoscope}
          tabs={clinicTabs}
          activeTab={page}
          onTabChange={setPage}
        />

        <main className="mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 pt-5 pb-8 sm:px-6">
          {page === 'overview' && (
            <>
              <section className="ios-glass-card overflow-hidden">
                <div className="relative h-48 w-full overflow-hidden sm:h-56">
                  <GlassImg
                    src={profile.cover_url}
                    alt={profile.business_name}
                    fallback="/images/cards/clinic.webp"
                    className="h-full w-full object-cover"
                  />
                  <div className="ios-glass-photo-scrim absolute inset-0" />
                  <div className="absolute right-4 bottom-4 left-4 text-white">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D8ECFF]">
                      {profile.custom_texts?.tagline || profile.category || 'Multi-Specialty Clinic'}
                    </p>
                    <h1 className="ios-glass-hero-text mt-1 text-[26px] leading-[1.1] font-bold tracking-[-0.02em] text-white sm:text-[30px]">
                      {profile.business_name}
                    </h1>
                  </div>
                </div>

                <div className="p-5 sm:p-6">
                  <p className="text-[14px] leading-[1.45] text-[#3C3C43]">
                    {profile.bio || profile.description || 'Compassionate, evidence-based healthcare with same-day appointments and digital records.'}
                  </p>

                  <div className="mt-4 grid grid-cols-3 divide-x divide-[#E5E5EA] rounded-[18px] border border-white/85 bg-white/70 py-3 text-center">
                    <div className="px-2">
                      <p className="text-[17px] font-bold tracking-[-0.02em] text-[#111827] tabular-nums">
                        {profile.stats?.rating || 4.9}★
                      </p>
                      <p className="text-[12px] font-medium text-[#6B7280]">Patient Rating</p>
                    </div>
                    <div className="px-2">
                      <p className="text-[17px] font-bold tracking-[-0.02em] text-[#111827] tabular-nums">
                        {profile.stats?.customers || '12K+'}
                      </p>
                      <p className="text-[12px] font-medium text-[#6B7280]">Patients Cared</p>
                    </div>
                    <div className="px-2">
                      <p className="text-[17px] font-bold tracking-[-0.02em] text-[#111827] tabular-nums">
                        {profile.stats?.years || '14+'}
                      </p>
                      <p className="text-[12px] font-medium text-[#6B7280]">Years Practice</p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => setPage('book')}
                      className="ios-glass-cta flex flex-1 items-center justify-center gap-2 px-5 text-[15px] font-semibold"
                    >
                      <Calendar className="h-4 w-4 text-white" aria-hidden="true" />
                      <span>Book Appointment</span>
                      <ArrowRight className="h-4 w-4 text-white" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPage('treatments')}
                      className="ios-glass-pill flex items-center justify-center gap-2 px-5 text-[14px] font-semibold text-[#111827]"
                      style={{ height: 52 }}
                    >
                      <IosIcon icon={HeartPulse} color="red" size="compact" />
                      <span>Explore Treatments</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* Specialists Directory */}
              <section className="ios-glass-panel rounded-[26px] border p-5 sm:p-6">
                <div className="mb-3.5 flex items-center gap-2.5">
                  <IosIcon icon={Users} color="indigo" size="row" />
                  <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Lead Specialists</h2>
                </div>
                <div className="divide-y divide-[#E5E5EA] overflow-hidden rounded-[18px] border border-white/85 bg-white/72">
                  {CLINIC_DOCTORS.map((doc) => (
                    <button
                      key={doc.name}
                      type="button"
                      onClick={() => {
                        setSelectedDoctor(doc.name);
                        setPage('book');
                      }}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-white/90"
                    >
                      <div className="flex items-center gap-3">
                        <IosIcon icon={Stethoscope} color="blue" size="row" />
                        <div>
                          <p className="text-[15px] font-semibold text-[#1C1C1E]">{doc.name}</p>
                          <p className="text-[13px] text-[#6B7280]">{doc.role} · {doc.exp}</p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-[#C7C7CC]" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </section>

              {/* Clinical Standards */}
              <section className="ios-glass-band rounded-[26px] border p-5 sm:p-6">
                <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1C1C1E]">Why Patients Trust Us</h2>
                <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {highlights.slice(0, 6).map((item, idx) => (
                    <div
                      key={`${item}-${idx}`}
                      className="flex items-center gap-3 rounded-[16px] border border-white/85 bg-white/70 px-3.5 py-3"
                    >
                      <IosIcon
                        icon={idx % 2 === 0 ? ShieldCheck : Check}
                        color={idx % 3 === 0 ? 'teal' : idx % 3 === 1 ? 'blue' : 'green'}
                        size="compact"
                      />
                      <span className="text-[14px] font-medium text-[#1C1C1E]">{item}</span>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {page === 'treatments' && (
            <section className="ios-glass-panel rounded-[26px] border p-5 sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2.5">
                  <IosIcon icon={HeartPulse} color="red" size="row" />
                  <div>
                    <h2 className="text-[18px] font-bold tracking-[-0.02em] text-[#111827]">
                      {profile.custom_texts?.services_heading || 'Consultations & Treatments'}
                    </h2>
                    <p className="text-[13px] text-[#6B7280]">Tap a service for details or book your preferred slot</p>
                  </div>
                </div>
                <span className="text-[13px] font-semibold text-[#007AFF] tabular-nums">
                  {filteredTreatments.length} services
                </span>
              </div>

              <div className="mt-4 relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8E8E93]" />
                <input
                  type="search"
                  value={careQuery}
                  onChange={(e) => setCareQuery(e.target.value)}
                  placeholder="Search dental, scan, consultation..."
                  className="ios-glass-input w-full pr-4 pl-10 text-[14px]"
                />
              </div>

              {categories.length > 2 && (
                <div className="ios-glass-segmented mt-3 grid grid-flow-col gap-1" role="tablist" aria-label="Departments">
                  {categories.map((cat) => {
                    const active = activeDept === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveDept(cat)}
                        className={`min-h-[38px] truncate px-2.5 text-[12px] font-semibold transition-all ${
                          active ? 'ios-glass-thumb text-[#111827]' : 'text-[#526784] hover:text-[#111827]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="mt-4 divide-y divide-[#E5E5EA] overflow-hidden rounded-[20px] border border-white/85 bg-white/75">
                {filteredTreatments.map((item, idx) => {
                  const { finalPrice, originalPrice } = getEffectivePrice(item, entitlements.canUseDiscounts);
                  return (
                    <div
                      key={`${item.id}-${idx}`}
                      className="flex items-center justify-between gap-3 p-3.5 transition-colors hover:bg-white/90"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectProduct(item)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <GlassImg
                          src={item.image_url}
                          alt={item.name}
                          fallback="/images/cards/clinic.webp"
                          className="h-12 w-12 shrink-0 rounded-[14px] border border-white/80 object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-[15px] font-semibold text-[#1C1C1E]">{item.name}</p>
                          <p className="mt-0.5 line-clamp-1 text-[13px] text-[#6B7280]">
                            {item.description || item.category}
                          </p>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-2.5">
                        <div className="text-right tabular-nums">
                          <p className="text-[15px] font-bold text-[#111827]">{formatMoney(finalPrice, item.currency)}</p>
                          {originalPrice && (
                            <p className="text-[11px] text-[#8E8E93] line-through">
                              {formatMoney(originalPrice, item.currency)}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTreatment(item.name);
                            setPage('book');
                          }}
                          className="inline-flex min-h-[36px] items-center rounded-[11px] bg-[#007AFF] px-3 text-[13px] font-semibold text-white hover:bg-[#0066D6]"
                        >
                          Book
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {page === 'book' && (
            <>
              <section className="ios-glass-card p-5 sm:p-7">
                {bookingRef ? (
                  <div className="py-4 text-center">
                    <div className="ios-glass-squircle ios-glass-squircle--success mx-auto flex items-center justify-center text-white">
                      <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                    </div>
                    <p className="mt-4 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#248A3D]">
                      Appointment Confirmed · {bookingRef}
                    </p>
                    <h2 className="mt-1 text-[22px] font-bold tracking-[-0.02em] text-[#111827]">
                      You&apos;re on the schedule
                    </h2>
                    <p className="mx-auto mt-2 max-w-sm text-[14px] leading-[1.45] text-[#3C3C43]">
                      {selectedTreatment} with {selectedDoctor} on <strong>{selectedDate}</strong> at{' '}
                      <strong>{selectedSlot}</strong>.
                    </p>
                    <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
                      {profile.whatsapp && entitlements.canUseBookingAndWhatsappCta && (
                        <a
                          href={buildWhatsAppUrl(
                            profile,
                            `Appointment Request (${bookingRef})\nPatient: ${patientName}\nPhone: ${patientPhone}\nCare: ${selectedTreatment}\nDoctor: ${selectedDoctor}\nWhen: ${selectedDate} at ${selectedSlot}`,
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ios-glass-cta inline-flex items-center justify-center gap-2 px-6 text-[15px] font-semibold"
                        >
                          <MessageCircle className="h-4 w-4 text-white" aria-hidden="true" />
                          Confirm on WhatsApp
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setBookingRef(null);
                          setPatientName('');
                          setPatientPhone('');
                        }}
                        className="ios-glass-pill px-5 text-[14px] font-semibold text-[#111827]"
                        style={{ height: 52 }}
                      >
                        Book Another Visit
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleBookAppointment} className="space-y-4">
                    {bookingError && (
                      <div role="alert" className="rounded-xl border border-[#FF3B30]/35 bg-[#FF3B30]/10 px-3.5 py-2.5 text-[13px] font-medium text-[#B42318]">
                        {bookingError}
                      </div>
                    )}
                    <div className="flex items-center gap-3">
                      <IosIcon icon={Calendar} color="blue" size="feature" />
                      <div>
                        <h2 className="text-[19px] font-bold tracking-[-0.02em] text-[#111827]">
                          Book an Appointment
                        </h2>
                        <p className="text-[13px] text-[#6B7280]">
                          Instant booking synced with clinic records · Zero paperwork
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="clinic-care" className="mb-1.5 block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
                          Treatment
                        </label>
                        <select
                          id="clinic-care"
                          value={selectedTreatment}
                          onChange={(e) => setSelectedTreatment(e.target.value)}
                          className="ios-glass-input w-full px-3.5 text-[14px] font-medium"
                        >
                          {(products.length ? products : [{ name: 'General Consultation' }]).map((p, i) => (
                            <option key={`${p.name}-${i}`} value={p.name}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="clinic-doctor" className="mb-1.5 block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
                          Specialist
                        </label>
                        <select
                          id="clinic-doctor"
                          value={selectedDoctor}
                          onChange={(e) => setSelectedDoctor(e.target.value)}
                          className="ios-glass-input w-full px-3.5 text-[14px] font-medium"
                        >
                          {CLINIC_DOCTORS.map((d) => (
                            <option key={d.name} value={d.name}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <span className="mb-1.5 block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">Preferred Day</span>
                      <div className="grid grid-cols-3 gap-2">
                        {['Today', 'Tomorrow', 'This Weekend'].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setSelectedDate(d)}
                            className={`min-h-[40px] rounded-[12px] border text-[13px] font-semibold transition ${
                              selectedDate === d
                                ? 'border-[#007AFF] bg-[#007AFF] text-white'
                                : 'border-white/85 bg-white/70 text-[#1C1C1E]'
                            }`}
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="mb-1.5 block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">Preferred Time Slot</span>
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                        {CLINIC_SLOTS.map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setSelectedSlot(slot)}
                            className={`min-h-[40px] rounded-[12px] border text-[12px] font-semibold tabular-nums transition-all ${
                              selectedSlot === slot
                                ? 'border-[#007AFF] bg-[#007AFF] text-white'
                                : 'border-white/85 bg-white/70 text-[#1C1C1E] hover:bg-white'
                            }`}
                          >
                            {slot}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        value={patientName}
                        onChange={(e) => setPatientName(e.target.value)}
                        placeholder="Patient full name"
                        className="ios-glass-input w-full px-3.5 text-[14px]"
                      />
                      <input
                        type="tel"
                        required
                        value={patientPhone}
                        onChange={(e) => setPatientPhone(e.target.value)}
                        placeholder="Phone / WhatsApp (+91...)"
                        className="ios-glass-input w-full px-3.5 text-[14px] tabular-nums"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="ios-glass-cta flex w-full items-center justify-center gap-2 text-[15px] font-semibold"
                    >
                      <span>{submitting ? 'Confirming...' : 'Confirm Appointment'}</span>
                      <ArrowRight className="h-4 w-4 text-white" aria-hidden="true" />
                    </button>
                  </form>
                )}
              </section>

              <IosGlassSubmissionsHistory
                heading="Your Booked Visits"
                items={appointments}
                emptyText="No appointments booked yet. Complete the form above to reserve a slot."
              />
            </>
          )}

          {page === 'clinic' && (
            <IosGlassGalleryAndAboutPage
              profile={profile}
              links={links}
              reviews={reviews}
              onShare={onShare}
              fallbackImg="/images/cards/clinic.webp"
              reviewsHeading="Patient Stories"
              hoursHeading="Clinic Hours & Location"
              galleryHeading="Clinic Tour & Equipment"
            />
          )}
        </main>

        <IosGlassBottomTabDock tabs={clinicTabs} activeTab={page} onTabChange={setPage} />
        <SiteFooter profile={profile} />
      </div>
    </div>
  );
};

/* =========================================================================
 * TEMPLATE 2: APPLE iOS GLASS — LUXURY BOUTIQUE & STOREFRONT (4-PAGE FULL-STACK)
 * ========================================================================= */

export const IosBoutiqueGlassLayout: React.FC<IosGlassLayoutProps> = ({
  profile,
  products,
  links,
  reviews,
  onSelectProduct,
  onShare,
}) => {
  const { entitlements } = usePlanEntitlements(profile.plan);
  type BoutiquePage = 'home' | 'shop' | 'bag' | 'boutique';
  const [page, setPage] = useState<BoutiquePage>('home');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category || 'Collection').filter(Boolean)));
    return ['All', ...unique.slice(0, 3)];
  }, [products]);

  const [activeCategory, setActiveCategory] = useState('All');
  const [shopQuery, setShopQuery] = useState('');
  const [wishlist, setWishlist] = useState<Record<string, boolean>>({});
  const [bag, setBag] = useState<Record<string, number>>({});
  const [promoCode, setPromoCode] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [orderPlacedId, setOrderPlacedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [recentOrders, setRecentOrders] = useState<GlassSubmissionRecord[]>([]);

  const visibleProducts = useMemo(() => {
    const byCat = activeCategory === 'All' ? products : products.filter((p) => (p.category || 'Collection') === activeCategory);
    const q = shopQuery.trim().toLowerCase();
    if (!q) return byCat;
    return byCat.filter((p) => p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q));
  }, [activeCategory, shopQuery, products]);

  const bagItems = useMemo(() => {
    return Object.entries(bag)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const product = products.find((p) => p.id === id);
        if (!product) return null;
        const { finalPrice } = getEffectivePrice(product, entitlements.canUseDiscounts);
        return { product, qty, unitPrice: finalPrice };
      })
      .filter(Boolean) as Array<{ product: Product; qty: number; unitPrice: number }>;
  }, [bag, products, entitlements.canUseDiscounts]);

  const bagCount = bagItems.reduce((sum, item) => sum + item.qty, 0);
  const bagSubtotal = bagItems.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
  const discountAmount = promoApplied ? Math.round(bagSubtotal * 0.1) : 0;
  const finalTotal = Math.max(0, bagSubtotal - discountAmount);
  const currency = products[0]?.currency || '₹';

  const boutiqueTabs: GlassNavTab<BoutiquePage>[] = [
    { id: 'home', label: 'Home', icon: Sparkles, color: 'purple' },
    { id: 'shop', label: 'Shop', icon: Tag, color: 'blue' },
    { id: 'bag', label: 'Bag', icon: ShoppingBag, color: 'green', badge: bagCount },
    { id: 'boutique', label: 'Boutique', icon: MapPin, color: 'indigo' },
  ];

  const updateBag = (id: string, delta: number) => {
    setBag((prev) => {
      const next = Math.max(0, (prev[id] || 0) + delta);
      const copy = { ...prev };
      if (next === 0) delete copy[id];
      else copy[id] = next;
      return copy;
    });
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bagItems.length || !buyerName.trim() || !buyerPhone.trim()) return;
    setSubmitting(true);
    setCheckoutError(null);
    const ref = `BAG-${Math.floor(1000 + Math.random() * 9000)}`;
    try {
      const created = await submitFullStackRecord(
        profile,
        {
          customer_name: buyerName.trim(),
          customer_phone: buyerPhone.trim(),
          product_name: bagItems.map((i) => `${i.product.name} ×${i.qty}`).join(', '),
          quantity: bagCount,
          total_amount: finalTotal,
          items: bagItems.map((i) => ({
            productId: i.product.id,
            name: i.product.name,
            price: i.unitPrice,
            quantity: i.qty,
          })),
          notes: `Boutique Bag Ref: ${ref}${promoApplied ? ' · Promo GLASS10 (-10%)' : ''}${deliveryNotes ? ` · ${deliveryNotes}` : ''}`,
        },
        ref,
      );
      created.currency = currency;
      setRecentOrders((prev) => [created, ...prev]);
      setOrderPlacedId(ref);
    } catch (err) {
      setCheckoutError(
        err instanceof Error && err.message
          ? `Could not place order: ${err.message}`
          : 'Could not place order. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappSummary = useMemo(() => {
    const lines = bagItems.map(
      (i) => `• ${i.product.name} × ${i.qty} — ${formatMoney(i.unitPrice * i.qty, i.product.currency)}`,
    );
    return `Hi ${profile.business_name}, I'd like to place an order (${orderPlacedId || 'Bag'}):\n${lines.join('\n')}\nTotal: ${formatMoney(finalTotal, currency)}\nName: ${buyerName}\nPhone: ${buyerPhone}${deliveryNotes ? `\nNote: ${deliveryNotes}` : ''}`;
  }, [bagItems, finalTotal, buyerName, buyerPhone, currency, deliveryNotes, orderPlacedId, profile.business_name]);

  return (
    <div
      className="ios-glass-canvas relative flex min-h-full flex-col overflow-x-clip text-[#1C1C1E]"
      style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", sans-serif' }}
    >
      <IosGlassBackdropLayer variant="rose" />

      <div className="relative z-10 flex min-h-full flex-col">
        <IosGlassTopNav
          profile={profile}
          onShare={onShare}
          accentTileColor="purple"
          fallbackIcon={ShoppingBag}
          tabs={boutiqueTabs}
          activeTab={page}
          onTabChange={setPage}
        />

        <main className="mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 pt-5 pb-8 sm:px-6">
          {page === 'home' && (
            <>
              <section className="relative overflow-hidden rounded-[28px] border border-white/85 shadow-[0_24px_56px_-14px_rgba(15,23,42,0.22)]">
                <div className="relative h-[340px] w-full sm:h-[380px]">
                  <GlassImg
                    src={profile.cover_url}
                    alt={profile.business_name}
                    fallback="/images/cards/retail.webp"
                    className="h-full w-full object-cover"
                  />
                  <div className="ios-glass-photo-scrim absolute inset-0" />

                  <div className="ios-glass-showcase absolute right-4 bottom-4 left-4 p-5 text-white sm:right-6 sm:bottom-6 sm:left-6 sm:p-6">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D8ECFF]">
                      {profile.custom_texts?.tagline || 'Curated Season Edit'}
                    </p>
                    <h1 className="ios-glass-hero-text mt-1.5 text-[26px] leading-[1.08] font-bold tracking-[-0.02em] text-white sm:text-[32px]">
                      {profile.business_name}
                    </h1>
                    <p className="mt-2 line-clamp-2 max-w-lg text-[14px] leading-[1.45] text-white/85">
                      {profile.bio || profile.description || 'Crafted essentials, limited seasonal pieces, and direct boutique concierge delivery.'}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setPage('shop')}
                        className="ios-glass-cta inline-flex items-center justify-center gap-2 px-5 text-[15px] font-semibold"
                        style={{ height: 48 }}
                      >
                        <span>Browse Collection</span>
                        <ArrowRight className="h-4 w-4 text-white" aria-hidden="true" />
                      </button>
                      {bagCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setPage('bag')}
                          className="inline-flex h-[48px] items-center gap-2 rounded-[14px] border border-white/30 bg-white/18 px-4 text-[14px] font-semibold text-white backdrop-blur-md hover:bg-white/28"
                        >
                          <ShoppingBag className="h-4 w-4 text-white" />
                          <span>Bag ({bagCount})</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              {/* Featured Drops Preview */}
              <section className="ios-glass-panel rounded-[26px] border p-5 sm:p-6">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <IosIcon icon={Sparkles} color="purple" size="row" />
                    <div>
                      <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#111827]">Trending Drops</h2>
                      <p className="text-[12px] text-[#6B7280]">Handpicked bestsellers from this week</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPage('shop')}
                    className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#007AFF]"
                  >
                    See All
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {products.slice(0, 4).map((item, idx) => {
                    const { finalPrice } = getEffectivePrice(item, entitlements.canUseDiscounts);
                    return (
                      <div key={`${item.id}-${idx}`} className="overflow-hidden rounded-[20px] border border-white/85 bg-white/75 p-2.5">
                        <button type="button" onClick={() => onSelectProduct(item)} className="w-full text-left">
                          <div className="aspect-square overflow-hidden rounded-[14px] bg-white/50">
                            <GlassImg src={item.image_url} alt={item.name} fallback="/images/cards/retail.webp" className="h-full w-full object-cover" />
                          </div>
                          <p className="mt-2 truncate text-[14px] font-semibold text-[#111827]">{item.name}</p>
                        </button>
                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <span className="text-[14px] font-bold text-[#111827] tabular-nums">
                            {formatMoney(finalPrice, item.currency)}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateBag(item.id, 1)}
                            className="inline-flex h-8 items-center gap-1 rounded-[10px] bg-[#007AFF] px-2.5 text-[12px] font-semibold text-white"
                          >
                            <Plus className="h-3.5 w-3.5 text-white" />
                            {bag[item.id] ? `${bag[item.id]}` : 'Add'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Store Perks */}
              <section className="ios-glass-band rounded-[26px] border p-5 sm:p-6">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {(profile.service_tags?.length
                    ? profile.service_tags.slice(0, 3)
                    : ['Same-Day Local Dispatch', 'Complimentary Gift Wrap', 'Easy 7-Day Exchanges']
                  ).map((perk, idx) => (
                    <div
                      key={`${perk}-${idx}`}
                      className="flex items-center gap-3 rounded-[18px] border border-white/85 bg-white/72 p-3.5"
                    >
                      <IosIcon
                        icon={idx === 0 ? Sparkles : idx === 1 ? ShieldCheck : Award}
                        color={idx === 0 ? 'purple' : idx === 1 ? 'blue' : 'green'}
                        size="row"
                      />
                      <p className="text-[13.5px] font-semibold text-[#1C1C1E]">{perk}</p>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {page === 'shop' && (
            <section className="ios-glass-panel rounded-[26px] border p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <IosIcon icon={Tag} color="blue" size="row" />
                  <div>
                    <h2 className="text-[18px] font-bold tracking-[-0.02em] text-[#111827]">
                      {profile.custom_texts?.services_heading || 'Curated Catalog'}
                    </h2>
                    <p className="text-[12px] text-[#6B7280]">{visibleProducts.length} pieces available</p>
                  </div>
                </div>
                {bagCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setPage('bag')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[11px] bg-[#34C759] px-3 text-[12px] font-semibold text-white tabular-nums"
                  >
                    <ShoppingBag className="h-3.5 w-3.5 text-white" />
                    Checkout ({bagCount})
                  </button>
                )}
              </div>

              <div className="mt-4 relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8E8E93]" />
                <input
                  type="search"
                  value={shopQuery}
                  onChange={(e) => setShopQuery(e.target.value)}
                  placeholder="Search products, gifts, collections..."
                  className="ios-glass-input w-full pr-4 pl-10 text-[14px]"
                />
              </div>

              {categories.length > 2 && (
                <div className="ios-glass-segmented mt-3 grid grid-flow-col gap-1" role="tablist" aria-label="Categories">
                  {categories.map((cat) => {
                    const active = activeCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveCategory(cat)}
                        className={`min-h-[38px] truncate px-2 text-[12px] font-semibold transition-all ${
                          active ? 'ios-glass-thumb text-[#111827]' : 'text-[#526784] hover:text-[#111827]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4">
                {visibleProducts.map((product, idx) => {
                  const { finalPrice, originalPrice, savingsPct } = getEffectivePrice(
                    product,
                    entitlements.canUseDiscounts,
                  );
                  const qtyInBag = bag[product.id] || 0;
                  const saved = Boolean(wishlist[product.id]);
                  return (
                    <article
                      key={`${product.id}-${idx}`}
                      className="flex flex-col overflow-hidden rounded-[22px] border border-white/85 bg-white/75 shadow-[0_12px_28px_-14px_rgba(15,35,66,0.16)]"
                    >
                      <div className="relative aspect-square w-full overflow-hidden bg-white/40">
                        <button type="button" onClick={() => onSelectProduct(product)} className="h-full w-full text-left">
                          <GlassImg
                            src={product.image_url}
                            alt={product.name}
                            fallback="/images/cards/retail.webp"
                            className="h-full w-full object-cover"
                          />
                        </button>
                        {savingsPct && (
                          <span className="absolute top-2.5 left-2.5 rounded-lg bg-[#007AFF] px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
                            -{savingsPct}%
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setWishlist((w) => ({ ...w, [product.id]: !w[product.id] }))}
                          aria-label={saved ? 'Remove from saved' : 'Save item'}
                          className="absolute top-2.5 right-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#1C1C1E] shadow-xs"
                        >
                          <Heart className={`h-4 w-4 ${saved ? 'fill-[#FF3B30] text-[#FF3B30]' : 'text-[#8E8E93]'}`} />
                        </button>
                      </div>

                      <div className="flex flex-1 flex-col p-3.5">
                        <button type="button" onClick={() => onSelectProduct(product)} className="text-left">
                          <p className="text-[11px] font-medium text-[#6B7280]">{product.category || 'Boutique'}</p>
                          <h3 className="mt-0.5 line-clamp-1 text-[14.5px] font-semibold text-[#111827]">{product.name}</h3>
                        </button>

                        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                          <div className="tabular-nums">
                            <p className="text-[15px] font-bold text-[#111827]">
                              {formatMoney(finalPrice, product.currency)}
                            </p>
                            {originalPrice && (
                              <p className="text-[11px] text-[#8E8E93] line-through">
                                {formatMoney(originalPrice, product.currency)}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => updateBag(product.id, 1)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-[11px] bg-[#007AFF] px-3 text-[12px] font-semibold text-white transition active:scale-95"
                          >
                            <Plus className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                            <span>{qtyInBag > 0 ? `(${qtyInBag})` : 'Add'}</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {page === 'bag' && (
            <>
              <section className="ios-glass-card p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <IosIcon icon={ShoppingBag} color="green" size="row" />
                    <div>
                      <h2 className="text-[18px] font-bold tracking-[-0.02em] text-[#111827]">Your Shopping Bag</h2>
                      <p className="text-[12px] text-[#6B7280] tabular-nums">
                        {bagCount} {bagCount === 1 ? 'item' : 'items'} · {formatMoney(finalTotal, currency)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPage('shop')}
                    className="text-[13px] font-semibold text-[#007AFF]"
                  >
                    + Add Items
                  </button>
                </div>

                {orderPlacedId ? (
                  <div className="mt-4 rounded-[20px] border border-white/85 bg-white/75 p-5 text-center">
                    <div className="ios-glass-squircle ios-glass-squircle--success mx-auto flex items-center justify-center text-white">
                      <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                    </div>
                    <p className="mt-3 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#248A3D]">
                      Order Reserved · {orderPlacedId}
                    </p>
                    <p className="mt-1 text-[14px] text-[#3C3C43]">
                      Total {formatMoney(finalTotal, currency)} · Saved to merchant orders.
                    </p>
                    <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
                      {profile.whatsapp && entitlements.canUseBookingAndWhatsappCta && (
                        <a
                          href={buildWhatsAppUrl(profile, whatsappSummary)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ios-glass-cta inline-flex items-center justify-center gap-2 px-5 text-[14px] font-semibold"
                        >
                          <MessageCircle className="h-4 w-4 text-white" aria-hidden="true" />
                          Send Order on WhatsApp
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setBag({});
                          setOrderPlacedId(null);
                          setPromoApplied(false);
                          setPromoCode('');
                          setPage('shop');
                        }}
                        className="ios-glass-pill px-4 text-[13px] font-semibold text-[#111827]"
                        style={{ height: 52 }}
                      >
                        Continue Shopping
                      </button>
                    </div>
                  </div>
                ) : bagItems.length === 0 ? (
                  <div className="mt-4 rounded-[20px] border border-white/85 bg-white/65 p-6 text-center">
                    <p className="text-[14px] text-[#526784]">Your shopping bag is currently empty.</p>
                    <button
                      type="button"
                      onClick={() => setPage('shop')}
                      className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#007AFF] px-4 text-[13px] font-semibold text-white"
                    >
                      Explore Catalog
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleCheckout} className="mt-4 space-y-3.5">
                    {checkoutError && (
                      <div role="alert" className="rounded-xl border border-[#FF3B30]/35 bg-[#FF3B30]/10 px-3.5 py-2.5 text-[13px] font-medium text-[#B42318]">
                        {checkoutError}
                      </div>
                    )}
                    <div className="divide-y divide-[#E5E5EA] rounded-[18px] border border-white/85 bg-white/75 px-3.5">
                      {bagItems.map(({ product, qty, unitPrice }) => (
                        <div key={product.id} className="flex items-center justify-between gap-2 py-3">
                          <div className="min-w-0">
                            <p className="truncate text-[14px] font-semibold text-[#111827]">{product.name}</p>
                            <p className="text-[12px] text-[#6B7280] tabular-nums">
                              {formatMoney(unitPrice, product.currency)} each
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateBag(product.id, -1)}
                              aria-label={`Decrease quantity of ${product.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5EA] bg-white text-[#111827]"
                            >
                              {qty === 1 ? <Trash2 className="h-3.5 w-3.5 text-[#FF3B30]" /> : <Minus className="h-3.5 w-3.5" />}
                            </button>
                            <span className="w-6 text-center text-[13px] font-bold tabular-nums">{qty}</span>
                            <button
                              type="button"
                              onClick={() => updateBag(product.id, 1)}
                              aria-label={`Increase quantity of ${product.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5EA] bg-white text-[#111827]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Promo Code Row */}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                        placeholder="Promo code (try GLASS10)"
                        className="ios-glass-input flex-1 px-3.5 text-[13px] font-mono uppercase"
                      />
                      <button
                        type="button"
                        onClick={() => setPromoApplied(promoCode.trim() === 'GLASS10')}
                        className="ios-glass-pill px-4 text-[13px] font-semibold text-[#007AFF]"
                        style={{ height: 50 }}
                      >
                        {promoApplied ? 'Applied -10%' : 'Apply'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        value={buyerName}
                        onChange={(e) => setBuyerName(e.target.value)}
                        placeholder="Your full name"
                        className="ios-glass-input w-full px-3.5 text-[14px]"
                      />
                      <input
                        type="tel"
                        required
                        value={buyerPhone}
                        onChange={(e) => setBuyerPhone(e.target.value)}
                        placeholder="Phone / WhatsApp"
                        className="ios-glass-input w-full px-3.5 text-[14px] tabular-nums"
                      />
                    </div>
                    <input
                      type="text"
                      value={deliveryNotes}
                      onChange={(e) => setDeliveryNotes(e.target.value)}
                      placeholder="Delivery address or pickup preference (optional)"
                      className="ios-glass-input w-full px-3.5 text-[14px]"
                    />

                    <button
                      type="submit"
                      disabled={submitting}
                      className="ios-glass-cta flex w-full items-center justify-center gap-2 text-[15px] font-semibold tabular-nums"
                    >
                      <span>{submitting ? 'Submitting...' : `Place Order · ${formatMoney(finalTotal, currency)}`}</span>
                      <ArrowRight className="h-4 w-4 text-white" aria-hidden="true" />
                    </button>
                  </form>
                )}
              </section>

              <IosGlassSubmissionsHistory
                heading="Recent Orders"
                items={recentOrders}
                emptyText="No orders submitted yet. Add items from Shop and confirm here."
              />
            </>
          )}

          {page === 'boutique' && (
            <IosGlassGalleryAndAboutPage
              profile={profile}
              links={links}
              reviews={reviews}
              onShare={onShare}
              fallbackImg="/images/cards/retail.webp"
              reviewsHeading="Shopper Reviews"
              hoursHeading="Boutique Hours & Visit"
              galleryHeading="Lookbook & Storefront"
            />
          )}
        </main>

        <IosGlassBottomTabDock tabs={boutiqueTabs} activeTab={page} onTabChange={setPage} />
        <SiteFooter profile={profile} />
      </div>
    </div>
  );
};

/* =========================================================================
 * TEMPLATE 3: APPLE iOS GLASS — LUXURY REAL ESTATE & RESIDENCES (4-PAGE FULL-STACK)
 * ========================================================================= */

export const IosEstateGlassLayout: React.FC<IosGlassLayoutProps> = ({
  profile,
  products,
  links,
  reviews,
  onSelectProduct,
  onShare,
}) => {
  const { entitlements } = usePlanEntitlements(profile.plan);
  type EstatePage = 'showcase' | 'listings' | 'tour' | 'advisory';
  const [page, setPage] = useState<EstatePage>('showcase');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category || 'Residences').filter(Boolean)));
    return ['All', ...unique.slice(0, 3)];
  }, [products]);

  const [activeType, setActiveType] = useState('All');
  const [calcPrice, setCalcPrice] = useState<number>(products[0]?.price || 8500000);
  const [downPct, setDownPct] = useState<number>(20);
  const [tenureYears, setTenureYears] = useState<number>(20);
  const [visitProperty, setVisitProperty] = useState<string>(products[0]?.name || 'Featured Residence');
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitDay, setVisitDay] = useState('This Weekend');
  const [visitConfirmed, setVisitConfirmed] = useState<string | null>(null);
  const [visitError, setVisitError] = useState<string | null>(null);
  const [scheduledTours, setScheduledTours] = useState<GlassSubmissionRecord[]>([]);

  const filteredListings = useMemo(
    () => (activeType === 'All' ? products : products.filter((p) => (p.category || 'Residences') === activeType)),
    [activeType, products],
  );

  const currency = products[0]?.currency || '₹';

  const emiStats = useMemo(() => {
    const principal = Math.max(0, calcPrice * (1 - downPct / 100));
    const monthlyRate = 8.5 / 12 / 100;
    const months = tenureYears * 12;
    const factor = Math.pow(1 + monthlyRate, months);
    const emi = months > 0 ? Math.round((principal * monthlyRate * factor) / (factor - 1)) : 0;
    return {
      principal: Math.round(principal),
      downPayment: Math.round(calcPrice - principal),
      emi,
    };
  }, [calcPrice, downPct, tenureYears]);

  const estateTabs: GlassNavTab<EstatePage>[] = [
    { id: 'showcase', label: 'Showcase', icon: Home, color: 'blue' },
    { id: 'listings', label: 'Listings', icon: Building2, color: 'indigo' },
    { id: 'tour', label: 'EMI & Tour', icon: Calculator, color: 'teal', badge: scheduledTours.length },
    { id: 'advisory', label: 'Advisory', icon: MapPin, color: 'orange' },
  ];

  const handleScheduleVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitorName.trim() || !visitorPhone.trim()) return;
    setVisitError(null);
    const ref = `TOUR-${Math.floor(1000 + Math.random() * 9000)}`;
    try {
      const created = await submitFullStackRecord(
        profile,
        {
          customer_name: visitorName.trim(),
          customer_phone: visitorPhone.trim(),
          product_name: `Private Tour: ${visitProperty}`,
          quantity: 1,
          total_amount: 0,
          notes: `Tour Ref: ${ref} · Preferred: ${visitDay} · Est. EMI ${formatMoney(emiStats.emi, currency)}/mo`,
        },
        ref,
      );
      setScheduledTours((prev) => [created, ...prev]);
      setVisitConfirmed(ref);
    } catch (err) {
      setVisitError(
        err instanceof Error && err.message
          ? `Could not schedule visit: ${err.message}`
          : 'Could not schedule visit. Please try again.',
      );
    }
  };

  return (
    <div
      className="ios-glass-canvas relative flex min-h-full flex-col overflow-x-clip text-[#1C1C1E]"
      style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", sans-serif' }}
    >
      <IosGlassBackdropLayer variant="slate" />

      <div className="relative z-10 flex min-h-full flex-col">
        <IosGlassTopNav
          profile={profile}
          onShare={onShare}
          accentTileColor="indigo"
          fallbackIcon={Building2}
          tabs={estateTabs}
          activeTab={page}
          onTabChange={setPage}
        />

        <main className="mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 pt-5 pb-8 sm:px-6">
          {page === 'showcase' && (
            <>
              <section className="relative">
                <div className="relative h-56 w-full overflow-hidden rounded-[28px] border border-white/80 shadow-[0_20px_48px_-14px_rgba(15,35,66,0.22)] sm:h-64">
                  <GlassImg
                    src={profile.cover_url}
                    alt={profile.business_name}
                    fallback="/images/cards/estate.webp"
                    className="h-full w-full object-cover"
                  />
                  <div className="ios-glass-photo-scrim absolute inset-0" />
                </div>

                <div className="ios-glass-card relative z-10 mx-2 -mt-12 p-5 sm:mx-4 sm:p-6">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#007AFF]">
                    {profile.custom_texts?.tagline || 'Private Luxury Brokerage'}
                  </p>
                  <h1 className="mt-1 text-[26px] leading-[1.1] font-bold tracking-[-0.02em] text-[#111827] sm:text-[30px]">
                    {profile.business_name}
                  </h1>
                  <p className="mt-2 text-[14px] leading-[1.45] text-[#3C3C43]">
                    {profile.bio || profile.description || 'Verified luxury residences, commercial suites, and private architectural advisory.'}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E5E5EA] pt-3.5 text-[13px] font-semibold text-[#111827] tabular-nums">
                    <span>{profile.stats?.customers || '380+'} Closings</span>
                    <span className="text-[#C7C7CC]">·</span>
                    <span>{profile.stats?.rating || 4.9}★ Verified Advisory</span>
                    <span className="text-[#C7C7CC]">·</span>
                    <span>{profile.stats?.years || '11+'} Years Market Trust</span>
                  </div>

                  <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => setPage('listings')}
                      className="ios-glass-cta flex flex-1 items-center justify-center gap-2 px-5 text-[15px] font-semibold"
                    >
                      <Building2 className="h-4 w-4 text-white" aria-hidden="true" />
                      <span>View Properties</span>
                      <ArrowRight className="h-4 w-4 text-white" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPage('tour')}
                      className="ios-glass-pill flex items-center justify-center gap-2 px-5 text-[14px] font-semibold text-[#111827]"
                      style={{ height: 52 }}
                    >
                      <IosIcon icon={Calculator} color="teal" size="compact" />
                      <span>EMI &amp; Tour</span>
                    </button>
                  </div>
                </div>
              </section>

              <section className="ios-glass-band rounded-[26px] border p-5 sm:p-6">
                <div className="mb-3 flex items-center gap-2.5">
                  <IosIcon icon={ShieldCheck} color="green" size="row" />
                  <h2 className="text-[16px] font-semibold text-[#111827]">Advisory Standards</h2>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {(profile.service_tags?.length
                    ? profile.service_tags
                    : ['100% RERA-Verified Titles', 'Zero Brokerage on New Launches', 'Bank Loan Assistance', 'Private Chauffeur Viewings']
                  )
                    .slice(0, 4)
                    .map((tag, idx) => (
                      <div key={`${tag}-${idx}`} className="flex items-center gap-3 rounded-[16px] border border-white/85 bg-white/75 p-3">
                        <IosIcon icon={Check} color={idx % 2 === 0 ? 'blue' : 'green'} size="compact" />
                        <span className="text-[14px] font-medium text-[#1C1C1E]">{tag}</span>
                      </div>
                    ))}
                </div>
              </section>
            </>
          )}

          {page === 'listings' && (
            <section className="ios-glass-panel rounded-[26px] border p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <IosIcon icon={Building2} color="blue" size="row" />
                  <div>
                    <h2 className="text-[18px] font-bold tracking-[-0.02em] text-[#111827]">
                      {profile.custom_texts?.services_heading || 'Featured Properties'}
                    </h2>
                    <p className="text-[12px] text-[#6B7280]">RERA-verified inventory · Direct owner pricing</p>
                  </div>
                </div>
                <span className="text-[13px] font-semibold text-[#007AFF] tabular-nums">{filteredListings.length} listings</span>
              </div>

              {categories.length > 2 && (
                <div className="ios-glass-segmented mt-4 grid grid-flow-col gap-1" role="tablist" aria-label="Property Types">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={activeType === cat}
                      onClick={() => setActiveType(cat)}
                      className={`min-h-[38px] truncate px-2 text-[12px] font-semibold transition-all ${
                        activeType === cat ? 'ios-glass-thumb text-[#111827]' : 'text-[#526784] hover:text-[#111827]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-4 space-y-3.5">
                {filteredListings.map((item, idx) => {
                  const { finalPrice } = getEffectivePrice(item, entitlements.canUseDiscounts);
                  return (
                    <article
                      key={`${item.id}-${idx}`}
                      className="overflow-hidden rounded-[22px] border border-white/85 bg-white/75 shadow-[0_12px_28px_-14px_rgba(15,35,66,0.16)] sm:grid sm:grid-cols-12"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectProduct(item)}
                        className="relative h-44 w-full overflow-hidden sm:col-span-5 sm:h-full"
                      >
                        <GlassImg
                          src={item.image_url}
                          alt={item.name}
                          fallback="/images/cards/estate.webp"
                          className="h-full w-full object-cover"
                        />
                      </button>

                      <div className="flex flex-col justify-between p-4 sm:col-span-7">
                        <div>
                          <p className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#007AFF]">
                            {item.category || 'Residence'}
                          </p>
                          <button
                            type="button"
                            onClick={() => onSelectProduct(item)}
                            className="mt-1 text-left text-[16px] font-bold tracking-[-0.01em] text-[#111827] hover:text-[#007AFF]"
                          >
                            {item.name}
                          </button>
                          {item.description && (
                            <p className="mt-1 text-[13.5px] leading-[1.45] text-[#526784]">{item.description}</p>
                          )}
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E5EA] pt-3">
                          <p className="text-[18px] font-bold tracking-[-0.02em] text-[#111827] tabular-nums">
                            {formatMoney(finalPrice, item.currency)}
                          </p>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setCalcPrice(finalPrice);
                                setPage('tour');
                              }}
                              className="inline-flex min-h-[36px] items-center rounded-[10px] border border-[#E5E5EA] bg-white px-2.5 text-[12px] font-semibold text-[#111827]"
                            >
                              EMI
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setVisitProperty(item.name);
                                setPage('tour');
                              }}
                              className="inline-flex min-h-[36px] items-center rounded-[10px] bg-[#007AFF] px-3 text-[12px] font-semibold text-white"
                            >
                              Book Tour
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {page === 'tour' && (
            <>
              <section className="ios-glass-card p-5 sm:p-6">
                <div className="flex items-center gap-3">
                  <IosIcon icon={Calculator} color="teal" size="feature" />
                  <div>
                    <h2 className="text-[17px] font-bold tracking-[-0.01em] text-[#111827]">Monthly Payment Estimator</h2>
                    <p className="text-[12px] text-[#6B7280]">Estimated at 8.5% p.a. indicative home loan rate</p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-3">
                    <div>
                      <label htmlFor="estate-price-select" className="mb-1 block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">
                        Property Value
                      </label>
                      <select
                        id="estate-price-select"
                        value={calcPrice}
                        onChange={(e) => setCalcPrice(Number(e.target.value))}
                        className="ios-glass-input w-full px-3.5 text-[14px] font-semibold tabular-nums"
                      >
                        {Array.from(new Set([...products.map((p) => p.price), 4500000, 8500000, 15000000]))
                          .sort((a, b) => a - b)
                          .map((val) => (
                            <option key={val} value={val}>
                              {formatMoney(val, currency)}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div>
                      <span className="mb-1 block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">Down Payment</span>
                      <div className="grid grid-cols-3 gap-2">
                        {[10, 20, 30].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setDownPct(pct)}
                            className={`min-h-[40px] rounded-[12px] border text-[13px] font-semibold tabular-nums ${
                              downPct === pct
                                ? 'border-[#007AFF] bg-[#007AFF] text-white'
                                : 'border-white/85 bg-white/70 text-[#111827]'
                            }`}
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="mb-1 block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">Loan Tenure</span>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[10, 15, 20, 30].map((yr) => (
                          <button
                            key={yr}
                            type="button"
                            onClick={() => setTenureYears(yr)}
                            className={`min-h-[40px] rounded-[12px] border text-[12px] font-semibold tabular-nums ${
                              tenureYears === yr
                                ? 'border-[#007AFF] bg-[#007AFF] text-white'
                                : 'border-white/85 bg-white/70 text-[#111827]'
                            }`}
                          >
                            {yr}y
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between rounded-[22px] border border-white/85 bg-white/75 p-5 tabular-nums">
                    <div>
                      <p className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#007AFF]">Estimated Monthly EMI</p>
                      <p className="mt-2 text-[32px] leading-none font-bold tracking-[-0.03em] text-[#111827]">
                        {formatMoney(emiStats.emi, currency)}
                        <span className="text-[14px] font-medium text-[#6B7280]">/mo</span>
                      </p>
                    </div>

                    <dl className="mt-4 space-y-2 border-t border-[#E5E5EA] pt-3 text-[13px]">
                      <div className="flex justify-between">
                        <dt className="text-[#6B7280]">Down Payment ({downPct}%)</dt>
                        <dd className="font-semibold text-[#111827]">{formatMoney(emiStats.downPayment, currency)}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-[#6B7280]">Loan Principal</dt>
                        <dd className="font-semibold text-[#111827]">{formatMoney(emiStats.principal, currency)}</dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </section>

              <section className="ios-glass-panel rounded-[26px] border p-5 sm:p-6">
                {visitConfirmed ? (
                  <div className="py-3 text-center">
                    <div className="ios-glass-squircle ios-glass-squircle--success mx-auto flex items-center justify-center text-white">
                      <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                    </div>
                    <p className="mt-3 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#248A3D]">
                      Private Viewing Confirmed · {visitConfirmed}
                    </p>
                    <p className="mt-1 text-[14px] text-[#3C3C43]">
                      Advisor assigned for {visitProperty} ({visitDay}).
                    </p>
                    <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
                      {profile.whatsapp && entitlements.canUseBookingAndWhatsappCta && (
                        <a
                          href={buildWhatsAppUrl(
                            profile,
                            `Private Tour Request (${visitConfirmed})\nProperty: ${visitProperty}\nPreferred: ${visitDay}\nName: ${visitorName}\nPhone: ${visitorPhone}`,
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ios-glass-cta inline-flex items-center justify-center gap-2 px-5 text-[14px] font-semibold"
                        >
                          <MessageCircle className="h-4 w-4 text-white" aria-hidden="true" />
                          Message Advisor on WhatsApp
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setVisitConfirmed(null)}
                        className="ios-glass-pill px-4 text-[13px] font-semibold text-[#111827]"
                        style={{ height: 52 }}
                      >
                        Book Another Tour
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleScheduleVisit} className="space-y-3.5">
                    {visitError && (
                      <div role="alert" className="rounded-xl border border-[#FF3B30]/35 bg-[#FF3B30]/10 px-3.5 py-2.5 text-[13px] font-medium text-[#B42318]">
                        {visitError}
                      </div>
                    )}
                    <div className="flex items-center gap-3">
                      <IosIcon icon={Home} color="blue" size="row" />
                      <h2 className="text-[17px] font-bold tracking-[-0.01em] text-[#111827]">Schedule a Private Site Visit</h2>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <select
                        value={visitProperty}
                        onChange={(e) => setVisitProperty(e.target.value)}
                        className="ios-glass-input w-full px-3.5 text-[14px]"
                      >
                        {(products.length ? products : [{ name: 'Featured Residence' }]).map((p, i) => (
                          <option key={`${p.name}-${i}`} value={p.name}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={visitDay}
                        onChange={(e) => setVisitDay(e.target.value)}
                        className="ios-glass-input w-full px-3.5 text-[14px]"
                      >
                        <option value="Tomorrow Morning">Tomorrow Morning</option>
                        <option value="This Weekend">This Weekend</option>
                        <option value="Virtual Video Tour">Virtual Video Tour</option>
                      </select>
                      <input
                        type="text"
                        required
                        value={visitorName}
                        onChange={(e) => setVisitorName(e.target.value)}
                        placeholder="Your full name"
                        className="ios-glass-input w-full px-3.5 text-[14px]"
                      />
                      <input
                        type="tel"
                        required
                        value={visitorPhone}
                        onChange={(e) => setVisitorPhone(e.target.value)}
                        placeholder="Phone / WhatsApp"
                        className="ios-glass-input w-full px-3.5 text-[14px] tabular-nums"
                      />
                    </div>
                    <button
                      type="submit"
                      className="ios-glass-cta flex w-full items-center justify-center gap-2 text-[15px] font-semibold"
                    >
                      <span>Request Private Viewing</span>
                      <ArrowRight className="h-4 w-4 text-white" aria-hidden="true" />
                    </button>
                  </form>
                )}
              </section>

              <IosGlassSubmissionsHistory
                heading="Scheduled Property Tours"
                items={scheduledTours}
                emptyText="No tours scheduled yet. Choose a property and preferred slot above."
              />
            </>
          )}

          {page === 'advisory' && (
            <IosGlassGalleryAndAboutPage
              profile={profile}
              links={links}
              reviews={reviews}
              onShare={onShare}
              fallbackImg="/images/cards/estate.webp"
              reviewsHeading="Homeowner Testimonials"
              hoursHeading="Experience Center & Hours"
              galleryHeading="Architectural Showcase"
            />
          )}
        </main>

        <IosGlassBottomTabDock tabs={estateTabs} activeTab={page} onTabChange={setPage} />
        <SiteFooter profile={profile} />
      </div>
    </div>
  );
};

/* =========================================================================
 * TEMPLATE 4: APPLE iOS GLASS — DIGITAL PRODUCT & STUDIO (4-PAGE FULL-STACK)
 * ========================================================================= */

const STUDIO_SCOPES = ['Web App', 'Brand & UI', 'iOS / Mobile', 'Growth Retainer'];
const STUDIO_BUDGETS = ['₹25K – ₹75K', '₹75K – ₹2L', '₹2L+ Enterprise'];

export const IosStudioGlassLayout: React.FC<IosGlassLayoutProps> = ({
  profile,
  products,
  links,
  reviews,
  onSelectProduct,
  onShare,
}) => {
  const { entitlements } = usePlanEntitlements(profile.plan);
  type StudioPage = 'studio' | 'services' | 'brief' | 'contact';
  const [page, setPage] = useState<StudioPage>('studio');

  const [selectedScope, setSelectedScope] = useState(STUDIO_SCOPES[0]);
  const [selectedBudget, setSelectedBudget] = useState(STUDIO_BUDGETS[1]);
  const [clientName, setClientName] = useState('');
  const [clientContact, setClientContact] = useState('');
  const [projectBrief, setProjectBrief] = useState('');
  const [briefRef, setBriefRef] = useState<string | null>(null);
  const [briefError, setBriefError] = useState<string | null>(null);
  const [submittedBriefs, setSubmittedBriefs] = useState<GlassSubmissionRecord[]>([]);

  const caseStudies = useMemo(() => {
    const gallery = profile.gallery?.length
      ? profile.gallery
      : ['/images/cards/office.webp', '/images/cards/techmart.webp', '/images/cards/portfolio.webp'];
    return [
      {
        num: '01',
        title: 'FinFlow Mobile Banking Redesign',
        outcome: '+148% onboarding completion in 60 days',
        image: gallery[0] || '/images/cards/office.webp',
      },
      {
        num: '02',
        title: 'Kova Commerce Design System',
        outcome: '3.2x faster feature shipping across 4 teams',
        image: gallery[1] || '/images/cards/techmart.webp',
      },
      {
        num: '03',
        title: 'Northstar AI Analytics Platform',
        outcome: '42,000+ active monthly teams launched',
        image: gallery[2] || '/images/cards/portfolio.webp',
      },
    ];
  }, [profile.gallery]);

  const studioTabs: GlassNavTab<StudioPage>[] = [
    { id: 'studio', label: 'Studio', icon: Code2, color: 'indigo' },
    { id: 'services', label: 'Services', icon: Layers, color: 'blue' },
    { id: 'brief', label: 'Projects', icon: Briefcase, color: 'green', badge: submittedBriefs.length },
    { id: 'contact', label: 'Contact', icon: MapPin, color: 'orange' },
  ];

  const handleSubmitBrief = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !clientContact.trim()) return;
    setBriefError(null);
    const ref = `PRJ-${Math.floor(1000 + Math.random() * 9000)}`;
    try {
      const created = await submitFullStackRecord(
        profile,
        {
          customer_name: clientName.trim(),
          customer_phone: clientContact.trim(),
          product_name: `${selectedScope} (${selectedBudget})`,
          quantity: 1,
          total_amount: 0,
          notes: `Project Ref: ${ref} · Brief: ${projectBrief || 'Discovery call requested'}`,
        },
        ref,
      );
      setSubmittedBriefs((prev) => [created, ...prev]);
      setBriefRef(ref);
    } catch (err) {
      setBriefError(
        err instanceof Error && err.message
          ? `Could not submit brief: ${err.message}`
          : 'Could not submit brief. Please try again.',
      );
    }
  };

  return (
    <div
      className="ios-glass-canvas relative flex min-h-full flex-col overflow-x-clip text-[#1C1C1E]"
      style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", sans-serif' }}
    >
      <IosGlassBackdropLayer variant="midnight" />

      <div className="relative z-10 flex min-h-full flex-col">
        <IosGlassTopNav
          profile={profile}
          onShare={onShare}
          accentTileColor="indigo"
          fallbackIcon={Code2}
          tabs={studioTabs}
          activeTab={page}
          onTabChange={setPage}
        />

        <main className="mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 pt-5 pb-8 sm:px-6">
          {page === 'studio' && (
            <>
              <section className="relative overflow-hidden rounded-[28px] border border-white/60 shadow-[0_24px_56px_-14px_rgba(8,18,36,0.38)]">
                <div className="absolute inset-0">
                  <GlassImg
                    src={profile.cover_url}
                    alt={profile.business_name}
                    fallback="/images/cards/office.webp"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-[#0A1830]/72" />
                </div>

                <div className="ios-glass-showcase relative z-10 m-3 p-5 text-white sm:m-4 sm:p-7">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#64D2FF]">
                    {profile.custom_texts?.tagline || 'Digital Product & Design Studio'}
                  </p>
                  <h1 className="ios-glass-hero-text mt-2 text-[28px] leading-[1.06] font-bold tracking-[-0.03em] sm:text-[36px]">
                    {profile.business_name}
                  </h1>
                  <p className="mt-3 max-w-xl text-[14px] leading-[1.55] text-white/85 sm:text-[15px]">
                    {profile.bio || profile.description || 'We design and engineer flagship websites, mobile apps, and conversion systems for ambitious brands.'}
                  </p>

                  <div className="mt-5 grid grid-cols-3 gap-2 border-y border-white/16 py-3.5 tabular-nums">
                    <div>
                      <p className="text-[18px] font-bold text-white sm:text-[22px]">{profile.stats?.customers || '64+'}</p>
                      <p className="text-[11px] text-white/75">Shipped Products</p>
                    </div>
                    <div>
                      <p className="text-[18px] font-bold text-white sm:text-[22px]">{profile.stats?.rating || 4.9}★</p>
                      <p className="text-[11px] text-white/75">Client Retention</p>
                    </div>
                    <div>
                      <p className="text-[18px] font-bold text-white sm:text-[22px]">{profile.stats?.years || '7+'}</p>
                      <p className="text-[11px] text-white/75">Years Engineering</p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => setPage('brief')}
                      className="ios-glass-cta flex flex-1 items-center justify-center gap-2 px-5 text-[15px] font-semibold"
                    >
                      <Rocket className="h-4 w-4 text-white" aria-hidden="true" />
                      <span>Request Proposal</span>
                      <ArrowRight className="h-4 w-4 text-white" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPage('services')}
                      className="inline-flex h-[52px] items-center justify-center gap-2 rounded-[15px] border border-white/25 bg-white/14 px-5 text-[14px] font-semibold text-white backdrop-blur-md hover:bg-white/24"
                    >
                      <Layers className="h-4 w-4 text-white" />
                      View Scopes
                    </button>
                  </div>
                </div>
              </section>

              <section className="ios-glass-band rounded-[26px] border p-5 sm:p-6">
                <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#111827]">How We Ship</h2>
                <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    { step: '01', title: 'Discovery Sprint', desc: 'Goals, architecture & clickable scope in 48 hours.', color: 'blue' as IosIconColor, icon: Sparkles },
                    { step: '02', title: 'Design & Build', desc: 'Weekly live builds with Apple-grade polish & speed.', color: 'indigo' as IosIconColor, icon: Layers },
                    { step: '03', title: 'Launch & Scale', desc: 'Analytics, SEO, handoff & post-launch support.', color: 'green' as IosIconColor, icon: Rocket },
                  ].map((phase) => (
                    <div key={phase.step} className="rounded-[20px] border border-white/85 bg-white/75 p-4">
                      <div className="flex items-center justify-between">
                        <IosIcon icon={phase.icon} color={phase.color} size="row" />
                        <span className="text-[12px] font-bold text-[#6B7280] tabular-nums">{phase.step}</span>
                      </div>
                      <h3 className="mt-3 text-[15px] font-semibold text-[#111827]">{phase.title}</h3>
                      <p className="mt-1 text-[13px] leading-[1.45] text-[#526784]">{phase.desc}</p>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {page === 'services' && (
            <section className="ios-glass-panel rounded-[26px] border p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <IosIcon icon={Layers} color="blue" size="row" />
                  <div>
                    <h2 className="text-[18px] font-bold tracking-[-0.02em] text-[#111827]">
                      {profile.custom_texts?.services_heading || 'Services & Packages'}
                    </h2>
                    <p className="text-[12px] text-[#6B7280]">Fixed-scope sprints & dedicated retainers</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {products.map((pkg, idx) => {
                  const { finalPrice, originalPrice } = getEffectivePrice(pkg, entitlements.canUseDiscounts);
                  return (
                    <div
                      key={`${pkg.id}-${idx}`}
                      className="flex flex-col justify-between rounded-[22px] border border-white/85 bg-white/75 p-4 shadow-[0_10px_24px_-12px_rgba(15,35,66,0.14)]"
                    >
                      <button type="button" onClick={() => onSelectProduct(pkg)} className="text-left">
                        <div className="flex items-center justify-between gap-2">
                          <IosIcon
                            icon={idx % 3 === 0 ? Layers : idx % 3 === 1 ? Code2 : Rocket}
                            color={idx % 3 === 0 ? 'blue' : idx % 3 === 1 ? 'indigo' : 'teal'}
                            size="row"
                          />
                          <ChevronRight className="h-4 w-4 text-[#C7C7CC]" aria-hidden="true" />
                        </div>
                        <h3 className="mt-3 text-[16px] font-bold tracking-[-0.01em] text-[#111827]">{pkg.name}</h3>
                        {pkg.description && (
                          <p className="mt-1 text-[13.5px] leading-[1.45] text-[#526784]">{pkg.description}</p>
                        )}
                      </button>

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E5E5EA] pt-3 tabular-nums">
                        <div className="flex items-baseline gap-2">
                          <span className="text-[17px] font-bold text-[#111827]">{formatMoney(finalPrice, pkg.currency)}</span>
                          {originalPrice && (
                            <span className="text-[12px] text-[#8E8E93] line-through">
                              {formatMoney(originalPrice, pkg.currency)}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedScope(pkg.name);
                            setPage('brief');
                          }}
                          className="inline-flex h-8 items-center rounded-[10px] bg-[#007AFF] px-3 text-[12px] font-semibold text-white"
                        >
                          Configure
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {page === 'brief' && (
            <>
              <section className="ios-glass-panel rounded-[26px] border p-5 sm:p-6">
                <div className="mb-3.5 flex items-center gap-2.5">
                  <IosIcon icon={Briefcase} color="indigo" size="row" />
                  <h2 className="text-[17px] font-bold tracking-[-0.01em] text-[#111827]">Selected Case Studies</h2>
                </div>
                <div className="space-y-3">
                  {caseStudies.map((study) => (
                    <article
                      key={study.num}
                      className="flex flex-col gap-3 overflow-hidden rounded-[20px] border border-white/85 bg-white/75 p-3.5 sm:flex-row sm:items-center"
                    >
                      <GlassImg
                        src={study.image}
                        alt={study.title}
                        fallback="/images/cards/office.webp"
                        className="h-28 w-full shrink-0 rounded-[14px] object-cover sm:h-20 sm:w-28"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold tracking-[0.14em] text-[#007AFF] tabular-nums">CASE {study.num}</p>
                        <h3 className="mt-0.5 text-[15px] font-bold text-[#111827]">{study.title}</h3>
                        <p className="mt-1 text-[13px] font-medium text-[#248A3D]">{study.outcome}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              <section className="ios-glass-card p-5 sm:p-7">
                {briefRef ? (
                  <div className="py-3 text-center">
                    <div className="ios-glass-squircle ios-glass-squircle--success mx-auto flex items-center justify-center text-white">
                      <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                    </div>
                    <p className="mt-3 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#248A3D]">
                      Proposal Brief Logged · {briefRef}
                    </p>
                    <h2 className="mt-1 text-[20px] font-bold text-[#111827]">We&apos;ll reply within 4 business hours</h2>
                    <p className="mt-1 text-[13px] text-[#526784]">
                      {selectedScope} · {selectedBudget}
                    </p>
                    <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
                      {profile.whatsapp && entitlements.canUseBookingAndWhatsappCta && (
                        <a
                          href={buildWhatsAppUrl(
                            profile,
                            `New Project Brief (${briefRef})\nName: ${clientName}\nScope: ${selectedScope}\nBudget: ${selectedBudget}\nNotes: ${projectBrief}`,
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ios-glass-cta inline-flex items-center justify-center gap-2 px-5 text-[14px] font-semibold"
                        >
                          <MessageCircle className="h-4 w-4 text-white" aria-hidden="true" />
                          Fast-Track on WhatsApp
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setBriefRef(null)}
                        className="ios-glass-pill px-4 text-[13px] font-semibold text-[#111827]"
                        style={{ height: 52 }}
                      >
                        New Inquiry
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitBrief} className="space-y-4">
                    {briefError && (
                      <div role="alert" className="rounded-xl border border-[#FF3B30]/35 bg-[#FF3B30]/10 px-3.5 py-2.5 text-[13px] font-medium text-[#B42318]">
                        {briefError}
                      </div>
                    )}
                    <div className="flex items-center gap-3">
                      <IosIcon icon={Rocket} color="blue" size="feature" />
                      <div>
                        <h2 className="text-[18px] font-bold tracking-[-0.01em] text-[#111827]">Start a Project</h2>
                        <p className="text-[13px] text-[#6B7280]">Select your scope and receive a tailored timeline &amp; quote</p>
                      </div>
                    </div>

                    <div>
                      <span className="mb-1.5 block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">Project Scope</span>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {Array.from(new Set([...STUDIO_SCOPES, selectedScope])).slice(0, 4).map((scope) => (
                          <button
                            key={scope}
                            type="button"
                            onClick={() => setSelectedScope(scope)}
                            className={`min-h-[40px] truncate rounded-[12px] border px-2 text-[12px] font-semibold transition ${
                              selectedScope === scope
                                ? 'border-[#007AFF] bg-[#007AFF] text-white'
                                : 'border-white/85 bg-white/70 text-[#111827]'
                            }`}
                          >
                            {scope}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="mb-1.5 block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">Estimated Budget</span>
                      <div className="grid grid-cols-3 gap-2">
                        {STUDIO_BUDGETS.map((budget) => (
                          <button
                            key={budget}
                            type="button"
                            onClick={() => setSelectedBudget(budget)}
                            className={`min-h-[40px] rounded-[12px] border px-2 text-[12px] font-semibold tabular-nums transition ${
                              selectedBudget === budget
                                ? 'border-[#007AFF] bg-[#007AFF] text-white'
                                : 'border-white/85 bg-white/70 text-[#111827]'
                            }`}
                          >
                            {budget}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="Your name or company"
                        className="ios-glass-input w-full px-3.5 text-[14px]"
                      />
                      <input
                        type="text"
                        required
                        value={clientContact}
                        onChange={(e) => setClientContact(e.target.value)}
                        placeholder="WhatsApp or Email"
                        className="ios-glass-input w-full px-3.5 text-[14px]"
                      />
                    </div>

                    <input
                      type="text"
                      value={projectBrief}
                      onChange={(e) => setProjectBrief(e.target.value)}
                      placeholder="One-line goal (e.g. Redesign our e-commerce store by next month)"
                      className="ios-glass-input w-full px-3.5 text-[14px]"
                    />

                    <button
                      type="submit"
                      className="ios-glass-cta flex w-full items-center justify-center gap-2 text-[15px] font-semibold"
                    >
                      <span>Send Project Brief</span>
                      <ArrowRight className="h-4 w-4 text-white" aria-hidden="true" />
                    </button>
                  </form>
                )}
              </section>

              <IosGlassSubmissionsHistory
                heading="Submitted Project Briefs"
                items={submittedBriefs}
                emptyText="No briefs sent yet. Pick your scope and submit your brief above."
              />
            </>
          )}

          {page === 'contact' && (
            <IosGlassGalleryAndAboutPage
              profile={profile}
              links={links}
              reviews={reviews}
              onShare={onShare}
              fallbackImg="/images/cards/office.webp"
              reviewsHeading="Founder Reviews"
              hoursHeading="Studio Hours & Contact"
              galleryHeading="Studio Workspace & Shots"
            />
          )}
        </main>

        <IosGlassBottomTabDock tabs={studioTabs} activeTab={page} onTabChange={setPage} />
        <SiteFooter profile={profile} />
      </div>
    </div>
  );
};

/* =========================================================================
 * TEMPLATE 5: APPLE iOS GLASS — FITNESS & WELLNESS CLUB (4-PAGE FULL-STACK)
 * ========================================================================= */

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

const DAILY_CLASSES: Record<(typeof WEEK_DAYS)[number], Array<{ id: string; time: string; name: string; coach: string; spots: number; duration: string }>> = {
  Mon: [
    { id: 'mon-1', time: '07:00 AM', name: 'Metabolic HIIT Burn', coach: 'Coach Kabir', spots: 4, duration: '45 min' },
    { id: 'mon-2', time: '06:00 PM', name: 'Barbell Strength Lab', coach: 'Coach Rhea', spots: 6, duration: '60 min' },
    { id: 'mon-3', time: '07:30 PM', name: 'Mobility & Recovery Flow', coach: 'Coach Ananya', spots: 8, duration: '45 min' },
  ],
  Tue: [
    { id: 'tue-1', time: '06:30 AM', name: 'Sunrise Power Yoga', coach: 'Coach Ananya', spots: 5, duration: '50 min' },
    { id: 'tue-2', time: '05:30 PM', name: 'Athletic Conditioning', coach: 'Coach Vikram', spots: 3, duration: '45 min' },
  ],
  Wed: [
    { id: 'wed-1', time: '07:00 AM', name: 'Core & Sculpt Pilates', coach: 'Coach Rhea', spots: 6, duration: '45 min' },
    { id: 'wed-2', time: '06:30 PM', name: 'Functional Kettlebell', coach: 'Coach Kabir', spots: 5, duration: '50 min' },
  ],
  Thu: [
    { id: 'thu-1', time: '07:00 AM', name: 'Endurance Row & Run', coach: 'Coach Vikram', spots: 7, duration: '45 min' },
    { id: 'thu-2', time: '06:00 PM', name: 'Upper Body Hypertrophy', coach: 'Coach Kabir', spots: 4, duration: '60 min' },
  ],
  Fri: [
    { id: 'fri-1', time: '07:00 AM', name: 'Full-Body Sweat Circuit', coach: 'Coach Rhea', spots: 3, duration: '45 min' },
    { id: 'fri-2', time: '06:30 PM', name: 'Breathwork & Deep Stretch', coach: 'Coach Ananya', spots: 9, duration: '40 min' },
  ],
  Sat: [
    { id: 'sat-1', time: '08:00 AM', name: 'Weekend Team Bootcamp', coach: 'Coach Vikram', spots: 5, duration: '60 min' },
    { id: 'sat-2', time: '10:00 AM', name: 'Vinyasa Flow & Mobility', coach: 'Coach Ananya', spots: 6, duration: '60 min' },
  ],
  Sun: [
    { id: 'sun-1', time: '09:00 AM', name: 'Active Recovery & Mobility', coach: 'Coach Ananya', spots: 10, duration: '50 min' },
  ],
};

const FITNESS_GOALS = ['Strength', 'Fat Loss', 'Mobility', 'Endurance'];

export const IosFitnessGlassLayout: React.FC<IosGlassLayoutProps> = ({
  profile,
  products,
  links,
  reviews,
  onSelectProduct,
  onShare,
}) => {
  const { entitlements } = usePlanEntitlements(profile.plan);
  type FitnessPage = 'club' | 'schedule' | 'pass' | 'facility';
  const [page, setPage] = useState<FitnessPage>('club');

  const [activeDay, setActiveDay] = useState<(typeof WEEK_DAYS)[number]>('Mon');
  const [reservedIds, setReservedIds] = useState<Record<string, boolean>>({});
  const [trialGoal, setTrialGoal] = useState(FITNESS_GOALS[0]);
  const [memberName, setMemberName] = useState('');
  const [memberPhone, setMemberPhone] = useState('');
  const [passCode, setPassCode] = useState<string | null>(null);
  const [passError, setPassError] = useState<string | null>(null);
  const [issuedPasses, setIssuedPasses] = useState<GlassSubmissionRecord[]>([]);

  const classesToday = DAILY_CLASSES[activeDay];
  const heldCount = Object.values(reservedIds).filter(Boolean).length;

  const fitnessTabs: GlassNavTab<FitnessPage>[] = [
    { id: 'club', label: 'Club', icon: Dumbbell, color: 'green' },
    { id: 'schedule', label: 'Classes', icon: Activity, color: 'red', badge: heldCount },
    { id: 'pass', label: 'Join & Pass', icon: Flame, color: 'orange', badge: issuedPasses.length },
    { id: 'facility', label: 'Facility', icon: MapPin, color: 'blue' },
  ];

  const toggleClassReserve = (classId: string) => {
    setReservedIds((prev) => ({ ...prev, [classId]: !prev[classId] }));
  };

  const handleClaimTrial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim() || !memberPhone.trim()) return;
    setPassError(null);
    const code = `PASS-${Math.floor(1000 + Math.random() * 9000)}`;
    try {
      const created = await submitFullStackRecord(
        profile,
        {
          customer_name: memberName.trim(),
          customer_phone: memberPhone.trim(),
          product_name: `3-Day Free Trial Pass (${trialGoal})`,
          quantity: 1,
          total_amount: 0,
          notes: `Trial Pass Code: ${code} · Goal: ${trialGoal}`,
        },
        code,
      );
      setIssuedPasses((prev) => [created, ...prev]);
      setPassCode(code);
    } catch (err) {
      setPassError(
        err instanceof Error && err.message
          ? `Could not issue pass: ${err.message}`
          : 'Could not issue pass. Please try again.',
      );
    }
  };

  return (
    <div
      className="ios-glass-canvas relative flex min-h-full flex-col overflow-x-clip text-[#1C1C1E]"
      style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", sans-serif' }}
    >
      <IosGlassBackdropLayer variant="meadow" />

      <div className="relative z-10 flex min-h-full flex-col">
        <IosGlassTopNav
          profile={profile}
          onShare={onShare}
          accentTileColor="green"
          fallbackIcon={Dumbbell}
          tabs={fitnessTabs}
          activeTab={page}
          onTabChange={setPage}
        />

        <main className="mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 pt-5 pb-8 sm:px-6">
          {page === 'club' && (
            <>
              <section className="ios-glass-card overflow-hidden">
                <div className="relative h-48 w-full overflow-hidden sm:h-56">
                  <GlassImg
                    src={profile.cover_url}
                    alt={profile.business_name}
                    fallback="/images/cards/gym.webp"
                    className="h-full w-full object-cover"
                  />
                  <div className="ios-glass-photo-scrim absolute inset-0" />
                  <div className="absolute right-4 bottom-4 left-4 text-white">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A8F5C2]">
                      {profile.custom_texts?.tagline || 'Performance & Recovery Club'}
                    </p>
                    <h1 className="ios-glass-hero-text mt-1 text-[26px] leading-[1.08] font-bold tracking-[-0.02em] text-white sm:text-[32px]">
                      {profile.business_name}
                    </h1>
                  </div>
                </div>

                <div className="p-5 sm:p-6">
                  <div className="flex items-center gap-4">
                    <svg viewBox="0 0 80 80" className="h-[68px] w-[68px] shrink-0" aria-hidden="true">
                      <circle cx="40" cy="40" r="32" fill="none" stroke="rgba(255,59,48,0.16)" strokeWidth="6.5" />
                      <circle cx="40" cy="40" r="32" fill="none" stroke="#FF3B30" strokeWidth="6.5" strokeLinecap="round" strokeDasharray="175 201" transform="rotate(-90 40 40)" />
                      <circle cx="40" cy="40" r="23" fill="none" stroke="rgba(52,199,89,0.18)" strokeWidth="6.5" />
                      <circle cx="40" cy="40" r="23" fill="none" stroke="#34C759" strokeWidth="6.5" strokeLinecap="round" strokeDasharray="124 145" transform="rotate(-90 40 40)" />
                      <circle cx="40" cy="40" r="14" fill="none" stroke="rgba(0,122,255,0.18)" strokeWidth="6.5" />
                      <circle cx="40" cy="40" r="14" fill="none" stroke="#007AFF" strokeWidth="6.5" strokeLinecap="round" strokeDasharray="76 88" transform="rotate(-90 40 40)" />
                    </svg>
                    <div>
                      <p className="text-[14px] leading-[1.45] text-[#3C3C43]">
                        {profile.bio || profile.description || 'Coach-led strength, HIIT conditioning, yoga mobility, and cold recovery under one roof.'}
                      </p>
                      <p className="mt-1.5 text-[12px] font-semibold text-[#111827] tabular-nums">
                        {profile.stats?.customers || '1.8K+'} Active Members · 42 Weekly Classes · {profile.stats?.rating || 4.9}★
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => setPage('pass')}
                      className="ios-glass-cta flex flex-1 items-center justify-center gap-2 px-5 text-[15px] font-semibold"
                    >
                      <Flame className="h-4 w-4 text-white" aria-hidden="true" />
                      <span>Claim 3-Day Free Pass</span>
                      <ArrowRight className="h-4 w-4 text-white" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPage('schedule')}
                      className="ios-glass-pill flex items-center justify-center gap-2 px-5 text-[14px] font-semibold text-[#111827]"
                      style={{ height: 52 }}
                    >
                      <IosIcon icon={Clock} color="blue" size="compact" />
                      <span>Class Schedule</span>
                    </button>
                  </div>
                </div>
              </section>

              <section className="ios-glass-band rounded-[26px] border p-5 sm:p-6">
                <h2 className="text-[16px] font-semibold text-[#111827]">Club Amenities &amp; Coaching</h2>
                <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {[
                    { icon: Dumbbell, color: 'green' as IosIconColor, title: 'Olympic Lifting Floor' },
                    { icon: Flame, color: 'orange' as IosIconColor, title: 'Ice Bath & Infrared Sauna' },
                    { icon: Activity, color: 'red' as IosIconColor, title: 'InBody Metabolic Scans' },
                    { icon: Users, color: 'blue' as IosIconColor, title: 'Certified Personal Coaches' },
                  ].map((item) => (
                    <div key={item.title} className="flex items-center gap-3 rounded-[16px] border border-white/85 bg-white/75 p-3">
                      <IosIcon icon={item.icon} color={item.color} size="row" />
                      <span className="text-[14px] font-semibold text-[#111827]">{item.title}</span>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {page === 'schedule' && (
            <section className="ios-glass-panel rounded-[26px] border p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <IosIcon icon={Activity} color="green" size="row" />
                  <div>
                    <h2 className="text-[18px] font-bold tracking-[-0.02em] text-[#111827]">Live Class Timetable</h2>
                    <p className="text-[12px] text-[#6B7280]">Tap any day and hold your spot in one click</p>
                  </div>
                </div>
              </div>

              <div className="ios-glass-segmented mt-4 grid grid-cols-7 gap-1" role="tablist" aria-label="Days of week">
                {WEEK_DAYS.map((day) => (
                  <button
                    key={day}
                    type="button"
                    role="tab"
                    aria-selected={activeDay === day}
                    onClick={() => setActiveDay(day)}
                    className={`min-h-[38px] text-[12px] font-semibold transition-all ${
                      activeDay === day ? 'ios-glass-thumb text-[#111827]' : 'text-[#526784]'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>

              <div className="mt-4 space-y-2.5">
                {classesToday.map((cls) => {
                  const isReserved = Boolean(reservedIds[cls.id]);
                  return (
                    <div
                      key={cls.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-white/85 bg-white/75 p-3.5"
                    >
                      <div className="min-w-0">
                        <p className="text-[12px] font-bold text-[#007AFF] tabular-nums">
                          {cls.time} · {cls.duration}
                        </p>
                        <h3 className="mt-0.5 text-[15px] font-bold text-[#111827]">{cls.name}</h3>
                        <p className="text-[12.5px] text-[#6B7280] tabular-nums">
                          {cls.coach} · {Math.max(0, cls.spots - (isReserved ? 1 : 0))} spots left
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleClassReserve(cls.id)}
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-[12px] px-3.5 text-[12px] font-semibold transition ${
                          isReserved ? 'bg-[#34C759]/18 text-[#248A3D]' : 'bg-[#007AFF] text-white'
                        }`}
                      >
                        {isReserved ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Spot Held
                          </>
                        ) : (
                          'Reserve'
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {page === 'pass' && (
            <>
              <section className="ios-glass-panel rounded-[26px] border p-5 sm:p-6">
                <div className="mb-4 flex items-center gap-2.5">
                  <IosIcon icon={Dumbbell} color="blue" size="row" />
                  <div>
                    <h2 className="text-[18px] font-bold tracking-[-0.02em] text-[#111827]">
                      {profile.custom_texts?.services_heading || 'Memberships & Coaching'}
                    </h2>
                    <p className="text-[12px] text-[#6B7280]">Transparent pricing · Pause or upgrade anytime</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {products.map((plan, idx) => {
                    const { finalPrice, originalPrice } = getEffectivePrice(plan, entitlements.canUseDiscounts);
                    return (
                      <button
                        key={`${plan.id}-${idx}`}
                        type="button"
                        onClick={() => onSelectProduct(plan)}
                        className="flex flex-col justify-between rounded-[22px] border border-white/85 bg-white/75 p-4 text-left shadow-[0_10px_24px_-12px_rgba(15,35,66,0.14)] transition hover:bg-white"
                      >
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#007AFF]">
                            {plan.category || 'Membership'}
                          </p>
                          <h3 className="mt-1 text-[16px] font-bold text-[#111827]">{plan.name}</h3>
                          {plan.description && (
                            <p className="mt-1 text-[13px] leading-[1.45] text-[#526784]">{plan.description}</p>
                          )}
                        </div>
                        <div className="mt-4 flex items-baseline justify-between border-t border-[#E5E5EA] pt-3 tabular-nums">
                          <div>
                            <span className="text-[19px] font-bold text-[#111827]">
                              {formatMoney(finalPrice, plan.currency)}
                            </span>
                            {originalPrice && (
                              <span className="ml-1.5 text-[12px] text-[#8E8E93] line-through">
                                {formatMoney(originalPrice, plan.currency)}
                              </span>
                            )}
                          </div>
                          <ChevronRight className="h-4 w-4 text-[#C7C7CC]" aria-hidden="true" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="ios-glass-card p-5 sm:p-7">
                {passCode ? (
                  <div className="py-3 text-center">
                    <div className="ios-glass-squircle ios-glass-squircle--success mx-auto flex items-center justify-center text-white">
                      <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                    </div>
                    <p className="mt-3 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#248A3D] tabular-nums">
                      Active Digital Pass · {passCode}
                    </p>
                    <h2 className="mt-1 text-[21px] font-bold text-[#111827]">Welcome, {memberName}</h2>
                    <p className="mt-1 text-[14px] text-[#3C3C43]">
                      Show this pass code at the front desk for 3 complimentary days ({trialGoal} focus).
                    </p>
                    <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
                      {profile.whatsapp && entitlements.canUseBookingAndWhatsappCta && (
                        <a
                          href={buildWhatsAppUrl(
                            profile,
                            `Free 3-Day Pass Activated (${passCode})\nName: ${memberName}\nPhone: ${memberPhone}\nGoal: ${trialGoal}`,
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ios-glass-cta inline-flex items-center justify-center gap-2 px-5 text-[14px] font-semibold"
                        >
                          <MessageCircle className="h-4 w-4 text-white" aria-hidden="true" />
                          Send Pass to WhatsApp
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setPassCode(null)}
                        className="ios-glass-pill px-4 text-[13px] font-semibold text-[#111827]"
                        style={{ height: 52 }}
                      >
                        Create Another Pass
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleClaimTrial} className="space-y-4">
                    {passError && (
                      <div role="alert" className="rounded-xl border border-[#FF3B30]/35 bg-[#FF3B30]/10 px-3.5 py-2.5 text-[13px] font-medium text-[#B42318]">
                        {passError}
                      </div>
                    )}
                    <div className="flex items-center gap-3">
                      <IosIcon icon={Users} color="orange" size="feature" />
                      <div>
                        <h2 className="text-[18px] font-bold tracking-[-0.01em] text-[#111827]">Claim Your 3-Day Free Pass</h2>
                        <p className="text-[13px] text-[#6B7280]">Includes gym floor, 2 group classes &amp; body scan</p>
                      </div>
                    </div>

                    <div>
                      <span className="mb-1.5 block text-[12px] font-medium uppercase tracking-[0.04em] text-[#6B7280]">Primary Goal</span>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {FITNESS_GOALS.map((goal) => (
                          <button
                            key={goal}
                            type="button"
                            onClick={() => setTrialGoal(goal)}
                            className={`min-h-[40px] rounded-[12px] border text-[12px] font-semibold transition ${
                              trialGoal === goal
                                ? 'border-[#007AFF] bg-[#007AFF] text-white'
                                : 'border-white/85 bg-white/70 text-[#111827]'
                            }`}
                          >
                            {goal}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        value={memberName}
                        onChange={(e) => setMemberName(e.target.value)}
                        placeholder="Your full name"
                        className="ios-glass-input w-full px-3.5 text-[14px]"
                      />
                      <input
                        type="tel"
                        required
                        value={memberPhone}
                        onChange={(e) => setMemberPhone(e.target.value)}
                        placeholder="Phone / WhatsApp"
                        className="ios-glass-input w-full px-3.5 text-[14px] tabular-nums"
                      />
                    </div>

                    <button
                      type="submit"
                      className="ios-glass-cta flex w-full items-center justify-center gap-2 text-[15px] font-semibold"
                    >
                      <span>Generate Free Trial Pass</span>
                      <ArrowRight className="h-4 w-4 text-white" aria-hidden="true" />
                    </button>
                  </form>
                )}
              </section>

              <IosGlassSubmissionsHistory
                heading="Activated Guest Passes"
                items={issuedPasses}
                emptyText="No guest passes activated yet. Fill out the form above to claim 3 free days."
              />
            </>
          )}

          {page === 'facility' && (
            <IosGlassGalleryAndAboutPage
              profile={profile}
              links={links}
              reviews={reviews}
              onShare={onShare}
              fallbackImg="/images/cards/gym.webp"
              reviewsHeading="Member Transformations"
              hoursHeading="Club Hours & Location"
              galleryHeading="Training Floor & Recovery"
            />
          )}
        </main>

        <IosGlassBottomTabDock tabs={fitnessTabs} activeTab={page} onTabChange={setPage} />
        <SiteFooter profile={profile} />
      </div>
    </div>
  );
};
