import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import QRCode from 'qrcode';
import { ProgressiveBlur } from '../common/ProgressiveBlur';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  Loader2,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  QrCode,
  Search,
  Share2,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type { LinkItem, Order, Product, Profile, Review } from '../../types';
import { StorageService } from '../../lib/storage';
import { resolveStorefrontSubmissionTargets } from '../../lib/orderScope';
import { usePlanEntitlements } from '../../lib/planLimits';
import { fetchPublicCafeTables, type CafeTableRow } from '../../lib/cafeTables';
import { toSafeHref } from '../../lib/safeUrl';
import { SiteFooter } from './TemplatePrimitives';

interface TableCafeLayoutProps {
  profile: Profile;
  products: Product[];
  links: LinkItem[];
  reviews: Review[];
  onSelectProduct: (p: Product) => void;
  onShare: () => void;
}

type MenuCategory = 'All' | 'Espresso' | 'Iced & Cold' | 'Bakery' | 'Kitchen';

interface CafeMenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  currency?: string;
  category: Exclude<MenuCategory, 'All'>;
  image: string;
  prepMinutes: number;
  veg: boolean;
  bestseller?: boolean;
}

interface CartEntry {
  item: CafeMenuItem;
  qty: number;
}

interface ConfirmedOrder {
  ref: string;
  tableLabel: string;
  items: CartEntry[];
  total: number;
  currency: string;
  customerName: string;
  notes: string;
  estimatedMinutes: number;
  simulated: boolean;
}

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const SPRING_PILL = { type: 'spring' as const, stiffness: 420, damping: 32, mass: 0.6 };

const CATEGORIES: MenuCategory[] = ['All', 'Espresso', 'Iced & Cold', 'Bakery', 'Kitchen'];

const STARTER_MENU: CafeMenuItem[] = [
  {
    id: 'flat-white',
    name: 'Signature Flat White',
    description: 'Double ristretto of single-origin Chikmagalur roast with velvety micro-foam.',
    price: 220,
    category: 'Espresso',
    image: '/images/roast-cafe/latte.webp',
    prepMinutes: 5,
    veg: true,
    bestseller: true,
  },
  {
    id: 'espresso-tonic',
    name: 'Orange Cold Brew Tonic',
    description: '18-hour cold brew layered over crisp botanical tonic and charred orange peel.',
    price: 260,
    category: 'Iced & Cold',
    image: '/images/roast-cafe/coldbrew.webp',
    prepMinutes: 4,
    veg: true,
    bestseller: true,
  },
  {
    id: 'almond-croissant',
    name: 'Twice-Baked Almond Croissant',
    description: 'Laminated cultured-butter pastry filled with warm frangipane & toasted almonds.',
    price: 240,
    category: 'Bakery',
    image: '/images/roast-cafe/croissant.webp',
    prepMinutes: 3,
    veg: true,
    bestseller: true,
  },
  {
    id: 'avo-sourdough',
    name: 'Sourdough Avocado Toast',
    description: 'House-baked sourdough, whipped avocado, soft poached egg, chili flakes & microgreens.',
    price: 340,
    category: 'Kitchen',
    image: '/images/roast-cafe/brunch.webp',
    prepMinutes: 10,
    veg: false,
  },
  {
    id: 'cinnamon-latte',
    name: 'Honey Cinnamon Cortado',
    description: 'Equal parts bold espresso and warm textured milk sweetened with forest honey.',
    price: 210,
    category: 'Espresso',
    image: '/images/roast-cafe/latte.webp',
    prepMinutes: 5,
    veg: true,
  },
  {
    id: 'iced-vanilla-brew',
    name: 'Salted Caramel Iced Latte',
    description: 'Chilled espresso over milk, sea-salt caramel reduction, and crystal ice.',
    price: 250,
    category: 'Iced & Cold',
    image: '/images/roast-cafe/coldbrew.webp',
    prepMinutes: 4,
    veg: true,
  },
];

const FALLBACK_IMAGES: Record<Exclude<MenuCategory, 'All'>, string> = {
  Espresso: '/images/roast-cafe/latte.webp',
  'Iced & Cold': '/images/roast-cafe/coldbrew.webp',
  Bakery: '/images/roast-cafe/croissant.webp',
  Kitchen: '/images/roast-cafe/brunch.webp',
};

function inferCategory(name: string, desc: string, rawCategory?: string): Exclude<MenuCategory, 'All'> {
  const hay = `${rawCategory || ''} ${name} ${desc}`.toLowerCase();
  if (/cold|iced|tonic|shake|smoothie|frappe|soda|cooler/.test(hay)) return 'Iced & Cold';
  if (/croissant|cake|pastry|bread|cookie|muffin|brownie|bake|tart|donut/.test(hay)) return 'Bakery';
  if (/toast|sandwich|burger|pasta|egg|breakfast|brunch|salad|bowl|wrap|pizza|maggi/.test(hay)) return 'Kitchen';
  return 'Espresso';
}

function readTableFromUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = (params.get('table') || params.get('t') || '').trim();
    if (!raw) return '';
    if (/^takeaway$/i.test(raw)) return 'Takeaway';
    const digits = raw.replace(/[^0-9a-zA-Z-]/g, '').slice(0, 12);
    return digits ? `Table ${digits}` : '';
  } catch {
    return '';
  }
}

function formatMoney(amount: number, currency?: string): string {
  const sym = !currency || currency === 'INR' ? '₹' : currency === 'USD' ? '$' : currency;
  return `${sym}${Number(amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

/**
 * Full-stack specialty café template with Table QR ordering:
 * - Reads `?table=N` from the scanned QR code URL automatically
 * - Animated category tabs, live search, veg filter, and interactive cart drawer
 * - Submits real orders directly to Supabase `public.orders` (tagged with Table #N)
 * - Includes an instant table QR preview modal for owners/demos
 */
export const TableCafeLayout: React.FC<TableCafeLayoutProps> = ({
  profile,
  products,
  links,
  reviews,
  onShare,
}) => {
  const { entitlements } = usePlanEntitlements(profile.plan);

  const [ownerTables, setOwnerTables] = useState<CafeTableRow[]>([]);
  const [selectedTable, setSelectedTable] = useState<string>(() => readTableFromUrl() || '');
  const [tablePickerOpen, setTablePickerOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrPreviewTable, setQrPreviewTable] = useState<string>('1');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const [activeCategory, setActiveCategory] = useState<MenuCategory>('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [cart, setCart] = useState<Record<string, CartEntry>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmed, setConfirmed] = useState<ConfirmedOrder | null>(null);

  const isPreviewProfile = profile.id.startsWith('preview_');

  useEffect(() => {
    let alive = true;
    const ownerProfileId = (profile as Profile & { owner_profile_id?: string }).owner_profile_id;
    void fetchPublicCafeTables(profile.id, ownerProfileId).then((rows) => {
      if (!alive) return;
      setOwnerTables(rows);
      const fromUrl = readTableFromUrl();
      if (rows.length > 0) {
        if (fromUrl) {
          const urlNumMatch = fromUrl.match(/(\d+)$/);
          const matched = urlNumMatch
            ? rows.find((r) => String(r.table_number) === urlNumMatch[1])
            : undefined;
          setSelectedTable(matched ? matched.label : rows[0].label);
        } else {
          setSelectedTable((prev) => prev || rows[0].label);
        }
      } else if (!isPreviewProfile) {
        setSelectedTable('Counter Pickup');
      }
    });
    return () => {
      alive = false;
    };
  }, [profile.id, isPreviewProfile, (profile as Profile & { owner_profile_id?: string }).owner_profile_id]);
  const availableTableOptions = useMemo(
    () =>
      ownerTables.length > 0
        ? ownerTables.map((t) => ({ number: t.table_number, label: t.label }))
        : isPreviewProfile
          ? Array.from({ length: 4 }, (_, i) => ({ number: i + 1, label: `Table ${i + 1}` }))
          : [{ number: 1, label: 'Counter Pickup' }],
    [ownerTables, isPreviewProfile],
  );

  const businessName = profile.business_name?.trim() || 'Roast & Hearth Café';
  const coverImage = profile.cover_url?.trim() || '/images/roast-cafe/hero.webp';
  const currency = products[0]?.currency || 'INR';
  const locationText = [profile.city, profile.state].filter(Boolean).join(', ') || 'Indiranagar, Bengaluru';
  const tableLabel = selectedTable || availableTableOptions[0]?.label || 'Table 1';
  const hasExplicitUrlTable = Boolean(readTableFromUrl());

  // Build menu from real available merchant products when configured; only use starter menu in preview mode.
  const menuItems: CafeMenuItem[] = useMemo(() => {
    const availableProducts = products.filter((p) => p.available !== false);
    if (availableProducts.length === 0) return isPreviewProfile ? STARTER_MENU : [];
    return availableProducts.map((p) => {
      const cat = inferCategory(p.name, p.description || '', p.category);
      const isVeg = !/chicken|bacon|egg|ham|fish|prawn|beef|pork|meat|tuna/i.test(
        `${p.name} ${p.description || ''}`,
      );
      return {
        id: p.id,
        name: p.name,
        description: p.description || 'Freshly prepared to order at the counter.',
        price: Number(p.price) || 0,
        currency: p.currency,
        category: cat,
        image: p.image_url?.trim() || FALLBACK_IMAGES[cat],
        prepMinutes: cat === 'Kitchen' ? 10 : cat === 'Bakery' ? 3 : 5,
        veg: isVeg,
      };
    });
  }, [products, isPreviewProfile]);

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (activeCategory !== 'All' && item.category !== activeCategory) return false;
      if (vegOnly && !item.veg) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [menuItems, activeCategory, vegOnly, searchQuery]);

  const cartEntries = useMemo(() => Object.values(cart), [cart]);
  const cartCount = useMemo(() => cartEntries.reduce((s, e) => s + e.qty, 0), [cartEntries]);
  const cartTotal = useMemo(
    () => cartEntries.reduce((s, e) => s + e.qty * e.item.price, 0),
    [cartEntries],
  );
  const maxPrepMinutes = useMemo(
    () => cartEntries.reduce((m, e) => Math.max(m, e.item.prepMinutes), 5),
    [cartEntries],
  );

  // Live QR preview generator for owners/demo visitors
  const qrTargetUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const url = new URL(window.location.href);
    url.searchParams.set('table', qrPreviewTable);
    return url.toString();
  }, [qrPreviewTable, qrModalOpen]);

  useEffect(() => {
    if (!qrModalOpen || !qrTargetUrl) return;
    QRCode.toDataURL(qrTargetUrl, {
      width: 360,
      margin: 1.5,
      color: { dark: '#1F1612', light: '#FFFFFF' },
      errorCorrectionLevel: 'H',
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [qrModalOpen, qrTargetUrl]);

  const addItem = (item: CafeMenuItem) => {
    setCart((prev) => ({
      ...prev,
      [item.id]: { item, qty: (prev[item.id]?.qty ?? 0) + 1 },
    }));
  };

  const decItem = (itemId: string) => {
    setCart((prev) => {
      const existing = prev[itemId];
      if (!existing) return prev;
      if (existing.qty <= 1) {
        const next = { ...prev };
        delete next[itemId];
        return next;
      }
      return { ...prev, [itemId]: { ...existing, qty: existing.qty - 1 } };
    });
  };

  const removeItem = (itemId: string) => {
    setCart((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (cartEntries.length === 0) return;

    const cleanName = customerName.trim();
    if (!cleanName) {
      setSubmitError('Please enter your name so our barista can serve your table.');
      return;
    }

    const isPreviewMode = !profile.id || profile.id.startsWith('preview_');
    const cleanPhone = customerPhone.trim();
    const tableTag = tableLabel === 'Takeaway' ? 'Takeaway' : tableLabel.replace(/^Table\s*/i, 'Table #');
    const fullNotes = [tableTag, orderNotes.trim()].filter(Boolean).join(' · ');
    const orderSummary = cartEntries
      .map((entry) => `${entry.qty}x ${entry.item.name}`)
      .join(', ');
    const ref = `CF-${Math.floor(1000 + Math.random() * 9000)}`;

    setSubmitting(true);
    try {
      if (!isPreviewMode) {
        const targets = resolveStorefrontSubmissionTargets(profile);
        const order: Order = {
          id:
            typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
              ? crypto.randomUUID()
              : `order_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          profile_id: targets.orderTargetId,
          customer_name: cleanName,
          customer_phone: cleanPhone || 'Walk-in',
          product_name: orderSummary,
          items: cartEntries.map((entry) => ({
            productId: entry.item.id,
            name: entry.item.name,
            quantity: entry.qty,
            price: entry.item.price,
          })),
          total_amount: cartTotal,
          total: cartTotal,
          status: 'pending',
          notes: fullNotes,
          created_at: new Date().toISOString(),
        };
        await StorageService.createOrder(order);
        StorageService.recordAnalyticsEvent(profile.id, 'product_click', {
          source: 'table_cafe_qr',
        }).catch(() => {});
      }

      setConfirmed({
        ref,
        tableLabel,
        items: cartEntries,
        total: cartTotal,
        currency,
        customerName: cleanName,
        notes: orderNotes.trim(),
        estimatedMinutes: maxPrepMinutes,
        simulated: isPreviewMode,
      });
      setCart({});
      setOrderNotes('');
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Could not place order right now. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappConfirmUrl =
    confirmed && profile.whatsapp && entitlements.canUseBookingAndWhatsappCta
      ? `https://wa.me/${profile.whatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
          `New Café Order (${confirmed.ref})\n${confirmed.tableLabel} · ${confirmed.customerName}\n` +
            confirmed.items.map((e) => `• ${e.qty}x ${e.item.name}`).join('\n') +
            `\nTotal: ${formatMoney(confirmed.total, confirmed.currency)}` +
            (confirmed.notes ? `\nNote: ${confirmed.notes}` : ''),
        )}`
      : null;

  return (
    <div
      className="min-h-screen bg-[#FAF5EF] text-[#1F1612] antialiased pb-28"
      style={{ fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif" }}
    >
      {/* Sticky Warm Glass Header with Live Table Pill */}
      <ProgressiveBlur edge="viewport-top" tone="neutral" className="z-30" />
      <header className="sticky top-0 z-40 bg-[#FAF5EF]/68 backdrop-blur-xl border-b border-[#1F1612]/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#2A1B14] text-[#F5E6D3] flex items-center justify-center shrink-0">
              <Coffee className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p
                className="text-[16px] sm:text-[17px] font-semibold leading-tight truncate text-[#1F1612]"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                {businessName}
              </p>
              <p className="text-[11px] text-[#7A6356] truncate hidden sm:block">
                Scan · Order · Fresh to your table
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => setTablePickerOpen(true)}
              className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-[12.5px] font-semibold border transition-colors cursor-pointer ${
                hasExplicitUrlTable || selectedTable
                  ? 'bg-[#C26D3A]/12 border-[#C26D3A]/30 text-[#8F471F]'
                  : 'bg-white border-[#1F1612]/12 text-[#1F1612] hover:border-[#C26D3A]/40'
              }`}
            >
              <UtensilsCrossed className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{tableLabel}</span>
            </motion.button>

            <button
              type="button"
              onClick={() => setQrModalOpen(true)}
              aria-label="Show table QR code"
              className="w-9 h-9 rounded-full bg-white border border-[#1F1612]/12 hover:bg-[#F3E9DD] flex items-center justify-center text-[#1F1612] transition-colors cursor-pointer"
            >
              <QrCode className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onShare}
              aria-label="Share cafe menu"
              className="w-9 h-9 rounded-full bg-white border border-[#1F1612]/12 hover:bg-[#F3E9DD] flex items-center justify-center text-[#1F1612] transition-colors cursor-pointer hidden sm:flex"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero with Subtle Entrance Animation */}
      <section className="relative overflow-hidden">
        <div className="relative h-[360px] sm:h-[430px] w-full">
          <motion.img
            initial={{ scale: 1.06 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1.0, ease: SMOOTH_EASE }}
            src={coverImage}
            alt={businessName}
            className="w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#1A110C]/88 via-[#1A110C]/35 to-[#1A110C]/15"
          />
          <div className="absolute inset-x-0 bottom-0 max-w-5xl mx-auto px-4 sm:px-6 pb-8 sm:pb-12">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: SMOOTH_EASE }}
              className="space-y-3"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-[12px] font-medium text-[#FAF3EA]">
                <span className="w-2 h-2 rounded-full bg-[#34C759]" aria-hidden="true" />
                <span>Open Now · Ordering directly for {tableLabel}</span>
              </div>

              <h1
                className="text-[34px] sm:text-[50px] font-semibold tracking-[-0.02em] leading-[1.06] text-[#FFF9F2] max-w-2xl"
                style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
              >
                {businessName}
              </h1>

              <p className="text-[14.5px] sm:text-[16px] text-[#EDE1D2] max-w-xl leading-[1.55]">
                {profile.description?.trim() ||
                  'Small-batch roasted coffee, laminated sourdough pastries, and warm all-day brunch — tap to order straight from your table.'}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                <a
                  href="#cafe-menu"
                  className="inline-flex items-center gap-1.5 h-11 px-5 rounded-full bg-[#C26D3A] hover:bg-[#AE5E2F] text-white text-[14px] font-semibold transition-colors shadow-sm"
                >
                  <span>Browse Menu</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => setQrModalOpen(true)}
                  className="inline-flex items-center gap-1.5 h-11 px-4 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white text-[13.5px] font-medium transition-colors cursor-pointer"
                >
                  <QrCode className="w-4 h-4" />
                  <span>Table QR</span>
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Info Strip */}
      <div className="bg-[#F2E9DE]/80 border-b border-[#1F1612]/10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-[13px] text-[#5B473B]">
          <div className="flex items-center gap-4 flex-wrap">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#C26D3A]" aria-hidden="true" />
              {locationText}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#C26D3A]" aria-hidden="true" />
              Avg prep: 5–10 mins
            </span>
          </div>
          <span className="inline-flex items-center gap-1 font-semibold text-[#1F1612]">
            <Star className="w-3.5 h-3.5 fill-[#C26D3A] text-[#C26D3A]" aria-hidden="true" />
            4.9 ({reviews.length > 0 ? reviews.length : 180}+ reviews)
          </span>
        </div>
      </div>

      {/* Menu Section */}
      <main id="cafe-menu" className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        {/* Search + Filters */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#8C7262] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search espresso, croissant, toast..."
                aria-label="Search menu"
                className="w-full h-11 pl-10 pr-4 rounded-2xl bg-white border border-[#1F1612]/12 text-[14px] text-[#1F1612] placeholder:text-[#9A8476] outline-none focus:border-[#C26D3A] focus:ring-2 focus:ring-[#C26D3A]/20 transition-all"
              />
            </div>

            <button
              type="button"
              onClick={() => setVegOnly((v) => !v)}
              aria-pressed={vegOnly}
              className={`inline-flex items-center gap-2 h-11 px-4 rounded-2xl border text-[13.5px] font-medium transition-colors cursor-pointer shrink-0 ${
                vegOnly
                  ? 'bg-[#15803D]/12 border-[#15803D]/35 text-[#15803D]'
                  : 'bg-white border-[#1F1612]/12 text-[#4D3B31] hover:bg-[#F3E9DD]'
              }`}
            >
              <span
                className={`w-3.5 h-3.5 rounded-sm border-2 flex items-center justify-center ${
                  vegOnly ? 'border-[#15803D]' : 'border-[#8C7262]'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${vegOnly ? 'bg-[#15803D]' : 'bg-[#8C7262]'}`} />
              </span>
              Veg Only
            </button>
          </div>

          {/* Animated Sliding Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar" role="tablist" aria-label="Menu categories">
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(cat)}
                  className={`relative px-4 h-10 rounded-full text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active ? 'text-white' : 'text-[#5B473B] hover:text-[#1F1612]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="cafe-category-pill"
                      transition={SPRING_PILL}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-[#2A1B14]"
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Menu Grid */}
        {filteredMenu.length === 0 ? (
          <div className="py-16 text-center rounded-3xl bg-white/70 border border-[#1F1612]/10">
            <Coffee className="w-8 h-8 text-[#C26D3A] mx-auto mb-2 opacity-70" />
            <p className="text-[16px] font-semibold text-[#1F1612]">
              {menuItems.length === 0 ? 'Menu coming soon' : 'No dishes match your filter'}
            </p>
            <p className="text-[13.5px] text-[#7A6356] mt-1">
              {menuItems.length === 0
                ? 'No items are currently available to order.'
                : 'Try another category or clear your search.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredMenu.map((item, idx) => {
              const qty = cart[item.id]?.qty ?? 0;
              return (
                <motion.article
                  key={item.id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.24), ease: SMOOTH_EASE }}
                  className="group flex flex-col rounded-3xl bg-white border border-[#1F1612]/10 overflow-hidden shadow-[0_2px_10px_rgba(31,22,18,0.04)] hover:shadow-[0_12px_28px_rgba(31,22,18,0.08)] transition-shadow"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#EFE6DB]">
                    <img
                      src={item.image}
                      alt={item.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span
                        title={item.veg ? 'Vegetarian' : 'Contains egg/non-veg'}
                        className={`w-5 h-5 rounded-md bg-white/95 border-2 flex items-center justify-center ${
                          item.veg ? 'border-[#15803D]' : 'border-[#B45309]'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${item.veg ? 'bg-[#15803D]' : 'bg-[#B45309]'}`}
                        />
                      </span>
                      {item.bestseller && (
                        <span className="px-2 py-0.5 rounded-full bg-[#2A1B14]/90 text-[#F7E8D6] text-[10.5px] font-semibold tracking-wide">
                          Bestseller
                        </span>
                      )}
                    </div>
                    <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-sm text-white text-[11px] font-medium tabular-nums">
                      ~{item.prepMinutes}m
                    </span>
                  </div>

                  <div className="p-4 sm:p-5 flex-1 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <h2
                        className="text-[18px] font-semibold text-[#1F1612] leading-snug"
                        style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                      >
                        {item.name}
                      </h2>
                    </div>
                    <p className="mt-1.5 text-[13.5px] text-[#7A6356] leading-[1.5] flex-1">
                      {item.description}
                    </p>

                    <div className="mt-4 pt-3 border-t border-[#1F1612]/8 flex items-center justify-between gap-3">
                      <span className="text-[18px] font-bold text-[#1F1612] tabular-nums">
                        {formatMoney(item.price, item.currency)}
                      </span>

                      {qty === 0 ? (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.92 }}
                          onClick={() => addItem(item)}
                          className="inline-flex items-center gap-1 h-9 px-4 rounded-full bg-[#C26D3A] hover:bg-[#AE5E2F] text-white text-[13px] font-semibold transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add
                        </motion.button>
                      ) : (
                        <motion.div
                          initial={{ scale: 0.9, opacity: 0.8 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="inline-flex items-center gap-2 h-9 px-1.5 rounded-full bg-[#2A1B14] text-white"
                        >
                          <button
                            type="button"
                            onClick={() => decItem(item.id)}
                            aria-label={`Remove one ${item.name}`}
                            className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-[13.5px] font-bold tabular-nums min-w-[18px] text-center">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => addItem(item)}
                            aria-label={`Add one more ${item.name}`}
                            className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </motion.div>
                      )}
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}

        {/* Quick Links (if merchant added any) */}
        {links.length > 0 && (
          <div className="pt-4 flex flex-wrap gap-2">
            {links.slice(0, 4).map((l) => {
              const safeHref = toSafeHref(l.url);
              if (!safeHref) return null;
              return (
                <a
                  key={l.id}
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-white border border-[#1F1612]/12 text-[13px] font-medium text-[#1F1612] hover:bg-[#F2E9DE] transition-colors"
                >
                  {l.title}
                </a>
              );
            })}
          </div>
        )}
      </main>

      <div className="border-t border-[#1F1612]/10 mt-6">
        <SiteFooter profile={profile} />
      </div>

      {/* Floating Bottom Cart Bar */}
      <AnimatePresence>
        {cartCount > 0 && !cartOpen && !confirmed && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            className="fixed bottom-4 inset-x-4 z-40 max-w-md mx-auto"
          >
            <button
              type="button"
              onClick={() => {
                setSubmitError('');
                setCartOpen(true);
              }}
              className="w-full h-14 px-5 rounded-2xl bg-[#2A1B14] hover:bg-[#3A271E] text-white shadow-[0_14px_32px_rgba(31,22,18,0.28)] flex items-center justify-between gap-3 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-xl bg-[#C26D3A] text-white text-[13px] font-bold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
                <div className="text-left leading-tight">
                  <p className="text-[14px] font-semibold">View Order · {tableLabel}</p>
                  <p className="text-[11.5px] text-[#E6D5C3]">Ready in ~{maxPrepMinutes} mins</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-[15px] font-bold tabular-nums">
                <span>{formatMoney(cartTotal, currency)}</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slide-Up Cart & Checkout Drawer */}
      <AnimatePresence>
        {cartOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-label="Your cafe order">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCartOpen(false)}
              className="absolute inset-0 bg-[#1A110C]/55 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handlePlaceOrder}
              initial={{ y: '100%', opacity: 0.9 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0.9 }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative w-full sm:max-w-lg max-h-[90vh] bg-[#FAF5EF] rounded-t-3xl sm:rounded-3xl overflow-y-auto p-5 sm:p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2
                    className="text-[22px] font-semibold text-[#1F1612]"
                    style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                  >
                    Your Order
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTablePickerOpen(true)}
                    className="text-[12.5px] font-semibold text-[#C26D3A] hover:underline inline-flex items-center gap-1 mt-0.5 cursor-pointer"
                  >
                    <UtensilsCrossed className="w-3 h-3" />
                    Serving to {tableLabel} (change)
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  aria-label="Close cart"
                  className="w-9 h-9 rounded-full bg-white border border-[#1F1612]/12 flex items-center justify-center text-[#1F1612] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Cart Items */}
              <div className="rounded-2xl bg-white border border-[#1F1612]/10 divide-y divide-[#1F1612]/8">
                {cartEntries.map(({ item, qty }) => (
                  <div key={item.id} className="p-3.5 flex items-center gap-3">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-12 h-12 rounded-xl object-cover shrink-0 bg-[#EFE6DB]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-semibold text-[#1F1612] truncate">{item.name}</p>
                      <p className="text-[12.5px] text-[#7A6356] tabular-nums">
                        {formatMoney(item.price, item.currency)} × {qty}
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => decItem(item.id)}
                        className="w-7 h-7 rounded-full bg-[#F2E9DE] flex items-center justify-center text-[#1F1612] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-[13px] font-bold tabular-nums w-4 text-center">{qty}</span>
                      <button
                        type="button"
                        onClick={() => addItem(item)}
                        className="w-7 h-7 rounded-full bg-[#F2E9DE] flex items-center justify-center text-[#1F1612] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="w-7 h-7 rounded-full hover:bg-[#FF3B30]/10 flex items-center justify-center text-[#8E8E93] hover:text-[#FF3B30] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Guest Details */}
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your name *"
                    aria-label="Your name"
                    className="h-11 px-3.5 rounded-xl bg-white border border-[#1F1612]/14 text-[14px] outline-none focus:border-[#C26D3A]"
                  />
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Phone (optional)"
                    aria-label="Phone number"
                    className="h-11 px-3.5 rounded-xl bg-white border border-[#1F1612]/14 text-[14px] outline-none focus:border-[#C26D3A]"
                  />
                </div>
                <textarea
                  rows={2}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Kitchen note (e.g. oat milk, less sugar, extra hot)..."
                  aria-label="Kitchen note"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#1F1612]/14 text-[14px] outline-none focus:border-[#C26D3A] resize-none"
                />
              </div>

              {submitError && (
                <p className="text-[13px] font-medium text-[#FF3B30] bg-[#FF3B30]/8 rounded-xl px-3.5 py-2">
                  {submitError}
                </p>
              )}

              <div className="pt-2 border-t border-[#1F1612]/10 space-y-3">
                <div className="flex items-center justify-between text-[15px]">
                  <span className="text-[#6B5649] font-medium">Total ({cartCount} items)</span>
                  <span className="text-[20px] font-bold text-[#1F1612] tabular-nums">
                    {formatMoney(cartTotal, currency)}
                  </span>
                </div>

                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.98 }}
                  disabled={submitting}
                  className="w-full h-12 rounded-2xl bg-[#C26D3A] hover:bg-[#AE5E2F] disabled:opacity-60 text-white text-[15px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending to kitchen...
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      Place Order for {tableLabel}
                    </>
                  )}
                </motion.button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Order Confirmed Ticket Modal */}
      <AnimatePresence>
        {confirmed && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Order confirmed">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#1A110C]/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              className="relative w-full max-w-sm rounded-3xl bg-[#FFFBF6] p-6 text-center shadow-2xl space-y-4"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 450, damping: 20 }}
                className="w-16 h-16 rounded-full bg-[#34C759]/15 text-[#15803D] mx-auto flex items-center justify-center"
              >
                <CheckCircle2 className="w-9 h-9" />
              </motion.div>

              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#C26D3A]">
                  {confirmed.simulated ? 'Preview Simulation' : 'Sent to Kitchen'}
                </p>
                <h2
                  className="text-[26px] font-semibold text-[#1F1612] mt-1"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                >
                  Order Confirmed
                </h2>
                <p className="text-[13.5px] text-[#7A6356] mt-1">
                  Ref <span className="font-mono font-semibold text-[#1F1612]">{confirmed.ref}</span> ·{' '}
                  <span className="font-semibold text-[#1F1612]">{confirmed.tableLabel}</span>
                </p>
              </div>

              <div className="rounded-2xl bg-[#F4ECE1] p-3.5 text-left text-[13px] space-y-1.5">
                {confirmed.items.map(({ item, qty }) => (
                  <div key={item.id} className="flex justify-between gap-2 text-[#3B2C23]">
                    <span>{qty}× {item.name}</span>
                    <span className="font-semibold tabular-nums">
                      {formatMoney(item.price * qty, item.currency)}
                    </span>
                  </div>
                ))}
                <div className="pt-2 mt-2 border-t border-[#1F1612]/10 flex justify-between font-bold text-[#1F1612]">
                  <span>Total</span>
                  <span className="tabular-nums">{formatMoney(confirmed.total, confirmed.currency)}</span>
                </div>
              </div>

              <p className="text-[12.5px] text-[#7A6356] flex items-center justify-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#C26D3A]" />
                Estimated ready in ~{confirmed.estimatedMinutes} minutes
              </p>

              <div className="space-y-2 pt-1">
                {whatsappConfirmUrl && (
                  <a
                    href={whatsappConfirmUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-11 rounded-xl bg-[#25D366] text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-4 h-4 fill-current" />
                    Send Copy on WhatsApp
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setConfirmed(null);
                    setCartOpen(false);
                  }}
                  className="w-full h-11 rounded-xl bg-[#2A1B14] text-white text-[14px] font-semibold cursor-pointer"
                >
                  Back to Menu
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Table Selector Modal */}
      <AnimatePresence>
        {tablePickerOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Select your table">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setTablePickerOpen(false)}
              className="absolute inset-0 bg-[#1A110C]/55 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="relative w-full max-w-sm rounded-3xl bg-[#FFFBF6] p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3
                  className="text-[20px] font-semibold text-[#1F1612]"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                >
                  Choose Your Table
                </h3>
                <button
                  type="button"
                  onClick={() => setTablePickerOpen(false)}
                  className="w-8 h-8 rounded-full bg-[#F2E9DE] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2 max-h-64 overflow-y-auto pr-1">
                {availableTableOptions.map((t) => {
                  const active = tableLabel === t.label;
                  return (
                    <button
                      key={t.number}
                      type="button"
                      onClick={() => {
                        setSelectedTable(t.label);
                        setTablePickerOpen(false);
                      }}
                      className={`min-h-11 px-2 py-1.5 rounded-xl text-[12.5px] font-semibold transition-colors cursor-pointer truncate ${
                        active
                          ? 'bg-[#C26D3A] text-white'
                          : 'bg-[#F2E9DE] text-[#1F1612] hover:bg-[#E7DAC9]'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedTable('Takeaway');
                  setTablePickerOpen(false);
                }}
                className={`w-full h-11 rounded-xl text-[13.5px] font-semibold border transition-colors cursor-pointer ${
                  tableLabel === 'Takeaway'
                    ? 'bg-[#2A1B14] text-white border-[#2A1B14]'
                    : 'bg-white text-[#1F1612] border-[#1F1612]/14 hover:bg-[#F2E9DE]'
                }`}
              >
                {tableLabel === 'Takeaway' && <Check className="inline w-4 h-4 mr-1.5" />}
                Takeaway / Pickup
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Instant Table QR Preview Modal */}
      <AnimatePresence>
        {qrModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Table QR code preview">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setQrModalOpen(false)}
              className="absolute inset-0 bg-[#1A110C]/55 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="relative w-full max-w-xs rounded-3xl bg-[#FFFBF6] p-6 text-center shadow-2xl space-y-4"
            >
              <button
                type="button"
                onClick={() => setQrModalOpen(false)}
                aria-label="Close QR modal"
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#F2E9DE] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C26D3A]">
                  Scan to Order
                </p>
                <h3
                  className="text-[22px] font-semibold text-[#1F1612] mt-0.5"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                >
                  Table {qrPreviewTable}
                </h3>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-[#1F1612]/10 inline-block">
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt={`QR code for Table ${qrPreviewTable}`} className="w-44 h-44 mx-auto" />
                ) : (
                  <div className="w-44 h-44 flex items-center justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#C26D3A]" />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-center gap-1.5">
                {['1', '2', '3', '4', '5'].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setQrPreviewTable(n)}
                    className={`w-9 h-9 rounded-xl text-[12.5px] font-semibold cursor-pointer ${
                      qrPreviewTable === n
                        ? 'bg-[#2A1B14] text-white'
                        : 'bg-[#F2E9DE] text-[#1F1612]'
                    }`}
                  >
                    T{n}
                  </button>
                ))}
              </div>

              <p className="text-[12px] text-[#7A6356]">
                Guests scanning this QR open the menu with <strong>Table {qrPreviewTable}</strong> pre-selected. Owners can print all tables from Dashboard → QR &amp; Share.
              </p>

              {profile.phone && (
                <a
                  href={`tel:${profile.phone.replace(/[^0-9+]/g, '')}`}
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#C26D3A]"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Need help? Call staff
                </a>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
