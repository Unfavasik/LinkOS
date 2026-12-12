import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BadgeCheck,
  Clock,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Search,
  Share2,
  Star,
  Check,
} from 'lucide-react';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import { LinkOsLogo } from '../common/LinkOsLogo';
import { ContainerScroll } from '../ui/container-scroll-animation';
import { displaySlugUrl } from '../../lib/siteConfig';

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

type ShowcasePresetId = 'cafe' | 'salon' | 'auto' | 'retail';
type PhoneTab = 'catalog' | 'info' | 'reviews';

interface ShowcaseItem {
  name: string;
  price: string;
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
    location: 'Berhampore, West Bengal',
    bio: 'Single-origin espresso, sourdough melts, and fresh bakes. Order ahead on WhatsApp.',
    cover: '/images/cafe/cover.webp',
    avatar: '/images/cafe/logo.webp',
    hours: 'Open today · 8:30 AM – 10:30 PM',
    rating: '4.9',
    reviewCount: 184,
    catalogLabel: 'Popular Menu',
    items: [
      { img: '/images/cafe/cappuccino.webp', name: 'Cappuccino', price: '₹120' },
      { img: '/images/cafe/burger.webp', name: 'Classic Burger', price: '₹180' },
      { img: '/images/cafe/fries.webp', name: 'Crispy Fries', price: '₹99' },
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
    avatar: '/images/about/team-nadia.webp',
    hours: 'Open today · 10:00 AM – 8:30 PM',
    rating: '4.8',
    reviewCount: 142,
    catalogLabel: 'Top Services',
    items: [
      { img: '/images/cards/salon.webp', name: 'Haircut & Style', price: '₹499' },
      { img: '/images/cards/spa.png', name: 'Glow Facial', price: '₹899' },
      { img: '/images/cards/wedding.png', name: 'Bridal Trial', price: '₹2,400' },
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
    category: 'Car Detailing & Service',
    location: 'Park Circus, Kolkata',
    bio: 'Ceramic coating, foam wash, AC servicing, and doorstep pickup across the city.',
    cover: '/images/cards/car.webp',
    avatar: '/images/about/team-rafid.webp',
    hours: 'Open today · 9:00 AM – 8:00 PM',
    rating: '4.9',
    reviewCount: 96,
    catalogLabel: 'Service Packages',
    items: [
      { img: '/images/cards/car.webp', name: 'Foam Wash', price: '₹450' },
      { img: '/images/cards/handyman.png', name: 'Full Service', price: '₹1,850' },
      { img: '/images/cards/office.png', name: 'Interior Spa', price: '₹990' },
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
    avatar: '/images/about/team-samira.webp',
    hours: 'Open today · 11:00 AM – 9:00 PM',
    rating: '4.9',
    reviewCount: 218,
    catalogLabel: 'Featured Picks',
    items: [
      { img: '/images/cards/jewel.png', name: 'Brass Lamp', price: '₹680' },
      { img: '/images/cards/retail.webp', name: 'Gift Hamper', price: '₹1,250' },
      { img: '/images/cards/market.png', name: 'Soy Candle', price: '₹340' },
    ],
    reviews: [
      { author: 'Meera D.', text: 'I share their Linkos catalog with friends every festival season.', rating: 5 },
      { author: 'Arjun P.', text: 'Fast WhatsApp confirmation and neat gift packaging.', rating: 5 },
    ],
  },
};

export const InteractiveStorefrontPhone: React.FC = () => {
  const [presetId, setPresetId] = useState<ShowcasePresetId>('cafe');
  const [activeTab, setActiveTab] = useState<PhoneTab>('catalog');
  const [actionToast, setActionToast] = useState<string | null>(null);

  const preset = PRESETS[presetId];

  const triggerToast = (message: string) => {
    setActionToast(message);
    window.setTimeout(() => {
      setActionToast((curr) => (curr === message ? null : curr));
    }, 2200);
  };

  return (
    <ContainerScroll
      compact
      variant="frame"
      className="flex flex-col items-center"
      titleComponent={
        <div className="mb-4">
          <SegmentedControl
            label="Preview a live Linkos storefront by industry"
            size="sm"
            value={presetId}
            onChange={(val) => {
              setPresetId(val as ShowcasePresetId);
              setActiveTab('catalog');
              setActionToast(null);
            }}
          >
            <SegmentedControlItem value="cafe" label="Café" />
            <SegmentedControlItem value="salon" label="Salon" />
            <SegmentedControlItem value="auto" label="Auto" />
            <SegmentedControlItem value="retail" label="Retail" />
          </SegmentedControl>
        </div>
      }
    >
      {/* Interactive Phone Frame */}
      <motion.div
        whileHover={{ y: -4 }}
        transition={{ duration: 0.28, ease: SMOOTH_EASE }}
        className="relative w-full max-w-[332px]"
      >
        <div className="rounded-[2.5rem] border-[7px] border-[#1C1C1E] bg-[#0B0F14] overflow-hidden ring-1 ring-black/10">
          {/* Phone browser bar */}
          <div className="flex items-center justify-between px-4 pt-3 pb-2 bg-[#0B0F14] border-b border-white/8">
            <LinkOsLogo size="sm" tone="light" />
            <span className="font-mono text-[10px] text-zinc-400 truncate max-w-[152px]">
              {displaySlugUrl(preset.handle)}
            </span>
            <div className="flex items-center gap-2 text-zinc-400">
              <button
                type="button"
                aria-label="Preview search"
                onClick={() => triggerToast(`Searching ${preset.businessName} catalog`)}
                className="hover:text-white transition-colors"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Preview share"
                onClick={() => triggerToast(`Copied ${displaySlugUrl(preset.handle)}`)}
                className="hover:text-white transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={preset.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: SMOOTH_EASE }}
            >
              {/* Cover image */}
              <div className="relative h-28 bg-[#141B24] overflow-hidden">
                <img
                  src={preset.cover}
                  alt={`${preset.businessName} cover`}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/30" />
              </div>

              {/* Storefront body */}
              <div className="px-4 -mt-7 relative pb-4 text-left">
                <div className="flex items-end justify-between">
                  <div className="relative w-14 h-14 rounded-2xl border-[3px] border-[#0B0F14] overflow-hidden bg-[#141B24]">
                    <img
                      src={preset.avatar}
                      alt={`${preset.businessName} avatar`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-white bg-[#141B24] border border-white/10 rounded-lg px-2 py-1 tabular-nums">
                    <Star className="w-3 h-3 fill-[#FF9500] text-[#FF9500]" />
                    <span>{preset.rating}</span>
                    <span className="text-zinc-400 font-normal">({preset.reviewCount})</span>
                  </div>
                </div>

                <div className="mt-2">
                  <div className="flex items-center gap-1.5">
                    <p className="text-[15px] font-bold text-white leading-tight">{preset.businessName}</p>
                    <BadgeCheck className="w-4 h-4 text-[#34C759] shrink-0" aria-label="Verified" />
                  </div>
                  <p className="mt-0.5 text-[11px] text-zinc-400 flex items-center gap-1.5">
                    <span>{preset.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-0.5 truncate">
                      <MapPin className="w-3 h-3 shrink-0" />
                      {preset.location}
                    </span>
                  </p>
                  <p className="mt-1.5 text-[11px] leading-[1.45] text-zinc-300">{preset.bio}</p>
                </div>

                {/* Interactive Quick Actions */}
                <div className="mt-3 grid grid-cols-3 gap-1.5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => triggerToast(`Opening WhatsApp chat with ${preset.businessName}`)}
                    className="flex items-center justify-center gap-1 py-2 rounded-xl bg-[#34C759] hover:bg-[#2DB24D] text-white text-[10px] font-semibold transition-colors"
                  >
                    <MessageCircle className="w-3 h-3" />
                    WhatsApp
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => triggerToast(`Calling ${preset.businessName}`)}
                    className="flex items-center justify-center gap-1 py-2 rounded-xl bg-[#1A2330] hover:bg-[#243042] text-white text-[10px] font-semibold transition-colors"
                  >
                    <Phone className="w-3 h-3" />
                    Call
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => triggerToast(`Directions to ${preset.location}`)}
                    className="flex items-center justify-center gap-1 py-2 rounded-xl bg-[#1A2330] hover:bg-[#243042] text-white text-[10px] font-semibold transition-colors"
                  >
                    <Navigation className="w-3 h-3" />
                    Map
                  </motion.button>
                </div>

                {/* Interactive Inner Tabs with smooth sliding underline */}
                <div className="mt-3.5 flex gap-4 border-b border-white/10 text-[11px] font-semibold" role="tablist">
                  {(
                    [
                      { id: 'catalog', label: preset.catalogLabel.split(' ')[1] || 'Catalog' },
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
                        className={`relative pb-2 transition-colors ${
                          isSelected ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
                        }`}
                      >
                        {tab.label}
                        {isSelected && (
                          <motion.span
                            layoutId="hero-phone-tab-bar"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute left-0 right-0 -bottom-px h-0.5 bg-[#007AFF]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Tab Panels */}
                <div className="mt-3 min-h-[118px]">
                  <AnimatePresence mode="wait">
                    {activeTab === 'catalog' && (
                      <motion.div
                        key="catalog"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18, ease: SMOOTH_EASE }}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-[11px] font-semibold text-white">{preset.catalogLabel}</p>
                          <span className="text-[10px] text-[#5AC8FA] font-medium">Tap an item</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {preset.items.map((item) => (
                            <motion.button
                              key={item.name}
                              type="button"
                              whileHover={{ y: -2 }}
                              whileTap={{ scale: 0.96 }}
                              onClick={() => triggerToast(`Added "${item.name}" (${item.price}) to WhatsApp inquiry`)}
                              className="text-left rounded-xl overflow-hidden bg-[#121924] border border-white/10 hover:border-[#007AFF] transition-colors"
                            >
                              <img
                                src={item.img}
                                alt={item.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-14 object-cover"
                              />
                              <div className="p-1.5">
                                <p className="text-[9px] font-semibold text-white truncate">{item.name}</p>
                                <p className="text-[9px] font-semibold text-[#34C759] tabular-nums mt-0.5">{item.price}</p>
                              </div>
                            </motion.button>
                          ))}
                        </div>
                      </motion.div>
                    )}

                    {activeTab === 'info' && (
                      <motion.div
                        key="info"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18, ease: SMOOTH_EASE }}
                        className="space-y-2 text-[11px] text-zinc-300"
                      >
                        <div className="rounded-xl bg-[#121924] border border-white/10 p-2.5 flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-[#34C759] shrink-0" />
                          <span>{preset.hours}</span>
                        </div>
                        <div className="rounded-xl bg-[#121924] border border-white/10 p-2.5 flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#5AC8FA] shrink-0" />
                          <span>{preset.location}</span>
                        </div>
                      </motion.div>
                    )}

                    {activeTab === 'reviews' && (
                      <motion.div
                        key="reviews"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18, ease: SMOOTH_EASE }}
                        className="space-y-2"
                      >
                        {preset.reviews.map((rev) => (
                          <div key={rev.author} className="rounded-xl bg-[#121924] border border-white/10 p-2.5">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="font-semibold text-white">{rev.author}</span>
                              <span className="text-[#FF9500] font-semibold tabular-nums">{rev.rating}.0 ★</span>
                            </div>
                            <p className="mt-1 text-[10px] leading-snug text-zinc-300">{rev.text}</p>
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Live action toast feedback */}
                <div className="mt-2 h-7 flex items-center justify-center">
                  <AnimatePresence mode="wait">
                    {actionToast ? (
                      <motion.div
                        key={actionToast}
                        role="status"
                        initial={{ opacity: 0, y: 6, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -4, scale: 0.96 }}
                        transition={{ duration: 0.18, ease: SMOOTH_EASE }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#162231] border border-[#007AFF]/40 px-2.5 py-1 text-[10px] font-medium text-[#E5F1FF] max-w-full truncate"
                      >
                        <Check className="w-3 h-3 text-[#34C759] shrink-0" />
                        <span className="truncate">{actionToast}</span>
                      </motion.div>
                    ) : (
                      <motion.p
                        key="hint"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="text-[10px] text-zinc-500"
                      >
                        Interactive preview · Tap any button or tab inside
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </ContainerScroll>
  );
};
