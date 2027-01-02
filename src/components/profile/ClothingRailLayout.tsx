import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Images,
  MapPin,
  MessageCircle,
  Minus,
  Navigation,
  Phone,
  Plus,
  Search,
  Share2,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Truck,
} from 'lucide-react';
import type { Customer, LinkItem, Order, Product, Profile, Review } from '../../types';
import { StorageService } from '../../lib/storage';
import { ProgressiveBlur } from '../common/ProgressiveBlur';
import { resolveStorefrontSubmissionTargets } from '../../lib/orderScope';
import { usePlanEntitlements } from '../../lib/planLimits';
import { toSafeMapsUrl } from '../../lib/safeUrl';
import { ClothingRailHero, GarmentThumbnail } from '../ui/product-rail-gallery';
import {
  DEFAULT_RAIL_GARMENTS,
  effectiveProductPrice,
  formatCurrencySymbol,
  inferGarmentKind,
  productsToRailGarments,
} from '../../lib/clothingRail';
import { ScrollReveal } from '../landing/ScrollMotion';
import { GoogleMapEmbed, buildMapQuery } from '../common/GoogleMapEmbed';
import { IosIcon } from '../common/IosIcon';
import { LinksList } from './LinksList';
import { ReviewsSection } from './ReviewsSection';
import { ShareCard, SiteFooter } from './TemplatePrimitives';

export interface ClothingRailLayoutProps {
  profile: Profile;
  products: Product[];
  links: LinkItem[];
  reviews: Review[];
  onSelectProduct: (p: Product) => void;
  onShare: () => void;
}

interface OrderConfirmation {
  id: string;
  ref: string;
  summary: string;
  customerName: string;
  customerPhone: string;
  total: number;
  currency: string;
  createdAt: string;
}

const DEFAULT_LOOKBOOK = [
  '/images/collage/clothing.webp',
  '/images/cards/retail.webp',
  '/images/cards/wedding.webp',
  '/images/cards/jewel.webp',
];

const DEFAULT_PERKS = [
  '100% Breathable Natural Fabrics',
  'Express Same-Day Local Dispatch',
  '7-Day Easy Size Exchange',
  'Custom Tailoring on Request',
  'Cash on Delivery & UPI',
  'Gift Wrapping Available',
];

const DEFAULT_HOURS = [
  { days: 'Mon – Sat', hours: '10:30 AM – 9:30 PM' },
  { days: 'Sunday', hours: '11:30 AM – 8:30 PM' },
];

function formatPrice(amount: number, currency?: string): string {
  const sym = formatCurrencySymbol(currency);
  const val = Number.isFinite(amount) ? amount.toLocaleString('en-IN') : '0';
  return `${sym}${val}`;
}

function getSavingsInfo(product: Product, allowDiscounts: boolean) {
  if (!allowDiscounts) {
    return { finalPrice: product.price, originalPrice: undefined as number | undefined, savingsPct: undefined as number | undefined };
  }
  const finalPrice = effectiveProductPrice(product);
  if (finalPrice < product.price && product.price > 0) {
    const pct = Math.round(((product.price - finalPrice) / product.price) * 100);
    return { finalPrice, originalPrice: product.price, savingsPct: pct };
  }
  return { finalPrice: product.price, originalPrice: undefined, savingsPct: undefined };
}

function isPreviewMode(profile: Profile): boolean {
  return !profile.id || profile.id.startsWith('preview_');
}

export const ClothingRailLayout: React.FC<ClothingRailLayoutProps> = ({
  profile,
  products,
  links,
  reviews,
  onSelectProduct,
  onShare,
}) => {
  const { entitlements } = usePlanEntitlements(profile.plan);
  const { orderTargetId, ownerProfileId: targetOwnerId } = resolveStorefrontSubmissionTargets(profile);

  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [bag, setBag] = useState<Record<string, number>>({});
  const [wishlist, setWishlist] = useState<Record<string, boolean>>({});
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [sizeNote, setSizeNote] = useState('M');
  const [submitting, setSubmitting] = useState(false);
  const [orderNotice, setOrderNotice] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [recentOrders, setRecentOrders] = useState<OrderConfirmation[]>([]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category?.trim()).filter(Boolean))) as string[];
    return ['All', ...unique.slice(0, 5)];
  }, [products]);

  const { items: railItems, productById } = useMemo(
    () => productsToRailGarments(products, DEFAULT_RAIL_GARMENTS),
    [products],
  );

  const visibleProducts = useMemo(() => {
    const byCat =
      activeCategory === 'All'
        ? products
        : products.filter((p) => (p.category || '').trim() === activeCategory);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return byCat;
    return byCat.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q),
    );
  }, [products, activeCategory, searchQuery]);

  const bagItems = useMemo(() => {
    return Object.entries(bag)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const matched = products.find((p) => p.id === id);
        if (!matched) return null;
        const { finalPrice } = getSavingsInfo(matched, entitlements.canUseDiscounts);
        return { product: matched, qty, unitPrice: finalPrice };
      })
      .filter(Boolean) as Array<{ product: Product; qty: number; unitPrice: number }>;
  }, [bag, products, entitlements.canUseDiscounts]);

  const bagCount = bagItems.reduce((sum, item) => sum + item.qty, 0);
  const bagTotal = bagItems.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
  const storeCurrency = products[0]?.currency || '₹';

  const updateBag = (id: string, delta: number) => {
    setBag((prev) => {
      const next = Math.max(0, (prev[id] || 0) + delta);
      const copy = { ...prev };
      if (next === 0) delete copy[id];
      else copy[id] = next;
      return copy;
    });
  };

  const scrollToSection = (sectionId: string) => {
    if (typeof document === 'undefined') return;
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const waDigits = entitlements.canUseBookingAndWhatsappCta
    ? (profile.whatsapp || profile.phone || '').replace(/[^0-9]/g, '')
    : '';

  const buildWhatsappUrl = (text?: string) =>
    `https://wa.me/${waDigits}?text=${encodeURIComponent(
      text || profile.whatsapp_message || `Hi ${profile.business_name}, I'd love to check sizes & stock from your clothing store.`,
    )}`;

  const mapsUrl = toSafeMapsUrl(
    profile.google_maps_url,
    [profile.address, profile.city, profile.state].filter(Boolean).join(', ') || profile.business_name,
  );

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bagItems.length || !customerName.trim() || !customerPhone.trim()) return;
    setSubmitting(true);
    setOrderNotice(null);
    setOrderError(null);

    const ref = `VSR-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date().toISOString();
    const summary = bagItems.map((i) => `${i.product.name} ×${i.qty}`).join(', ');
    const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    try {
      if (!isPreviewMode(profile) && orderTargetId) {
        const customer: Customer = {
          id: `cust_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          profile_id: targetOwnerId,
          name: customerName.trim(),
          phone: customerPhone.trim(),
          email: '',
          notes: deliveryAddress.trim() || `Preferred size: ${sizeNote}`,
          total_orders: 1,
          total_spent: bagTotal,
          last_order_at: now,
          created_at: now,
        };
        const order: Order = {
          id: orderId,
          profile_id: orderTargetId,
          customer_id: customer.id,
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          product_name: summary,
          quantity: bagCount,
          total_amount: bagTotal,
          items: bagItems.map((i) => ({
            productId: i.product.id,
            name: i.product.name,
            price: i.unitPrice,
            quantity: i.qty,
            photo: i.product.image_url,
          })),
          notes: `Order Ref: ${ref} · Size: ${sizeNote}${deliveryAddress.trim() ? ` · Address: ${deliveryAddress.trim()}` : ''}`,
          status: 'pending',
          created_at: now,
        };
        StorageService.saveCustomer(customer).catch(() => null);
        await StorageService.createOrder(order);
      }

      setRecentOrders((prev) => [
        {
          id: orderId,
          ref,
          summary,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          total: bagTotal,
          currency: storeCurrency,
          createdAt: 'Just now',
        },
        ...prev,
      ]);
      setOrderNotice(ref);
      setBag({});
    } catch (err) {
      setOrderError(
        err instanceof Error && err.message
          ? `Could not place order: ${err.message}`
          : 'Could not place order right now. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const lookbookImages = entitlements.canUsePhotoGallery
    ? (profile.gallery?.length ? profile.gallery : DEFAULT_LOOKBOOK)
    : [];
  const perks = profile.service_tags?.length ? profile.service_tags : DEFAULT_PERKS;
  const hours = entitlements.canUseContactLocation
    ? (profile.business_hours?.length ? profile.business_hours : DEFAULT_HOURS)
    : [];

  const navLinks = [
    { id: 'cr-rail', label: 'The Rail' },
    { id: 'cr-collection', label: 'Collection' },
    ...(lookbookImages.length > 0 ? [{ id: 'cr-lookbook', label: 'Lookbook' }] : []),
    { id: 'cr-bag', label: bagCount > 0 ? `Bag (${bagCount})` : 'Bag' },
    { id: 'cr-visit', label: 'Visit' },
  ];

  return (
    <div
      className="min-h-full flex flex-col bg-[#F5F5F7] text-[#1C1C1E]"
      style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", sans-serif' }}
    >
      {/* ── Real-Website Sticky Navigation Bar ── */}
      <ProgressiveBlur edge="viewport-top" tone="neutral" className="z-20" />
      <header className="sticky top-0 z-30 border-b border-[#E5E5EA]/70 bg-white/65 backdrop-blur-xl">
        <div className="mx-auto max-w-2xl px-4">
          <div className="flex h-14 items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => scrollToSection('cr-rail')}
              className="flex min-w-0 items-center gap-2.5 text-left"
            >
              {profile.logo_url?.trim() ? (
                <img
                  src={profile.logo_url.trim()}
                  alt={profile.business_name}
                  className="h-9 w-9 shrink-0 rounded-[10px] border border-[#E5E5EA] object-cover"
                />
              ) : (
                <IosIcon icon={Shirt} color="blue" size="row" />
              )}
              <div className="min-w-0">
                <p className="truncate text-[15px] font-bold tracking-[-0.015em] text-[#111827]">
                  {profile.business_name}
                </p>
                <p className="truncate text-[11px] font-medium text-[#6B7280]">
                  {profile.custom_texts?.tagline || profile.category || 'Apparel Atelier'}
                </p>
              </div>
            </button>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => scrollToSection('cr-bag')}
                aria-label="Open shopping bag"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] px-3 text-[13px] font-semibold text-[#111827] hover:bg-[#E5E5EA] transition-colors tabular-nums"
              >
                <ShoppingBag className="h-4 w-4 text-[#007AFF]" />
                <span>Bag</span>
                {bagCount > 0 && (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#007AFF] px-1.5 text-[11px] font-bold text-white">
                    {bagCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={onShare}
                aria-label="Share page"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E5EA] bg-white text-[#1C1C1E] hover:bg-[#F2F2F7] transition-colors"
              >
                <Share2 className="h-4 w-4 text-[#5856D6]" />
              </button>
            </div>
          </div>

          {/* Horizontal Website Section Menu Bar */}
          <nav
            aria-label={`${profile.business_name} navigation`}
            className="flex items-center gap-1.5 overflow-x-auto pb-2.5 [scrollbar-width:none]"
          >
            {navLinks.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="shrink-0 rounded-lg px-3 py-1.5 text-[12.5px] font-semibold text-[#3C3C43] hover:bg-[#F2F2F7] hover:text-[#111827] transition-colors"
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 space-y-5 px-4 pt-5 pb-10">
        {/* ── Hero + Interactive 3D Clothing Rail ── */}
        <section
          id="cr-rail"
          className="scroll-mt-28 rounded-[24px] border border-[#E5E5EA] bg-white p-4 sm:p-6 shadow-xs"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#007AFF]">
                {profile.custom_texts?.tagline || 'Season Atelier Edit'}
              </p>
              <h1 className="mt-1 text-[26px] sm:text-[30px] font-bold tracking-[-0.02em] leading-[1.12] text-[#111827]">
                {profile.business_name}
              </h1>
            </div>
            {(profile.city || profile.state) && (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] px-3 py-1.5 text-[12px] font-medium text-[#3C3C43]">
                <MapPin className="h-3.5 w-3.5 text-[#FF3B30]" />
                {[profile.city, profile.state].filter(Boolean).join(', ')}
              </span>
            )}
          </div>

          {profile.description && (
            <p className="mb-4 text-[14px] leading-[1.45] text-[#3C3C43]">
              {profile.bio || profile.description}
            </p>
          )}

          {/* Clothing Rail Gallery Hero Component */}
          <ClothingRailHero
            items={railItems}
            hanger="wood"
            autoplay
            interval={3400}
            caption="Tap any garment on the rail to turn it forward, inspect front & back, and add to your bag."
            renderDetailAction={(garment, _idx, close) => {
              const matchedProduct = productById.get(garment.id);
              const priceLabel = garment.tag || 'Order Piece';
              return (
                <div className="flex flex-wrap items-center gap-2">
                  {matchedProduct && (
                    <button
                      type="button"
                      onClick={() => {
                        updateBag(matchedProduct.id, 1);
                        close();
                        scrollToSection('cr-bag');
                      }}
                      className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#007AFF] px-4 text-[13.5px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
                    >
                      <ShoppingBag className="h-4 w-4 text-white" />
                      <span>Add to Bag · {priceLabel}</span>
                    </button>
                  )}
                  {waDigits && (
                    <a
                      href={buildWhatsappUrl(
                        `Hi ${profile.business_name}! I saw *${garment.name}* (${priceLabel}) on your clothing rail and would like to order it.`,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#34C759] px-4 text-[13.5px] font-semibold text-white hover:bg-[#2DB24D] transition-colors"
                    >
                      <MessageCircle className="h-4 w-4 text-white" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                </div>
              );
            }}
            action={
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => scrollToSection('cr-collection')}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#007AFF] px-5 text-[14px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
                >
                  <Sparkles className="h-4 w-4 text-white" />
                  <span>{profile.custom_texts?.cta_label || 'Shop Full Collection'}</span>
                </button>
                {waDigits && (
                  <a
                    href={buildWhatsappUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#E5E5EA] bg-[#F2F2F7] px-4 text-[14px] font-semibold text-[#111827] hover:bg-[#E5E5EA] transition-colors"
                  >
                    <MessageCircle className="h-4 w-4 text-[#34C759]" />
                    <span>WhatsApp Stylist</span>
                  </a>
                )}
              </div>
            }
          />
        </section>

        {/* ── Collection Grid & Garment Cards ── */}
        <ScrollReveal direction="up" distance={24}>
          <section
            id="cr-collection"
            className="scroll-mt-28 rounded-[24px] border border-[#E5E5EA] bg-white p-4 sm:p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <IosIcon icon={Tag} color="blue" size="row" />
                <div>
                  <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#111827]">
                    {profile.custom_texts?.services_heading || 'Apparel Collection'}
                  </h2>
                  <p className="text-[12.5px] text-[#6B7280] tabular-nums">
                    {visibleProducts.length} {visibleProducts.length === 1 ? 'garment' : 'garments'} ready to ship
                  </p>
                </div>
              </div>

              {profile.phone && (
                <a
                  href={`tel:${profile.phone.replace(/[^0-9+]/g, '')}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] px-3 text-[12.5px] font-semibold text-[#1C1C1E] hover:bg-[#F2F2F7]"
                >
                  <Phone className="h-3.5 w-3.5 text-[#007AFF]" />
                  <span>Call Store</span>
                </a>
              )}
            </div>

            {/* Search + Category Pills */}
            <div className="mt-4 space-y-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8E8E93]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search shirts, hoodies, jackets, linen..."
                  className="h-10 w-full rounded-xl border border-[#E5E5EA] bg-[#F2F2F7]/75 pr-4 pl-10 text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:border-[#007AFF] focus:bg-white focus:outline-none"
                />
              </div>

              {categories.length > 2 && (
                <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]" role="tablist" aria-label="Garment categories">
                  {categories.map((cat) => {
                    const active = activeCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveCategory(cat)}
                        className={`shrink-0 rounded-xl px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors ${
                          active
                            ? 'bg-[#007AFF] text-white'
                            : 'border border-[#E5E5EA] bg-[#F9F9FB] text-[#3C3C43] hover:bg-[#F2F2F7]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {visibleProducts.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-[#E5E5EA] bg-[#F9F9FB] p-6 text-center text-[13px] text-[#6B7280]">
                No garments match your filter yet. Add garments &amp; prices in your Catalog editor.
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {visibleProducts.map((product, idx) => {
                  const { finalPrice, originalPrice, savingsPct } = getSavingsInfo(
                    product,
                    entitlements.canUseDiscounts,
                  );
                  const qtyInBag = bag[product.id] || 0;
                  const saved = Boolean(wishlist[product.id]);

                  return (
                    <article
                      key={`${product.id}-${idx}`}
                      className="group flex flex-col overflow-hidden rounded-[20px] border border-[#E5E5EA] bg-white transition-all hover:border-[#C7C7CC] hover:shadow-md"
                    >
                      <div className="relative aspect-4/3 w-full overflow-hidden bg-[#F2F2F7]">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="block h-full w-full text-left"
                        >
                          <GarmentThumbnail
                            item={{
                              name: product.name,
                              kind: inferGarmentKind(product.name || '', product.category),
                              color:
                                idx % 4 === 0
                                  ? '#D8CFC2'
                                  : idx % 4 === 1
                                    ? '#2B3A4A'
                                    : idx % 4 === 2
                                      ? '#465D50'
                                      : '#5A4A42',
                              trim:
                                idx % 4 === 0
                                  ? '#9A8D7B'
                                  : idx % 4 === 1
                                    ? '#1C2632'
                                    : idx % 4 === 2
                                      ? '#2D3E34'
                                      : '#3D312B',
                              image: product.image_url,
                            }}
                            className="transition-transform duration-300 group-hover:scale-103"
                          />
                        </button>

                        {savingsPct && (
                          <span className="absolute top-2.5 left-2.5 rounded-lg bg-[#FF3B30] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                            -{savingsPct}%
                          </span>
                        )}

                        {product.category && (
                          <span className="absolute bottom-2.5 left-2.5 rounded-lg border border-black/10 bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-[#111827] backdrop-blur-xs">
                            {product.category}
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => setWishlist((w) => ({ ...w, [product.id]: !w[product.id] }))}
                          aria-label={saved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
                          className="absolute top-2.5 right-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#1C1C1E] shadow-xs"
                        >
                          <Star className={`h-4 w-4 ${saved ? 'fill-[#FF9500] text-[#FF9500]' : 'text-[#8E8E93]'}`} />
                        </button>
                      </div>

                      <div className="flex flex-1 flex-col p-3.5">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="text-left"
                        >
                          <h3 className="line-clamp-1 text-[15px] font-semibold tracking-[-0.01em] text-[#111827]">
                            {product.name}
                          </h3>
                          {product.description && (
                            <p className="mt-1 line-clamp-2 text-[12.5px] leading-[1.45] text-[#6B7280]">
                              {product.description}
                            </p>
                          )}
                        </button>

                        <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#E5E5EA]/70 pt-3">
                          <div className="tabular-nums">
                            <p className="text-[16px] font-bold text-[#111827]">
                              {formatPrice(finalPrice, product.currency)}
                            </p>
                            {originalPrice && (
                              <p className="text-[11px] text-[#8E8E93] line-through">
                                {formatPrice(originalPrice, product.currency)}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => updateBag(product.id, 1)}
                              className="inline-flex h-9 items-center gap-1 rounded-xl bg-[#007AFF] px-3 text-[12.5px] font-semibold text-white hover:bg-[#0066D6] transition-colors"
                            >
                              <Plus className="h-3.5 w-3.5 text-white" />
                              <span>{qtyInBag > 0 ? `In Bag (${qtyInBag})` : 'Add to Bag'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </ScrollReveal>

        {/* ── Lookbook Gallery ── */}
        {lookbookImages.length > 0 && (
          <ScrollReveal direction="up" distance={24} delay={0.04}>
            <section
              id="cr-lookbook"
              className="scroll-mt-28 rounded-[24px] border border-[#E5E5EA] bg-white p-4 sm:p-6 shadow-xs"
            >
              <div className="mb-3.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <IosIcon icon={Images} color="purple" size="row" />
                  <div>
                    <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#111827]">
                      {profile.custom_texts?.gallery_heading || 'Atelier Lookbook'}
                    </h2>
                    <p className="text-[12.5px] text-[#6B7280]">Seasonal styling &amp; studio fits</p>
                  </div>
                </div>
                <span className="text-[12px] font-semibold text-[#6B7280] tabular-nums">
                  {lookbookImages.length} looks
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {lookbookImages.slice(0, 4).map((src, i) => (
                  <div
                    key={`${src}-${i}`}
                    className="aspect-3/4 overflow-hidden rounded-2xl border border-[#E5E5EA] bg-[#F2F2F7]"
                  >
                    <img
                      src={src}
                      alt={`${profile.business_name} look ${i + 1}`}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                    />
                  </div>
                ))}
              </div>
            </section>
          </ScrollReveal>
        )}

        {/* ── Why Shop With Us ── */}
        <ScrollReveal direction="up" distance={24} delay={0.05}>
          <section className="rounded-[24px] border border-[#E5E5EA] bg-white p-4 sm:p-6 shadow-xs">
            <div className="mb-3.5 flex items-center gap-3">
              <IosIcon icon={ShieldCheck} color="green" size="row" />
              <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#111827]">
                Studio Standards &amp; Delivery
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {perks.slice(0, 6).map((perk, idx) => (
                <div
                  key={`${perk}-${idx}`}
                  className="flex items-center gap-3 rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] px-3.5 py-2.5"
                >
                  <IosIcon
                    icon={idx % 2 === 0 ? Check : Truck}
                    color={idx % 3 === 0 ? 'green' : idx % 3 === 1 ? 'blue' : 'orange'}
                    size="compact"
                  />
                  <span className="text-[13.5px] font-medium text-[#1C1C1E]">{perk}</span>
                </div>
              ))}
            </div>
          </section>
        </ScrollReveal>

        {/* ── Interactive Shopping Bag & Full-Stack Order Checkout ── */}
        <ScrollReveal direction="up" distance={24} delay={0.06}>
          <section
            id="cr-bag"
            className="scroll-mt-28 rounded-[24px] border border-[#E5E5EA] bg-white p-4 sm:p-6 shadow-xs"
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <IosIcon icon={ShoppingBag} color="green" size="row" />
                <div>
                  <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#111827]">
                    {profile.custom_texts?.booking_heading || 'Your Shopping Bag'}
                  </h2>
                  <p className="text-[12.5px] text-[#6B7280] tabular-nums">
                    {bagCount} {bagCount === 1 ? 'piece' : 'pieces'} · {formatPrice(bagTotal, storeCurrency)}
                  </p>
                </div>
              </div>
              {bagCount > 0 && (
                <button
                  type="button"
                  onClick={() => scrollToSection('cr-collection')}
                  className="text-[13px] font-semibold text-[#007AFF] hover:underline"
                >
                  + Add more
                </button>
              )}
            </div>

            {orderError && (
              <div
                role="alert"
                className="mb-4 rounded-2xl border border-[#FF3B30]/35 bg-[#FF3B30]/10 p-3.5 text-[13px] font-medium text-[#B42318]"
              >
                {orderError}
              </div>
            )}

            {orderNotice && (
              <div className="mb-4 flex items-start gap-3 rounded-2xl border border-[#34C759]/30 bg-[#34C759]/10 p-4">
                <IosIcon icon={CheckCircle2} color="green" size="row" />
                <div>
                  <p className="text-[14px] font-semibold text-[#111827]">
                    Order Request Confirmed · Ref {orderNotice}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[#3C3C43]">
                    Saved to {profile.business_name}&apos;s order desk. We&apos;ll confirm dispatch &amp; sizing shortly.
                  </p>
                </div>
              </div>
            )}

            {bagItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E5E5EA] bg-[#F9F9FB] p-6 text-center">
                <p className="text-[14px] font-medium text-[#3C3C43]">Your clothing bag is empty.</p>
                <p className="mt-1 text-[12.5px] text-[#6B7280]">
                  Tap any garment on the clothing rail or in the collection above to add it here.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="divide-y divide-[#E5E5EA] overflow-hidden rounded-2xl border border-[#E5E5EA] bg-[#F9F9FB]">
                  {bagItems.map(({ product, qty, unitPrice }) => (
                    <div key={product.id} className="flex items-center justify-between gap-3 p-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        {product.image_url?.trim() ? (
                          <img
                            src={product.image_url.trim()}
                            alt={product.name}
                            className="h-12 w-12 shrink-0 rounded-xl border border-[#E5E5EA] object-cover"
                          />
                        ) : (
                          <IosIcon icon={Shirt} color="blue" size="row" />
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-semibold text-[#111827]">{product.name}</p>
                          <p className="text-[12.5px] font-medium text-[#6B7280] tabular-nums">
                            {formatPrice(unitPrice, product.currency)} × {qty}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <div className="inline-flex items-center rounded-xl border border-[#E5E5EA] bg-white p-0.5">
                          <button
                            type="button"
                            onClick={() => updateBag(product.id, -1)}
                            aria-label={`Decrease quantity of ${product.name}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#1C1C1E] hover:bg-[#F2F2F7]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center text-[13px] font-semibold tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateBag(product.id, 1)}
                            aria-label={`Increase quantity of ${product.name}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#1C1C1E] hover:bg-[#F2F2F7]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => updateBag(product.id, -qty)}
                          aria-label={`Remove ${product.name} from bag`}
                          className="p-1.5 text-[#8E8E93] hover:text-[#FF3B30]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Size + Checkout Form */}
                <form onSubmit={handlePlaceOrder} className="space-y-3 rounded-2xl border border-[#E5E5EA] bg-[#F9F9FB] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[#1C1C1E]">Preferred Size</span>
                    <div className="flex gap-1.5">
                      {['S', 'M', 'L', 'XL'].map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setSizeNote(sz)}
                          className={`h-8 w-9 rounded-lg text-[12px] font-bold transition-colors ${
                            sizeNote === sz
                              ? 'bg-[#007AFF] text-white'
                              : 'border border-[#E5E5EA] bg-white text-[#3C3C43]'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Your full name *"
                      className="h-10 rounded-xl border border-[#E5E5EA] bg-white px-3.5 text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:border-[#007AFF] focus:outline-none"
                    />
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Phone / WhatsApp number *"
                      className="h-10 rounded-xl border border-[#E5E5EA] bg-white px-3.5 text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:border-[#007AFF] focus:outline-none"
                    />
                  </div>
                  <input
                    type="text"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Delivery address / Store pickup note (optional)"
                    className="h-10 w-full rounded-xl border border-[#E5E5EA] bg-white px-3.5 text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:border-[#007AFF] focus:outline-none"
                  />

                  <div className="flex items-center justify-between pt-1 text-[15px] font-bold text-[#111827] tabular-nums">
                    <span>Order Total</span>
                    <span>{formatPrice(bagTotal, storeCurrency)}</span>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#007AFF] px-4 text-[14.5px] font-semibold text-white hover:bg-[#0066D6] disabled:opacity-60 transition-colors"
                    >
                      <ShoppingBag className="h-4 w-4 text-white" />
                      <span>{submitting ? 'Placing Order…' : 'Place Order'}</span>
                    </button>
                    {waDigits && (
                      <a
                        href={buildWhatsappUrl(
                          `Hi ${profile.business_name}, I'd like to order (Size ${sizeNote}):\n${bagItems
                            .map((i) => `• ${i.product.name} × ${i.qty} — ${formatPrice(i.unitPrice * i.qty, i.product.currency)}`)
                            .join('\n')}\nTotal: ${formatPrice(bagTotal, storeCurrency)}${customerName ? `\nName: ${customerName}` : ''}`,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#34C759] px-4 text-[14px] font-semibold text-white hover:bg-[#2DB24D] transition-colors"
                      >
                        <MessageCircle className="h-4 w-4 text-white" />
                        <span>Order via WhatsApp</span>
                      </a>
                    )}
                  </div>
                </form>
              </div>
            )}

            {recentOrders.length > 0 && (
              <div className="mt-4 space-y-2 border-t border-[#E5E5EA] pt-4">
                <p className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#6B7280]">
                  Confirmed in this session
                </p>
                {recentOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E5EA] bg-[#F9F9FB] px-3.5 py-2.5 text-[13px]"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#111827]">
                        {ord.ref} · {ord.summary}
                      </p>
                      <p className="text-[12px] text-[#6B7280]">
                        {ord.customerName} · {ord.customerPhone}
                      </p>
                    </div>
                    <span className="shrink-0 font-bold text-[#111827] tabular-nums">
                      {formatPrice(ord.total, ord.currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </ScrollReveal>

        {/* ── Reviews ── */}
        {entitlements.canUseReviews && reviews.length > 0 && (
          <ScrollReveal direction="up" distance={24} delay={0.07}>
            <section className="rounded-[24px] border border-[#E5E5EA] bg-white p-4 sm:p-6 shadow-xs">
              <ReviewsSection reviews={reviews} />
            </section>
          </ScrollReveal>
        )}

        {/* ── Hours, Location & Store Map ── */}
        {entitlements.canUseContactLocation && (
          <ScrollReveal direction="up" distance={24} delay={0.08}>
            <section
              id="cr-visit"
              className="scroll-mt-28 rounded-[24px] border border-[#E5E5EA] bg-white p-4 sm:p-6 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-3">
                <IosIcon icon={MapPin} color="red" size="row" />
                <div>
                  <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[#111827]">
                    {profile.custom_texts?.contact_heading || 'Visit Our Store'}
                  </h2>
                  <p className="text-[12.5px] text-[#6B7280]">
                    {[profile.address, profile.city, profile.state].filter(Boolean).join(', ') || 'Store Hours & Directions'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#E5E5EA] bg-[#F9F9FB] p-4">
                  <div className="mb-2.5 flex items-center gap-2">
                    <IosIcon icon={Clock} color="orange" size="compact" />
                    <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#6B7280]">
                      Store Hours
                    </span>
                  </div>
                  <dl className="divide-y divide-[#E5E5EA]">
                    {hours.map((row, idx) => (
                      <div key={`${row.days}-${idx}`} className="flex items-center justify-between py-2 text-[13px]">
                        <dt className="font-medium text-[#3C3C43]">{row.days}</dt>
                        <dd className="font-semibold text-[#111827] tabular-nums">{row.hours}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className="overflow-hidden rounded-2xl border border-[#E5E5EA] bg-[#F9F9FB]">
                  <GoogleMapEmbed
                    query={buildMapQuery([profile.address, profile.city, profile.state]) || profile.business_name}
                    zoom={15}
                    className="h-36 w-full border-0"
                    title={`${profile.business_name} map`}
                  />
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 border-t border-[#E5E5EA] bg-white py-2.5 text-[13px] font-semibold text-[#007AFF] hover:bg-[#F2F2F7]"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    <span>Open Directions in Google Maps</span>
                  </a>
                </div>
              </div>

              {links.length > 0 && (
                <div className="pt-2">
                  <LinksList links={links} profile={profile} />
                </div>
              )}

              <ShareCard profile={profile} onShare={onShare} />
            </section>
          </ScrollReveal>
        )}
      </main>

      <SiteFooter profile={profile} />
    </div>
  );
};
