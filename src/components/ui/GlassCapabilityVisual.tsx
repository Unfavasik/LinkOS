import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { displaySlugUrl } from '../../lib/siteConfig';
import {
  Activity,
  BadgeCheck,
  BarChart3,
  Bell,
  Check,
  Clock,
  Cloud,
  Copy,
  CreditCard,
  Edit3,
  Eye,
  FolderOpen,
  Globe,
  Headset,
  Instagram,
  Layers,
  LayoutGrid,
  Link2,
  Lock,
  MapPin,
  MessageCircle,
  Minus,
  Navigation,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Sparkles,
  Star,
  Store,
  Type,
  Users,
  Wifi,
} from 'lucide-react';
import { IosIcon, type IosIconColor } from '../common/IosIcon';

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const SPRING_SNAP = { type: 'spring' as const, stiffness: 440, damping: 32, mass: 0.65 };

export interface GlassCapabilityVisualProps {
  figureId: string;
  size?: 'compact' | 'card' | 'stage';
  interactive?: boolean;
  className?: string;
}

const STAGE_TINTS: Record<string, string> = {
  storefront: 'ios-glass-stage--storefront',
  catalog: 'ios-glass-stage--catalog',
  reach: 'ios-glass-stage--reach',
  workspace: 'ios-glass-stage--workspace',
  security: 'ios-glass-stage--security',
};

function getPillarGroup(figureId: string): 'storefront' | 'catalog' | 'reach' | 'workspace' | 'security' {
  if (['phone', 'riffle', 'exploded', 'format', 'loupe', 'stack', 'elevator'].includes(figureId)) return 'storefront';
  if (['basket', 'turntable', 'rail', 'sieve', 'slow', 'drawer'].includes(figureId)) return 'catalog';
  if (['hub', 'dish', 'router', 'patch', 'plug', 'relay', 'settle'].includes(figureId)) return 'reach';
  if (['plot', 'terrain', 'phosphor', 'laptop', 'keyboard', 'branches', 'rebuild', 'query'].includes(figureId)) return 'workspace';
  return 'security';
}

export function getCapabilityIcon(figureId: string): { icon: React.ElementType; color: IosIconColor } {
  switch (figureId) {
    case 'phone': return { icon: Store, color: 'blue' };
    case 'riffle': return { icon: LayoutGrid, color: 'purple' };
    case 'exploded': return { icon: Layers, color: 'indigo' };
    case 'format': return { icon: Type, color: 'blue' };
    case 'loupe': return { icon: Eye, color: 'teal' };
    case 'stack': return { icon: Sparkles, color: 'orange' };
    case 'elevator': return { icon: Sliders, color: 'blue' };
    case 'basket': return { icon: ShoppingBag, color: 'green' };
    case 'turntable': return { icon: Star, color: 'orange' };
    case 'rail': return { icon: LayoutGrid, color: 'purple' };
    case 'sieve': return { icon: Sliders, color: 'teal' };
    case 'slow': return { icon: Clock, color: 'orange' };
    case 'drawer': return { icon: FolderOpen, color: 'blue' };
    case 'hub': return { icon: QrCode, color: 'blue' };
    case 'dish': return { icon: MapPin, color: 'green' };
    case 'router': return { icon: Globe, color: 'indigo' };
    case 'patch': return { icon: MessageCircle, color: 'green' };
    case 'plug': return { icon: Link2, color: 'purple' };
    case 'relay': return { icon: Bell, color: 'orange' };
    case 'settle': return { icon: BadgeCheck, color: 'blue' };
    case 'plot': return { icon: BarChart3, color: 'blue' };
    case 'terrain': return { icon: Activity, color: 'teal' };
    case 'phosphor': return { icon: Sparkles, color: 'green' };
    case 'laptop': return { icon: LayoutGrid, color: 'indigo' };
    case 'keyboard': return { icon: Edit3, color: 'blue' };
    case 'branches': return { icon: Sliders, color: 'purple' };
    case 'rebuild': return { icon: RefreshCw, color: 'teal' };
    case 'query': return { icon: Headset, color: 'green' };
    case 'vault': return { icon: ShieldCheck, color: 'blue' };
    case 'padlock': return { icon: Lock, color: 'indigo' };
    case 'lockers': return { icon: Users, color: 'teal' };
    case 'cabinet': return { icon: Cloud, color: 'blue' };
    case 'terminal': return { icon: Activity, color: 'gray' };
    default: return { icon: Sparkles, color: 'blue' };
  }
}

export function isInteractivePreview(figureId: string): boolean {
  return [
    'phone',
    'riffle',
    'exploded',
    'stack',
    'elevator',
    'basket',
    'sieve',
    'hub',
    'plot',
    'terrain',
    'phosphor',
    'branches',
    'rebuild',
  ].includes(figureId);
}

/* ── 1. Mobile-First Storefront Layers (Interactive Mini iOS Glass Phone) ── */
const MobileStorefrontPreview: React.FC<{ interactive?: boolean; isStage?: boolean }> = ({
  interactive = false,
  isStage = false,
}) => {
  const [tab, setTab] = useState<'menu' | 'hours' | 'reviews'>('menu');

  return (
    <div
      className={`w-full mx-auto rounded-[26px] border border-white/95 bg-white/86 backdrop-blur-2xl p-3 transition-transform ${
        isStage ? 'max-w-[292px]' : 'max-w-[252px]'
      }`}
      style={{
        boxShadow:
          '0 22px 44px -18px rgba(15, 35, 66, 0.24), 0 6px 16px -6px rgba(0, 122, 255, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.98)',
      }}
    >
      {/* Authentic iOS status strip + dynamic island pill */}
      <div className="flex items-center justify-between px-1.5 pb-2 text-[10px] font-semibold text-[#1C1C1E]">
        <span className="tabular-nums">9:41</span>
        <span className="w-14 h-3 rounded-full bg-[#1C1C1E]/90" aria-hidden="true" />
        <span className="inline-flex items-center gap-1 text-[#3C3C43]">
          <Wifi className="w-2.5 h-2.5" aria-hidden="true" />
          <span className="text-[9px] font-bold">5G</span>
        </span>
      </div>

      {/* Hero Storefront Cover */}
      <div className={`relative rounded-[16px] overflow-hidden ${isStage ? 'h-24' : 'h-20'}`}>
        <img
          src="/images/cafe/cover.webp"
          alt="Urban Brew Café"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="ios-glass-photo-scrim absolute inset-0" />
        <div className="absolute top-2 right-2 rounded-full bg-black/35 backdrop-blur-md border border-white/25 px-2 py-0.5 text-[9.5px] font-semibold text-white tabular-nums">
          0.4s load
        </div>
        <div className="absolute bottom-2 left-2.5 right-2.5 flex items-end justify-between text-white">
          <div className="min-w-0">
            <p className="text-[12.5px] font-bold leading-tight truncate flex items-center gap-1">
              Urban Brew Café
              <BadgeCheck className="w-3.5 h-3.5 text-[#34C759] shrink-0" />
            </p>
            <p className="text-[10px] text-white/88 truncate">Artisan Coffee · Open until 10:30 PM</p>
          </div>
        </div>
      </div>

      {/* Quick Action Bar */}
      <div className="mt-2.5 grid grid-cols-3 gap-1.5">
        <div className="rounded-xl bg-[#34C759]/14 border border-[#34C759]/25 py-1.5 text-center text-[10px] font-semibold text-[#1D7A34] flex items-center justify-center gap-1">
          <MessageCircle className="w-3 h-3" /> WhatsApp
        </div>
        <div className="rounded-xl bg-[#007AFF]/12 border border-[#007AFF]/20 py-1.5 text-center text-[10px] font-semibold text-[#007AFF] flex items-center justify-center gap-1">
          <Phone className="w-3 h-3" /> Call
        </div>
        <div className="rounded-xl bg-white/85 border border-black/[0.06] py-1.5 text-center text-[10px] font-semibold text-[#3C3C43] flex items-center justify-center gap-1">
          <Navigation className="w-3 h-3 text-[#007AFF]" /> Maps
        </div>
      </div>

      {/* Interactive Mini Segmented Tabs */}
      {isStage && (
        <div className="mt-2.5 grid grid-cols-3 gap-1 p-0.5 rounded-xl bg-black/[0.05] text-[10.5px] font-semibold">
          {(['menu', 'hours', 'reviews'] as const).map((t) => {
            const active = tab === t;
            return (
              <button
                key={t}
                type="button"
                disabled={!interactive}
                onClick={() => interactive && setTab(t)}
                className={`relative py-1 rounded-[9px] capitalize transition-colors ${
                  active ? 'text-[#111827]' : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mini-phone-tab-thumb"
                    transition={SPRING_SNAP}
                    className="absolute inset-0 rounded-[9px] bg-white shadow-xs -z-0"
                  />
                )}
                <span className="relative z-10">{t}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Content Layer */}
      <AnimatePresence mode="wait">
        {tab === 'menu' ? (
          <motion.div
            key="menu"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: SMOOTH_EASE }}
            className="mt-2.5 space-y-1.5"
          >
            {[
              { name: 'Iced Caramel Latte', note: 'Bestseller', price: '₹160' },
              { name: 'Butter Croissant', note: 'Fresh baked', price: '₹140' },
            ].map((row) => (
              <div
                key={row.name}
                className="flex items-center justify-between gap-2 rounded-xl bg-white/85 border border-black/[0.05] px-2.5 py-1.5"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[#1C1C1E] truncate">{row.name}</p>
                  {isStage && <p className="text-[9.5px] text-[#6B7280]">{row.note}</p>}
                </div>
                <span className="text-[11px] font-bold text-[#007AFF] tabular-nums shrink-0">{row.price}</span>
              </div>
            ))}
          </motion.div>
        ) : tab === 'hours' ? (
          <motion.div
            key="hours"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: SMOOTH_EASE }}
            className="mt-2.5 space-y-1.5 text-[11px]"
          >
            <div className="flex items-center justify-between rounded-xl bg-white/85 border border-black/[0.05] px-2.5 py-2">
              <span className="font-medium text-[#1C1C1E]">Mon – Fri</span>
              <span className="font-semibold text-[#248A3D] tabular-nums">8:00 AM – 10:30 PM</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white/85 border border-black/[0.05] px-2.5 py-2">
              <span className="font-medium text-[#1C1C1E]">Sat – Sun</span>
              <span className="font-semibold text-[#007AFF] tabular-nums">9:00 AM – 11:00 PM</span>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="reviews"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: SMOOTH_EASE }}
            className="mt-2.5 rounded-xl bg-white/85 border border-black/[0.05] p-2.5 text-[11px]"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#111827] flex items-center gap-1 tabular-nums">
                <Star className="w-3 h-3 fill-[#FF9500] text-[#FF9500]" /> 4.9 / 5.0
              </span>
              <span className="text-[10px] text-[#6B7280] tabular-nums">184 verified</span>
            </div>
            <p className="mt-1 text-[10.5px] text-[#3C3C43] leading-snug">
              “Scanned the table QR and ordered in 15 seconds. Super fast!”
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ── 2. 50+ Industry Templates (Interactive Theme Switcher Deck) ── */
const THEME_CARDS = [
  { id: 'cafe', name: 'Café', handle: 'urbanbrew', img: '/images/cafe/cover.webp', dot: '#FF9500', accent: 'Warm Espresso' },
  { id: 'salon', name: 'Salon', handle: 'glowstudio', img: '/images/cards/salon.webp', dot: '#AF52DE', accent: 'Studio Rose' },
  { id: 'auto', name: 'Auto', handle: 'drivehub', img: '/images/cards/car.webp', dot: '#007AFF', accent: 'Cobalt Pro' },
];

const ThemeDeckPreview: React.FC<{ interactive?: boolean; isStage?: boolean }> = ({
  interactive = false,
  isStage = false,
}) => {
  const [selectedId, setSelectedId] = useState('cafe');
  const active = THEME_CARDS.find((c) => c.id === selectedId) ?? THEME_CARDS[0];

  return (
    <div className={`w-full mx-auto space-y-2.5 ${isStage ? 'max-w-[300px]' : 'max-w-[264px]'}`}>
      <div className="grid grid-cols-3 gap-2">
        {THEME_CARDS.map((card) => {
          const isSelected = card.id === selectedId;
          return (
            <button
              key={card.id}
              type="button"
              disabled={!interactive}
              onClick={() => interactive && setSelectedId(card.id)}
              className={`rounded-2xl overflow-hidden border bg-white/88 backdrop-blur-xl text-left transition-all ${
                isSelected
                  ? 'border-[#007AFF] ring-2 ring-[#007AFF]/22 -translate-y-1'
                  : 'border-white/92 opacity-88 hover:opacity-100'
              }`}
            >
              <div className={`overflow-hidden ${isStage ? 'h-16' : 'h-14'}`}>
                <img src={card.img} alt={card.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              </div>
              <div className="p-2 flex items-center justify-between">
                <span className="text-[10.5px] font-semibold text-[#1C1C1E]">{card.name}</span>
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: card.dot }} />
              </div>
            </button>
          );
        })}
      </div>
      <div className="rounded-xl border border-white/92 bg-white/86 backdrop-blur-xl px-3.5 py-2.5 flex items-center justify-between text-[11.5px]">
        <span className="font-mono text-[#1C1C1E] truncate">{displaySlugUrl(active.handle)}</span>
        <span className="font-semibold text-[#007AFF] shrink-0">{active.accent}</span>
      </div>
    </div>
  );
};

/* ── 3. Visual Section Editor (Interactive Apple iOS Toggle Stack) ── */
const SectionLayersPreview: React.FC<{ interactive?: boolean; isStage?: boolean }> = ({
  interactive = false,
  isStage = false,
}) => {
  const [enabled, setEnabled] = useState<Record<string, boolean>>({
    cover: true,
    menu: true,
    maps: true,
    reviews: false,
  });

  const layers = [
    { key: 'cover', label: 'Hero Cover & Hours', color: 'blue' as IosIconColor, icon: Store },
    { key: 'menu', label: 'Photo Menu & Prices', color: 'orange' as IosIconColor, icon: ShoppingBag },
    { key: 'maps', label: 'Google Maps Embed', color: 'green' as IosIconColor, icon: MapPin },
    { key: 'reviews', label: 'Customer Reviews', color: 'purple' as IosIconColor, icon: Star },
  ];

  const activeCount = Object.values(enabled).filter(Boolean).length;

  return (
    <div
      className={`w-full mx-auto rounded-[22px] border border-white/95 bg-white/86 backdrop-blur-2xl p-3 space-y-2 ${
        isStage ? 'max-w-[292px]' : 'max-w-[258px]'
      }`}
    >
      <div className="flex items-center justify-between px-1 pb-0.5 text-[11px]">
        <span className="font-semibold text-[#111827]">Storefront Blocks</span>
        <span className="font-mono font-semibold text-[#007AFF] tabular-nums">{activeCount} of 4 live</span>
      </div>
      {layers.map((layer) => {
        const on = enabled[layer.key];
        return (
          <button
            key={layer.key}
            type="button"
            disabled={!interactive}
            onClick={() => interactive && setEnabled((prev) => ({ ...prev, [layer.key]: !prev[layer.key] }))}
            className="w-full flex items-center gap-2.5 rounded-xl bg-white/88 border border-black/[0.05] px-2.5 py-2 text-left transition-colors hover:bg-white"
          >
            <IosIcon icon={layer.icon} color={layer.color} size="compact" />
            <span className={`text-[11.5px] font-semibold flex-1 truncate ${on ? 'text-[#1C1C1E]' : 'text-[#8E8E93]'}`}>
              {layer.label}
            </span>
            <span
              className={`w-8 h-[18px] rounded-full p-0.5 flex items-center transition-colors shrink-0 ${
                on ? 'bg-[#34C759]' : 'bg-[#D1D1D6]'
              }`}
            >
              <motion.span
                layout
                transition={SPRING_SNAP}
                className={`w-3.5 h-3.5 rounded-full bg-white shadow-xs ${on ? 'ml-auto' : ''}`}
              />
            </span>
          </button>
        );
      })}
    </div>
  );
};

/* ── 4. Typography & Preview Inspector ── */
const TypographyPreview: React.FC<{ isStage?: boolean }> = ({ isStage = false }) => (
  <div
    className={`w-full mx-auto rounded-[22px] border border-white/95 bg-white/86 backdrop-blur-2xl p-4 space-y-3 ${
      isStage ? 'max-w-[292px]' : 'max-w-[258px]'
    }`}
  >
    <div className="flex items-baseline justify-between border-b border-black/[0.06] pb-2.5">
      <div>
        <p className="text-[18px] font-bold tracking-[-0.025em] text-[#111827] leading-none">Aa Bb Cc</p>
        <p className="text-[10.5px] text-[#6B7280] mt-1">SF Pro Display · Optical rhythm</p>
      </div>
      <span className="text-[11px] font-mono font-semibold text-[#007AFF] tabular-nums">1.25×</span>
    </div>
    <div className="grid grid-cols-2 gap-2 text-[11px]">
      <div className="rounded-xl bg-white/85 border border-black/[0.05] p-2.5">
        <p className="text-[10px] text-[#6B7280]">Section Title</p>
        <p className="font-bold text-[#111827] mt-0.5">Espresso Bar</p>
      </div>
      <div className="rounded-xl bg-white/85 border border-black/[0.05] p-2.5">
        <p className="text-[10px] text-[#6B7280]">Tabular Price</p>
        <p className="font-mono font-semibold text-[#007AFF] tabular-nums mt-0.5">₹120.00</p>
      </div>
    </div>
    <div className="flex items-center justify-between text-[10.5px] text-[#248A3D] font-medium px-0.5">
      <span className="inline-flex items-center gap-1"><Check className="w-3 h-3" /> Mobile &amp; desktop aligned</span>
      <span className="text-[#6B7280] tabular-nums">WCAG AA</span>
    </div>
  </div>
);

/* ── 5. Interactive WhatsApp Cart & Checkout ── */
const WhatsAppCartPreview: React.FC<{ interactive?: boolean; isStage?: boolean }> = ({
  interactive = false,
  isStage = false,
}) => {
  const [qty, setQty] = useState<{ cap: number; burger: number }>({ cap: 2, burger: 1 });
  const total = qty.cap * 120 + qty.burger * 180;

  return (
    <div
      className={`w-full mx-auto rounded-[22px] border border-white/95 bg-white/86 backdrop-blur-2xl p-3.5 space-y-2.5 ${
        isStage ? 'max-w-[292px]' : 'max-w-[258px]'
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <IosIcon icon={ShoppingBag} color="green" size="compact" />
          <span className="text-[12.5px] font-bold text-[#111827]">WhatsApp Cart</span>
        </div>
        <span className="text-[10.5px] font-semibold text-[#248A3D]">0% commission</span>
      </div>
      <div className="space-y-1.5 text-[11.5px]">
        {[
          { key: 'cap' as const, name: 'Cappuccino', price: 120, count: qty.cap },
          { key: 'burger' as const, name: 'Classic Burger', price: 180, count: qty.burger },
        ].map((item) => (
          <div
            key={item.key}
            className="flex items-center justify-between gap-2 rounded-xl bg-white/88 border border-black/[0.05] px-2.5 py-2"
          >
            <div className="min-w-0">
              <p className="text-[#1C1C1E] font-semibold truncate">{item.name}</p>
              <p className="text-[10px] text-[#6B7280] tabular-nums">₹{item.price} each</p>
            </div>
            {interactive ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  aria-label={`Decrease ${item.name}`}
                  onClick={() => setQty((prev) => ({ ...prev, [item.key]: Math.max(0, prev[item.key] - 1) }))}
                  className="w-6 h-6 rounded-lg bg-black/[0.06] hover:bg-black/[0.12] flex items-center justify-center text-[#1C1C1E]"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="w-4 text-center font-bold text-[#111827] tabular-nums">{item.count}</span>
                <button
                  type="button"
                  aria-label={`Increase ${item.name}`}
                  onClick={() => setQty((prev) => ({ ...prev, [item.key]: Math.min(9, prev[item.key] + 1) }))}
                  className="w-6 h-6 rounded-lg bg-[#007AFF]/12 hover:bg-[#007AFF]/20 flex items-center justify-center text-[#007AFF]"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <span className="font-semibold text-[#111827] tabular-nums shrink-0">
                {item.count}× · ₹{item.count * item.price}
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="rounded-xl bg-[#34C759] px-3.5 py-2.5 text-white flex items-center justify-between text-[12px] font-semibold">
        <span className="inline-flex items-center gap-1.5">
          <MessageCircle className="w-3.5 h-3.5" /> Send via WhatsApp
        </span>
        <span className="font-mono font-bold tabular-nums">₹{total}</span>
      </div>
    </div>
  );
};

/* ── 6. Product Shelf ── */
const ProductShelfPreview: React.FC<{ isStage?: boolean }> = ({ isStage = false }) => (
  <div className={`w-full mx-auto grid grid-cols-2 gap-2.5 ${isStage ? 'max-w-[296px]' : 'max-w-[260px]'}`}>
    {[
      { name: 'Cappuccino', sub: 'Bestseller', price: '₹120', img: '/images/about/food-cappuccino.webp' },
      { name: 'Classic Burger', sub: 'Chef Special', price: '₹180', img: '/images/about/food-burger.webp' },
    ].map((item) => (
      <div
        key={item.name}
        className="rounded-2xl overflow-hidden border border-white/95 bg-white/88 backdrop-blur-xl"
      >
        <div className={`overflow-hidden ${isStage ? 'h-24' : 'h-20'}`}>
          <img src={item.img} alt={item.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
        </div>
        <div className="p-2.5">
          <p className="text-[12px] font-bold text-[#111827] truncate">{item.name}</p>
          <div className="mt-1 flex items-center justify-between">
            <span className="text-[10px] text-[#6B7280]">{item.sub}</span>
            <span className="text-[11.5px] font-bold text-[#007AFF] tabular-nums">{item.price}</span>
          </div>
        </div>
      </div>
    ))}
  </div>
);

/* ── 7. Interactive Category Filter & Live Queue ── */
const FILTER_MENUS = {
  Coffee: [
    { item: 'Flat White', price: '₹140' },
    { item: 'Cold Brew Tonic', price: '₹170' },
    { item: 'Hazelnut Mocha', price: '₹165' },
  ],
  Bakery: [
    { item: 'Butter Croissant', price: '₹140' },
    { item: 'Almond Danish', price: '₹160' },
    { item: 'Fudge Brownie', price: '₹130' },
  ],
  Combos: [
    { item: 'Brew + Croissant', price: '₹249' },
    { item: 'Burger + Iced Tea', price: '₹239' },
    { item: 'Evening Duo Box', price: '₹399' },
  ],
};

const QueueAndFiltersPreview: React.FC<{ variant: 'filter' | 'queue'; interactive?: boolean; isStage?: boolean }> = ({
  variant,
  interactive = false,
  isStage = false,
}) => {
  const [cat, setCat] = useState<keyof typeof FILTER_MENUS>('Coffee');

  if (variant === 'queue') {
    return (
      <div
        className={`w-full mx-auto rounded-[22px] border border-white/95 bg-white/86 backdrop-blur-2xl p-4 space-y-2.5 ${
          isStage ? 'max-w-[292px]' : 'max-w-[258px]'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-[11.5px] font-semibold text-[#6B7280]">Live Counter Queue</span>
          <span className="text-[12px] font-bold text-[#007AFF] tabular-nums">Token #14</span>
        </div>
        <div className="rounded-xl bg-white/90 border border-black/[0.05] p-3">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-semibold text-[#111827]">Preparing order</span>
            <span className="font-mono text-[11.5px] font-semibold text-[#248A3D] tabular-nums">~4 min</span>
          </div>
          <div className="mt-2.5 h-2 rounded-full bg-[#007AFF]/14 overflow-hidden">
            <div className="h-full w-3/4 rounded-full bg-[#007AFF]" />
          </div>
        </div>
        <div className="flex items-center justify-between text-[11px] text-[#6B7280] tabular-nums">
          <span>3 orders ahead</span>
          <span>Live turnaround sync</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`w-full mx-auto rounded-[22px] border border-white/95 bg-white/86 backdrop-blur-2xl p-3.5 space-y-2.5 ${
        isStage ? 'max-w-[292px]' : 'max-w-[258px]'
      }`}
    >
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/[0.05] text-[10.5px] font-semibold">
        {(Object.keys(FILTER_MENUS) as Array<keyof typeof FILTER_MENUS>).map((c) => {
          const active = cat === c;
          return (
            <button
              key={c}
              type="button"
              disabled={!interactive}
              onClick={() => interactive && setCat(c)}
              className={`relative py-1 rounded-lg transition-colors ${
                active ? 'text-[#111827]' : 'text-[#6B7280] hover:text-[#111827]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="mini-filter-thumb"
                  transition={SPRING_SNAP}
                  className="absolute inset-0 rounded-lg bg-white shadow-xs -z-0"
                />
              )}
              <span className="relative z-10">{c}</span>
            </button>
          );
        })}
      </div>
      <div className="space-y-1.5 text-[11.5px]">
        {FILTER_MENUS[cat].map((r) => (
          <div
            key={r.item}
            className="flex items-center justify-between rounded-xl bg-white/88 px-2.5 py-1.5 border border-black/[0.04]"
          >
            <span className="font-medium text-[#1C1C1E]">{r.item}</span>
            <span className="font-semibold text-[#007AFF] tabular-nums">{r.price}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ── 8. Media Library ── */
const MediaLibraryPreview: React.FC<{ isStage?: boolean }> = ({ isStage = false }) => (
  <div
    className={`w-full mx-auto rounded-[22px] border border-white/95 bg-white/86 backdrop-blur-2xl p-3 space-y-2.5 ${
      isStage ? 'max-w-[292px]' : 'max-w-[258px]'
    }`}
  >
    <div className="grid grid-cols-2 gap-2">
      {[
        '/images/cafe/cover.webp',
        '/images/cards/salon.webp',
        '/images/cards/car.webp',
        '/images/cards/retail.webp',
      ].map((src, i) => (
        <div key={src} className={`rounded-xl overflow-hidden border border-white/95 ${isStage ? 'h-16' : 'h-14'}`}>
          <img src={src} alt={`Brand asset ${i + 1}`} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
        </div>
      ))}
    </div>
    <div className="flex items-center justify-between text-[11px] px-0.5">
      <span className="font-semibold text-[#111827]">Brand Media Library</span>
      <span className="text-[#007AFF] font-semibold tabular-nums">24 assets ready</span>
    </div>
  </div>
);

/* ── 9. Printable Counter QR Standee (Interactive Copy Link) ── */
const QrStandeePreview: React.FC<{ interactive?: boolean; isStage?: boolean }> = ({
  interactive = false,
  isStage = false,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!interactive) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div
      className={`w-full mx-auto rounded-[24px] border border-white/95 bg-white/90 backdrop-blur-2xl p-4 text-center ${
        isStage ? 'max-w-[256px]' : 'max-w-[236px]'
      }`}
      style={{
        boxShadow:
          '0 20px 40px -16px rgba(15, 35, 66, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.98)',
      }}
    >
      <div className="mx-auto w-24 h-24 rounded-2xl bg-[#111827] p-2.5 flex items-center justify-center relative overflow-hidden">
        <QrCode className="w-full h-full text-white" strokeWidth={1.6} />
      </div>
      <p className="mt-2.5 text-[13px] font-bold text-[#111827]">Scan for Live Menu</p>
      <p className="mt-0.5 font-mono text-[10.5px] text-[#007AFF]">{displaySlugUrl('urbanbrew')}</p>
      {interactive && (
        <button
          type="button"
          onClick={handleCopy}
          className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl bg-[#007AFF]/10 hover:bg-[#007AFF]/18 px-3 py-1.5 text-[11px] font-semibold text-[#007AFF] transition-colors"
        >
          {copied ? <Check className="w-3 h-3 text-[#248A3D]" /> : <Copy className="w-3 h-3" />}
          {copied ? 'Link copied' : 'Copy storefront link'}
        </button>
      )}
    </div>
  );
};

/* ── 10. Domain, Maps & Action Hub ── */
const DomainAndActionsPreview: React.FC<{ variant: 'domain' | 'maps' | 'actions'; isStage?: boolean }> = ({
  variant,
  isStage = false,
}) => {
  if (variant === 'domain') {
    return (
      <div
        className={`w-full mx-auto rounded-[22px] border border-white/95 bg-white/86 backdrop-blur-2xl p-4 space-y-2.5 ${
          isStage ? 'max-w-[292px]' : 'max-w-[260px]'
        }`}
      >
        <div className="flex items-center gap-2 rounded-xl bg-white/95 border border-[#007AFF]/20 px-3 py-2">
          <Lock className="w-3.5 h-3.5 text-[#34C759] shrink-0" />
          <span className="font-mono text-[12px] font-semibold text-[#111827] truncate">urbanbrew.in</span>
          <span className="ml-auto text-[10px] font-semibold text-[#248A3D] shrink-0">HTTPS</span>
        </div>
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="rounded-xl bg-white/88 border border-black/[0.05] p-2.5">
            <p className="text-[10px] text-[#6B7280]">SSL Status</p>
            <p className="font-semibold text-[#248A3D] mt-0.5 flex items-center gap-1">
              <Check className="w-3 h-3" /> Verified
            </p>
          </div>
          <div className="rounded-xl bg-white/88 border border-black/[0.05] p-2.5">
            <p className="text-[10px] text-[#6B7280]">Edge CDN</p>
            <p className="font-semibold text-[#111827] mt-0.5 tabular-nums">28ms avg</p>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'maps') {
    return (
      <div
        className={`w-full mx-auto rounded-[22px] border border-white/95 bg-white/86 backdrop-blur-2xl p-4 space-y-2.5 ${
          isStage ? 'max-w-[292px]' : 'max-w-[260px]'
        }`}
      >
        <div className="flex items-start gap-2.5">
          <IosIcon icon={MapPin} color="green" size="row" />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-bold text-[#111827] truncate">Urban Brew Café</p>
            <p className="text-[11px] text-[#6B7280] flex items-center gap-1 mt-0.5 tabular-nums">
              <Star className="w-3 h-3 fill-[#FF9500] text-[#FF9500]" /> 4.9 · 184 local reviews
            </p>
          </div>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-white/90 border border-black/[0.05] px-3 py-2 text-[11.5px]">
          <span className="font-medium text-[#248A3D]">Open until 10:30 PM</span>
          <span className="font-semibold text-[#007AFF]">Directions →</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`w-full mx-auto rounded-[22px] border border-white/95 bg-white/86 backdrop-blur-2xl p-4 space-y-3 ${
        isStage ? 'max-w-[292px]' : 'max-w-[258px]'
      }`}
    >
      <div className="grid grid-cols-4 gap-2">
        {[
          { label: 'Chat', icon: MessageCircle, color: 'green' as IosIconColor },
          { label: 'Call', icon: Phone, color: 'blue' as IosIconColor },
          { label: 'UPI', icon: CreditCard, color: 'purple' as IosIconColor },
          { label: 'Social', icon: Instagram, color: 'orange' as IosIconColor },
        ].map((a) => (
          <div key={a.label} className="flex flex-col items-center gap-1">
            <IosIcon icon={a.icon} color={a.color} size="row" />
            <span className="text-[10px] font-medium text-[#3C3C43]">{a.label}</span>
          </div>
        ))}
      </div>
      <div className="rounded-xl bg-[#007AFF]/10 border border-[#007AFF]/20 px-3 py-2 flex items-center gap-2 text-[11px] text-[#0055B8] font-medium">
        <Bell className="w-3.5 h-3.5 text-[#007AFF] shrink-0" />
        <span className="truncate">New WhatsApp inquiry · Table 4</span>
      </div>
    </div>
  );
};

/* ── 11. Interactive Analytics Spark-Bars (7D / 30D Toggle) ── */
const AnalyticsPreview: React.FC<{ interactive?: boolean; isStage?: boolean }> = ({
  interactive = false,
  isStage = false,
}) => {
  const [windowKey, setWindowKey] = useState<'7d' | '30d'>('7d');
  const data =
    windowKey === '7d'
      ? { total: '1,248', delta: '+68%', bars: [42, 64, 52, 78, 92, 74, 100] }
      : { total: '5,420', delta: '+114%', bars: [55, 62, 74, 68, 86, 94, 100] };
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  return (
    <div
      className={`w-full mx-auto rounded-[22px] border border-white/95 bg-white/86 backdrop-blur-2xl p-4 space-y-3 ${
        isStage ? 'max-w-[296px]' : 'max-w-[260px]'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[10.5px] font-medium text-[#6B7280]">Storefront Visits</p>
          <div className="flex items-baseline gap-2">
            <p className="text-[21px] font-bold tracking-[-0.02em] text-[#111827] tabular-nums leading-tight">
              {data.total}
            </p>
            <span className="text-[11.5px] font-bold text-[#248A3D] tabular-nums">{data.delta}</span>
          </div>
        </div>
        {interactive && (
          <div className="inline-flex p-0.5 rounded-lg bg-black/[0.06] text-[10px] font-semibold">
            {(['7d', '30d'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setWindowKey(k)}
                className={`px-2 py-0.5 rounded-md uppercase transition-colors ${
                  windowKey === k ? 'bg-white text-[#111827] shadow-xs' : 'text-[#6B7280]'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="flex items-end justify-between gap-2 h-16 px-1">
        {data.bars.map((pct, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
            <motion.div
              animate={{ height: `${pct}%` }}
              transition={{ duration: 0.4, delay: i * 0.03, ease: SMOOTH_EASE }}
              className={`w-full rounded-t-md ${i === data.bars.length - 1 ? 'bg-[#007AFF]' : 'bg-[#007AFF]/35'}`}
            />
            <span className="text-[9.5px] font-medium text-[#8E8E93]">{days[i]}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ── 12. Interactive Draft / Publish & Quick Inline Edit ── */
const QuickEditorPreview: React.FC<{ variant: 'edit' | 'publish'; interactive?: boolean; isStage?: boolean }> = ({
  variant,
  interactive = false,
  isStage = false,
}) => {
  const [live, setLive] = useState(true);

  if (variant === 'publish') {
    return (
      <div
        className={`w-full mx-auto rounded-[22px] border border-white/95 bg-white/86 backdrop-blur-2xl p-4 space-y-2.5 ${
          isStage ? 'max-w-[292px]' : 'max-w-[258px]'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <IosIcon icon={RefreshCw} color="teal" size="compact" />
            <span className="text-[12.5px] font-bold text-[#111827]">
              {live ? 'Storefront Live' : 'Draft Mode'}
            </span>
          </div>
          <button
            type="button"
            disabled={!interactive}
            aria-label="Toggle live publishing"
            onClick={() => interactive && setLive((v) => !v)}
            className={`w-10 h-6 rounded-full p-0.5 flex items-center transition-colors ${
              live ? 'bg-[#34C759]' : 'bg-[#D1D1D6]'
            }`}
          >
            <motion.span
              layout
              transition={SPRING_SNAP}
              className={`w-5 h-5 rounded-full bg-white shadow-xs ${live ? 'ml-auto' : ''}`}
            />
          </button>
        </div>
        <div className="rounded-xl bg-white/90 border border-black/[0.05] px-3 py-2 text-[11.5px] flex items-center justify-between">
          <span className="text-[#3C3C43] font-medium">
            {live ? 'Table QR & Link synced' : 'Saved privately in draft'}
          </span>
          <span className={`font-mono font-semibold tabular-nums ${live ? 'text-[#248A3D]' : 'text-[#8E8E93]'}`}>
            {live ? '0.8s' : 'Paused'}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`w-full mx-auto rounded-[22px] border border-white/95 bg-white/86 backdrop-blur-2xl p-4 space-y-2.5 ${
        isStage ? 'max-w-[292px]' : 'max-w-[258px]'
      }`}
    >
      <div className="flex items-center justify-between text-[11.5px]">
        <span className="font-semibold text-[#111827]">Quick Price Update</span>
        <span className="text-[#248A3D] font-semibold flex items-center gap-1">
          <Check className="w-3 h-3" /> Saved
        </span>
      </div>
      <div className="rounded-xl bg-white/92 border border-[#007AFF]/35 px-3 py-2 flex items-center justify-between text-[12px]">
        <span className="font-medium text-[#1C1C1E]">Hazelnut Iced Latte</span>
        <span className="font-mono font-bold text-[#007AFF] tabular-nums">₹165</span>
      </div>
      <p className="text-[11px] text-[#6B7280]">Edits from phone publish immediately to desktop &amp; QR.</p>
    </div>
  );
};

/* ── 13. Security & Cloud Infrastructure ── */
const SecurityVaultPreview: React.FC<{ variant: 'shield' | 'workspaces' | 'audit'; isStage?: boolean }> = ({
  variant,
  isStage = false,
}) => {
  if (variant === 'workspaces') {
    return (
      <div
        className={`w-full mx-auto rounded-[22px] border border-white/95 bg-white/86 backdrop-blur-2xl p-3 space-y-1.5 ${
          isStage ? 'max-w-[292px]' : 'max-w-[258px]'
        }`}
      >
        {[
          { name: 'Urban Brew Café', role: 'Owner', status: 'Online' },
          { name: 'Glow Beauty Studio', role: 'Staff', status: 'Online' },
          { name: 'DriveHub Auto', role: 'Admin', status: '99.98%' },
        ].map((ws) => (
          <div
            key={ws.name}
            className="flex items-center justify-between rounded-xl bg-white/88 border border-black/[0.05] px-2.5 py-2 text-[11px]"
          >
            <div className="min-w-0">
              <p className="font-semibold text-[#111827] truncate">{ws.name}</p>
              <p className="text-[10px] text-[#6B7280]">{ws.role} workspace</p>
            </div>
            <span className="font-mono text-[10.5px] font-semibold text-[#248A3D] tabular-nums shrink-0">
              {ws.status}
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'audit') {
    return (
      <div
        className={`w-full mx-auto rounded-[22px] border border-white/95 bg-white/86 backdrop-blur-2xl p-3.5 space-y-2 text-[11px] ${
          isStage ? 'max-w-[292px]' : 'max-w-[258px]'
        }`}
      >
        {[
          { event: 'Menu prices published', time: '2m ago' },
          { event: 'Custom SSL certificate active', time: 'Auto' },
          { event: 'Counter QR exported', time: 'Today' },
        ].map((row) => (
          <div
            key={row.event}
            className="flex items-center justify-between gap-2 rounded-xl bg-white/88 px-2.5 py-2 border border-black/[0.04]"
          >
            <span className="font-medium text-[#1C1C1E] truncate">{row.event}</span>
            <span className="text-[10px] text-[#6B7280] tabular-nums shrink-0">{row.time}</span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      className={`w-full mx-auto rounded-[22px] border border-white/95 bg-white/86 backdrop-blur-2xl p-4 space-y-3 ${
        isStage ? 'max-w-[292px]' : 'max-w-[258px]'
      }`}
    >
      <div className="flex items-center gap-3">
        <div className="ios-glass-squircle !w-12 !h-12 !rounded-[14px] flex items-center justify-center shrink-0">
          <ShieldCheck className="w-6 h-6 text-white" />
        </div>
        <div className="min-w-0">
          <p className="text-[13px] font-bold text-[#111827] truncate">Protected Workspace</p>
          <p className="text-[11px] text-[#6B7280]">Encrypted sessions &amp; verified roles</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 text-[11px] font-medium">
        <div className="rounded-xl bg-white/88 border border-black/[0.05] px-2.5 py-2 flex items-center gap-1.5 text-[#1C1C1E]">
          <Check className="w-3.5 h-3.5 text-[#34C759]" /> HTTPS / TLS
        </div>
        <div className="rounded-xl bg-white/88 border border-black/[0.05] px-2.5 py-2 flex items-center gap-1.5 text-[#1C1C1E]">
          <Check className="w-3.5 h-3.5 text-[#34C759]" /> Role Checks
        </div>
      </div>
    </div>
  );
};

function renderPreviewByFigure(figureId: string, interactive: boolean, isStage: boolean): React.ReactNode {
  switch (figureId) {
    case 'phone':
      return <MobileStorefrontPreview interactive={interactive} isStage={isStage} />;
    case 'riffle':
      return <ThemeDeckPreview interactive={interactive} isStage={isStage} />;
    case 'exploded':
    case 'stack':
    case 'elevator':
      return <SectionLayersPreview interactive={interactive} isStage={isStage} />;
    case 'format':
    case 'loupe':
      return <TypographyPreview isStage={isStage} />;
    case 'basket':
      return <WhatsAppCartPreview interactive={interactive} isStage={isStage} />;
    case 'turntable':
    case 'rail':
      return <ProductShelfPreview isStage={isStage} />;
    case 'sieve':
      return <QueueAndFiltersPreview variant="filter" interactive={interactive} isStage={isStage} />;
    case 'slow':
      return <QueueAndFiltersPreview variant="queue" interactive={interactive} isStage={isStage} />;
    case 'drawer':
      return <MediaLibraryPreview isStage={isStage} />;
    case 'hub':
      return <QrStandeePreview interactive={interactive} isStage={isStage} />;
    case 'dish':
    case 'settle':
      return <DomainAndActionsPreview variant="maps" isStage={isStage} />;
    case 'router':
      return <DomainAndActionsPreview variant="domain" isStage={isStage} />;
    case 'patch':
    case 'plug':
    case 'relay':
      return <DomainAndActionsPreview variant="actions" isStage={isStage} />;
    case 'plot':
    case 'terrain':
    case 'phosphor':
      return <AnalyticsPreview interactive={interactive} isStage={isStage} />;
    case 'laptop':
    case 'keyboard':
    case 'query':
      return <QuickEditorPreview variant="edit" interactive={interactive} isStage={isStage} />;
    case 'branches':
    case 'rebuild':
      return <QuickEditorPreview variant="publish" interactive={interactive} isStage={isStage} />;
    case 'vault':
    case 'padlock':
      return <SecurityVaultPreview variant="shield" isStage={isStage} />;
    case 'lockers':
    case 'cabinet':
      return <SecurityVaultPreview variant="workspaces" isStage={isStage} />;
    case 'terminal':
      return <SecurityVaultPreview variant="audit" isStage={isStage} />;
    default:
      return <MobileStorefrontPreview interactive={interactive} isStage={isStage} />;
  }
}

/**
 * Apple iOS Classic Glass interactive product UI visual.
 * Renders crisp, overflow-safe frosted glass mini-interfaces that respond to taps
 * in Spotlight Stage mode and showcase live storefront craft in Bento Grid mode.
 */
export const GlassCapabilityVisual: React.FC<GlassCapabilityVisualProps> = ({
  figureId,
  size = 'card',
  interactive = false,
  className = '',
}) => {
  const pillar = getPillarGroup(figureId);
  const tint = STAGE_TINTS[pillar];
  const isStage = size === 'stage';

  if (size === 'compact') {
    const { icon, color } = getCapabilityIcon(figureId);
    return (
      <div
        className={`relative overflow-hidden rounded-2xl border border-white/90 ${tint} p-4 flex items-center justify-center ${className}`}
      >
        <div className="relative z-10 w-full flex flex-col items-center justify-center gap-2.5">
          <div className="ios-glass-popover rounded-2xl p-3">
            <IosIcon icon={icon} color={color} size="feature" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden ${tint} flex items-center justify-center ${
        isStage
          ? 'px-5 py-7 sm:px-8 sm:py-10 min-h-[300px] sm:min-h-[350px]'
          : 'px-4 py-5 min-h-[218px]'
      } ${className}`}
    >
      {/* Subtle architectural dot matrix + luminous sky-glass glows */}
      <div
        aria-hidden="true"
        className="ios-glass-stage-dots pointer-events-none absolute inset-0"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-14 -right-14 w-48 h-48 rounded-full bg-[#007AFF]/16 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-14 -left-12 w-48 h-48 rounded-full bg-[#34C759]/14 blur-2xl"
      />

      <div className="relative z-10 w-full">
        {renderPreviewByFigure(figureId, interactive, isStage)}
      </div>
    </div>
  );
};
