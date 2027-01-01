import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  BadgeCheck,
  Check,
  Clock,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Plus,
  Search,
  Share2,
  Signal,
  Star,
  Wifi,
} from 'lucide-react';
import { displaySlugUrl } from '../../lib/siteConfig';

const SMOOTH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export type ShowcasePresetId = 'cafe' | 'salon' | 'auto' | 'retail';
type PhoneTab = 'catalog' | 'info' | 'reviews';

interface ShowcaseItem {
  name: string;
  price: string;
  numericPrice: number;
  img: string;
}

interface ShowcasePreset {
  id: ShowcasePresetId;
  tabLabel: string;
  businessName: string;
  handle: string;
  category: string;
  location: string;
  bio: string;
  cover: string;
  avatar: string;
  hours: string;
  rating: string;
  reviewCount: number;
  catalogLabel: string;
  items: ShowcaseItem[];
  reviews: Array<{ author: string; text: string; rating: number }>;
}

const PRESETS: Record<ShowcasePresetId, ShowcasePreset> = {
  cafe: {
    id: 'cafe',
    tabLabel: 'Café',
    businessName: 'Urban Brew Café',
    handle: 'urbanbrew',
    category: 'Café & Bakery',
    location: 'Berhampore, WB',
    bio: 'Single-origin espresso, sourdough melts, and fresh bakes. Order ahead on WhatsApp.',
    cover: '/images/cafe/cover.webp',
    avatar: '/images/cafe/logo.webp',
    hours: 'Open today · 8:30 AM – 10:30 PM',
    rating: '4.9',
    reviewCount: 184,
    catalogLabel: 'Menu',
    items: [
      { img: '/images/cafe/cappuccino.webp', name: 'Cappuccino', price: '₹120', numericPrice: 120 },
      { img: '/images/cafe/burger.webp', name: 'Classic Burger', price: '₹180', numericPrice: 180 },
      { img: '/images/cafe/fries.webp', name: 'Crispy Fries', price: '₹99', numericPrice: 99 },
    ],
    reviews: [
      { author: 'Ananya S.', text: 'Scanned the table QR and ordered straight on WhatsApp in 20 seconds.', rating: 5 },
      { author: 'Dev R.', text: 'Best hazelnut cappuccino in town and super clear menu prices.', rating: 5 },
    ],
  },
  salon: {
    id: 'salon',
    tabLabel: 'Salon',
    businessName: 'Glow Beauty Studio',
    handle: 'glowstudio',
    category: 'Salon & Skincare',
    location: 'Salt Lake, Kolkata',
    bio: 'Precision cuts, bridal styling, and botanical facials. Tap to book your slot directly.',
    cover: '/images/cards/salon.webp',
    avatar: '/images/cards/salon.webp',
    hours: 'Open today · 10:00 AM – 8:30 PM',
    rating: '4.8',
    reviewCount: 142,
    catalogLabel: 'Services',
    items: [
      { img: '/images/cards/salon.webp', name: 'Haircut', price: '₹499', numericPrice: 499 },
      { img: '/images/cards/spa.webp', name: 'Glow Facial', price: '₹899', numericPrice: 899 },
      { img: '/images/cards/wedding.webp', name: 'Bridal Trial', price: '₹2,400', numericPrice: 2400 },
    ],
    reviews: [
      { author: 'Priya M.', text: 'Love checking the service menu and booking via WhatsApp without calling.', rating: 5 },
      { author: 'Ritu K.', text: 'Clean studio, punctual appointments, and transparent pricing.', rating: 5 },
    ],
  },
  auto: {
    id: 'auto',
    tabLabel: 'Auto',
    businessName: 'DriveHub Auto Care',
    handle: 'drivehub',
    category: 'Detailing & Service',
    location: 'Park Circus, Kolkata',
    bio: 'Ceramic coating, foam wash, AC servicing, and doorstep pickup across the city.',
    cover: '/images/cards/car.webp',
    avatar: '/images/cards/car.webp',
    hours: 'Open today · 9:00 AM – 8:00 PM',
    rating: '4.9',
    reviewCount: 96,
    catalogLabel: 'Packages',
    items: [
      { img: '/images/cards/car.webp', name: 'Foam Wash', price: '₹450', numericPrice: 450 },
      { img: '/images/cards/handyman.webp', name: 'Full Service', price: '₹1,850', numericPrice: 1850 },
      { img: '/images/cards/office.webp', name: 'Interior Spa', price: '₹990', numericPrice: 990 },
    ],
    reviews: [
      { author: 'Soham B.', text: 'Booked a Sunday detailing slot in two taps. Car looks brand new.', rating: 5 },
      { author: 'Kabir N.', text: 'Google Maps pin took me right to the bay with zero confusion.', rating: 5 },
    ],
  },
  retail: {
    id: 'retail',
    tabLabel: 'Retail',
    businessName: 'Kala Craft House',
    handle: 'kalacraft',
    category: 'Boutique & Gifts',
    location: 'Gariahat, Kolkata',
    bio: 'Handcrafted home accents, festive hampers, and same-day local delivery.',
    cover: '/images/cards/retail.webp',
    avatar: '/images/cards/retail.webp',
    hours: 'Open today · 11:00 AM – 9:00 PM',
    rating: '4.9',
    reviewCount: 218,
    catalogLabel: 'Featured',
    items: [
      { img: '/images/cards/jewel.webp', name: 'Brass Lamp', price: '₹680', numericPrice: 680 },
      { img: '/images/cards/retail.webp', name: 'Gift Hamper', price: '₹1,250', numericPrice: 1250 },
      { img: '/images/cards/market.webp', name: 'Soy Candle', price: '₹340', numericPrice: 340 },
    ],
    reviews: [
      { author: 'Meera D.', text: 'I share their Linkos catalog with friends every festival season.', rating: 5 },
      { author: 'Arjun P.', text: 'Fast WhatsApp confirmation and neat gift packaging.', rating: 5 },
    ],
  },
};

const PRESET_ORDER: ShowcasePresetId[] = ['cafe', 'salon', 'auto', 'retail'];

interface InteractiveStorefrontPhoneProps {
  selectedPresetId?: ShowcasePresetId;
  onPresetChange?: (preset: ShowcasePresetId) => void;
}

export const InteractiveStorefrontPhone: React.FC<InteractiveStorefrontPhoneProps> = ({
  selectedPresetId,
  onPresetChange,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [internalPreset, setInternalPreset] = useState<ShowcasePresetId>('cafe');
  const presetId = selectedPresetId ?? internalPreset;
  const [activeTab, setActiveTab] = useState<PhoneTab>('catalog');
  const [cartCount, setCartCount] = useState(0);
  const [cartTotal, setCartTotal] = useState(0);
  const [actionToast, setActionToast] = useState<string | null>(null);

  const preset = PRESETS[presetId];

  useEffect(() => {
    setActiveTab('catalog');
    setCartCount(0);
    setCartTotal(0);
    setActionToast(null);
  }, [presetId]);

  const handleSelectPreset = (id: ShowcasePresetId) => {
    setInternalPreset(id);
    onPresetChange?.(id);
  };

  const triggerToast = (message: string) => {
    setActionToast(message);
    window.setTimeout(() => {
      setActionToast((curr) => (curr === message ? null : curr));
    }, 2200);
  };

  const handleAddItem = (item: ShowcaseItem) => {
    setCartCount((c) => c + 1);
    setCartTotal((t) => t + item.numericPrice);
    triggerToast(`Added ${item.name} (${item.price})`);
  };

  return (
    <div className="flex flex-col items-center w-full max-w-[336px] mx-auto lg:mx-0">
      {/* Compact Keynote Industry Switcher */}
      <div
        role="tablist"
        aria-label="Preview live storefront by industry"
        className="mb-4 inline-flex items-center gap-1 rounded-full p-1 bg-black/[0.06] dark:bg-white/[0.08] border border-black/[0.06] dark:border-white/[0.1] backdrop-blur-md"
      >
        {PRESET_ORDER.map((id) => {
          const item = PRESETS[id];
          const isActive = presetId === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSelectPreset(id)}
              className={`relative px-3.5 py-1.5 rounded-full text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'text-[#1D1D1F] dark:text-[#F5F5F7]'
                  : 'text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-white'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="hero-preset-pill"
                  transition={shouldReduceMotion ? { duration: 0.1 } : { duration: 0.24, ease: SMOOTH_EASE }}
                  className="absolute inset-0 rounded-full bg-white dark:bg-[#2C2C2E] shadow-[0_1px_3px_rgba(0,0,0,0.12)]"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10">{item.tabLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Upright Titanium iPhone 16 Pro Hardware Frame */}
      <motion.div
        whileHover={shouldReduceMotion ? undefined : { y: -3 }}
        transition={{ duration: 0.28, ease: SMOOTH_EASE }}
        className="lk-kn-iphone-shell w-full"
      >
        <div className="rounded-[2.45rem] bg-[#0B0B0D] overflow-hidden border border-white/[0.06]">
          {/* iOS Status Bar + Dynamic Island */}
          <div className="relative flex items-center justify-between px-6 pt-2.5 pb-1.5 bg-[#0B0B0D] text-white/90 text-[10.5px] font-semibold">
            <span className="tabular-nums">9:41</span>
            <div
              className="absolute left-1/2 -translate-x-1/2 top-2 w-[78px] h-[21px] rounded-full bg-black border border-white/[0.06]"
              aria-hidden="true"
            />
            <div className="flex items-center gap-1.5 text-white/85">
              <Signal className="w-3 h-3" strokeWidth={2} />
              <Wifi className="w-3 h-3" strokeWidth={2} />
              <span className="w-[18px] h-[9px] rounded-[3px] border border-white/50 p-[1px] flex items-center">
                <span className="block w-full h-full rounded-[1.5px] bg-white" />
              </span>
            </div>
          </div>

          {/* Slim Address Bar */}
          <div className="flex items-center justify-between px-4 py-1.5 bg-[#0B0B0D] border-b border-white/[0.06]">
            <span className="font-mono text-[10px] text-[#A1A1A6] truncate max-w-[200px]">
              {displaySlugUrl(preset.handle)}
            </span>
            <div className="flex items-center gap-2.5 text-[#A1A1A6]">
              <button
                type="button"
                aria-label="Preview search"
                onClick={() => triggerToast(`Searching ${preset.businessName}`)}
                className="hover:text-white transition-colors cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Preview share link"
                onClick={() => triggerToast(`Copied ${displaySlugUrl(preset.handle)}`)}
                className="hover:text-white transition-colors cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={preset.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: SMOOTH_EASE }}
            >
              {/* Cover Image */}
              <div className="relative h-28 bg-[#18181B] overflow-hidden">
                <img
                  src={preset.cover}
                  alt={`${preset.businessName} cover`}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D] via-black/25 to-transparent" />
              </div>

              {/* Storefront Body */}
              <div className="px-4 -mt-8 relative pb-4 text-left">
                <div className="flex items-end justify-between">
                  <div className="w-14 h-14 rounded-2xl border-[3px] border-[#0B0B0D] overflow-hidden bg-[#18181B]">
                    <img
                      src={preset.avatar}
                      alt={`${preset.businessName} logo`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="inline-flex items-center gap-1 text-[11px] font-medium text-white bg-[#18181B]/90 border border-white/10 rounded-full px-2.5 py-1 tabular-nums">
                    <Star className="w-3 h-3 fill-[#FFD60A] text-[#FFD60A]" aria-hidden="true" />
                    <span>{preset.rating}</span>
                    <span className="text-[#A1A1A6]">({preset.reviewCount})</span>
                  </div>
                </div>

                <div className="mt-2.5">
                  <div className="flex items-center gap-1.5">
                    <p className="text-[15.5px] font-semibold tracking-[-0.015em] text-white leading-tight">
                      {preset.businessName}
                    </p>
                    <BadgeCheck className="w-4 h-4 text-[#30D158] shrink-0" aria-label="Verified" />
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#A1A1A6] flex items-center gap-1.5">
                    <span>{preset.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{preset.location}</span>
                  </p>
                  <p className="mt-1.5 text-[11.5px] leading-[1.45] text-[#D1D1D6] line-clamp-2">
                    {preset.bio}
                  </p>
                </div>

                {/* Quick Actions */}
                <div className="mt-3 grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      triggerToast(
                        cartCount > 0
                          ? `Sending ${cartCount} items (₹${cartTotal}) to WhatsApp`
                          : `Opening WhatsApp chat`,
                      )
                    }
                    className="flex items-center justify-center gap-1 py-2 rounded-xl bg-[#30D158] hover:bg-[#28BC4D] text-[#051B0B] text-[10.5px] font-semibold active:scale-[0.97] transition-[background-color,transform] cursor-pointer"
                  >
                    <MessageCircle className="w-3 h-3" strokeWidth={2.2} />
                    <span>WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerToast(`Calling ${preset.businessName}`)}
                    className="flex items-center justify-center gap-1 py-2 rounded-xl bg-[#1C1C1F] hover:bg-[#27272A] border border-white/[0.08] text-white text-[10.5px] font-medium active:scale-[0.97] transition-[background-color,transform] cursor-pointer"
                  >
                    <Phone className="w-3 h-3" />
                    <span>Call</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerToast(`Directions to ${preset.location}`)}
                    className="flex items-center justify-center gap-1 py-2 rounded-xl bg-[#1C1C1F] hover:bg-[#27272A] border border-white/[0.08] text-white text-[10.5px] font-medium active:scale-[0.97] transition-[background-color,transform] cursor-pointer"
                  >
                    <Navigation className="w-3 h-3" />
                    <span>Map</span>
                  </button>
                </div>

                {/* Inner Tabs */}
                <div
                  className="mt-3.5 flex gap-5 border-b border-white/[0.08] text-[11px] font-medium"
                  role="tablist"
                >
                  {(
                    [
                      { id: 'catalog', label: preset.catalogLabel },
                      { id: 'info', label: 'Hours & Info' },
                      { id: 'reviews', label: 'Reviews' },
                    ] as const
                  ).map((tab) => {
                    const isSelected = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setActiveTab(tab.id)}
                        className={`relative pb-2 transition-colors cursor-pointer ${
                          isSelected ? 'text-white' : 'text-[#86868B] hover:text-[#D1D1D6]'
                        }`}
                      >
                        {tab.label}
                        {isSelected && (
                          <motion.span
                            layoutId="hero-phone-tab-bar"
                            transition={{ duration: 0.22, ease: SMOOTH_EASE }}
                            className="absolute left-0 right-0 -bottom-px h-[2px] rounded-full bg-[#2997FF]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Fixed-Height Tab Panel (zero layout jump) */}
                <div className="mt-3 h-[142px]">
                  <AnimatePresence mode="wait">
                    {activeTab === 'catalog' && (
                      <motion.div
                        key="catalog"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.16, ease: SMOOTH_EASE }}
                        className="h-full flex flex-col justify-between"
                      >
                        <div className="grid grid-cols-3 gap-2">
                          {preset.items.map((item) => (
                            <button
                              key={item.name}
                              type="button"
                              onClick={() => handleAddItem(item)}
                              className="group text-left rounded-xl overflow-hidden bg-[#151518] border border-white/[0.08] hover:border-[#2997FF]/60 active:scale-[0.97] transition-[border-color,transform] cursor-pointer"
                            >
                              <div className="relative h-16 overflow-hidden">
                                <img
                                  src={item.img}
                                  alt={item.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                                <span
                                  aria-hidden="true"
                                  className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-black/75 border border-white/20 flex items-center justify-center text-white"
                                >
                                  <Plus className="w-2.5 h-2.5" strokeWidth={2.4} />
                                </span>
                              </div>
                              <div className="p-1.5">
                                <p className="text-[10px] font-medium text-white truncate">
                                  {item.name}
                                </p>
                                <p className="text-[10px] font-medium text-[#30D158] tabular-nums mt-0.5">
                                  {item.price}
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>

                        <div className="h-8 flex items-center justify-between px-3 rounded-xl bg-[#151518] border border-white/[0.08] text-[10.5px]">
                          {cartCount > 0 ? (
                            <>
                              <span className="text-white font-medium tabular-nums">
                                {cartCount} {cartCount === 1 ? 'item' : 'items'} · ₹{cartTotal}
                              </span>
                              <span className="text-[#30D158] font-medium">Ready on WhatsApp</span>
                            </>
                          ) : (
                            <>
                              <span className="text-[#86868B]">Tap any item to add</span>
                              <span className="text-[#2997FF] font-medium">Live demo</span>
                            </>
                          )}
                        </div>
                      </motion.div>
                    )}

                    {activeTab === 'info' && (
                      <motion.div
                        key="info"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.16, ease: SMOOTH_EASE }}
                        className="space-y-2 text-[11px] text-[#D1D1D6]"
                      >
                        <div className="rounded-xl bg-[#151518] border border-white/[0.08] p-3 flex items-center gap-2.5">
                          <Clock className="w-3.5 h-3.5 text-[#30D158] shrink-0" />
                          <span>{preset.hours}</span>
                        </div>
                        <div className="rounded-xl bg-[#151518] border border-white/[0.08] p-3 flex items-center gap-2.5">
                          <MapPin className="w-3.5 h-3.5 text-[#2997FF] shrink-0" />
                          <span>{preset.location}</span>
                        </div>
                      </motion.div>
                    )}

                    {activeTab === 'reviews' && (
                      <motion.div
                        key="reviews"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.16, ease: SMOOTH_EASE }}
                        className="space-y-2"
                      >
                        {preset.reviews.map((rev) => (
                          <div
                            key={rev.author}
                            className="rounded-xl bg-[#151518] border border-white/[0.08] p-2.5"
                          >
                            <div className="flex items-center justify-between text-[10.5px]">
                              <span className="font-medium text-white">{rev.author}</span>
                              <span className="text-[#FFD60A] font-medium tabular-nums">
                                {rev.rating}.0 ★
                              </span>
                            </div>
                            <p className="mt-1 text-[10.5px] leading-snug text-[#D1D1D6]">
                              {rev.text}
                            </p>
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Live Toast Indicator */}
                <div className="mt-2 h-6 flex items-center justify-center">
                  <AnimatePresence mode="wait">
                    {actionToast ? (
                      <motion.div
                        key={actionToast}
                        role="status"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.15 }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1C1F] border border-white/[0.12] px-2.5 py-0.5 text-[10px] font-medium text-white max-w-full truncate"
                      >
                        <Check className="w-3 h-3 text-[#30D158] shrink-0" />
                        <span className="truncate">{actionToast}</span>
                      </motion.div>
                    ) : (
                      <span className="w-28 h-1 rounded-full bg-white/25" aria-hidden="true" />
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
};
