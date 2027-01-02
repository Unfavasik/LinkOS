import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  Clock,
  ImagePlus,
  Loader2,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  RefreshCw,
  Scissors,
  Share2,
  Sparkles,
  Star,
  Ticket,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { LinkItem, Product, Profile, QueueEntry, Review, ServiceItem } from '../../types';
import { StorageService } from '../../lib/storage';
import { ProgressiveBlur } from '../common/ProgressiveBlur';
import { resolveStorefrontSubmissionTargets } from '../../lib/orderScope';
import { usePlanEntitlements } from '../../lib/planLimits';
import { toSafeMapsUrl } from '../../lib/safeUrl';
import { LinksList } from './LinksList';
import { ReviewsSection } from './ReviewsSection';
import { SiteFooter } from './TemplatePrimitives';
import { ScrollReveal } from '../landing/ScrollMotion';

interface SalonProLayoutProps {
  profile: Profile;
  products: Product[];
  links: LinkItem[];
  reviews: Review[];
  onSelectProduct: (p: Product) => void;
  onShare: () => void;
}

interface BookableSalonService {
  id: string;
  name: string;
  price: number;
  comparePrice?: number;
  minutes: number;
  description?: string;
  image?: string;
  product?: Product;
}

const DEFAULT_SALON_COVER = '/images/salon/cover.jpg';
const DEFAULT_SALON_LOGO = '/images/salon/logo.jpg';
const DEFAULT_SALON_GALLERY = [
  '/images/salon/haircut.jpg',
  '/images/salon/beard.jpg',
  '/images/salon/spa.jpg',
];

const DEFAULT_SALON_SERVICES: ServiceItem[] = [
  { name: 'Signature Haircut & Styling', price: 299, minutes: 30 },
  { name: 'Luxury Beard Sculpt & Towel', price: 199, minutes: 20 },
  { name: 'Haircut + Beard Royal Combo', price: 449, minutes: 45 },
  { name: 'Relaxing Hair Wash & Head Spa', price: 399, minutes: 30 },
  { name: 'De-Tan & Glow Facial', price: 699, minutes: 45 },
  { name: 'Hair Color & Root Touch-Up', price: 599, minutes: 40 },
];

const DEFAULT_SALON_TAGS = [
  'Precision Haircuts',
  'Beard Styling',
  'Keratin & Hair Spa',
  'Bridal & Groom Prep',
  'Hot Towel Shave',
  'Sanitized Tools',
];

function fallbackServiceImage(name: string, idx: number): string {
  const lower = name.toLowerCase();
  if (lower.includes('beard') || lower.includes('shave')) return '/images/salon/beard.jpg';
  if (lower.includes('spa') || lower.includes('facial') || lower.includes('wash') || lower.includes('color')) {
    return '/images/salon/spa.jpg';
  }
  if (lower.includes('hair') || lower.includes('cut') || lower.includes('trim')) {
    return '/images/salon/haircut.jpg';
  }
  return DEFAULT_SALON_GALLERY[idx % DEFAULT_SALON_GALLERY.length];
}

function maskCustomerName(name: string): string {
  const clean = name.trim();
  if (!clean) return 'Guest';
  const parts = clean.split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[1].charAt(0)}.`;
}

export const SalonProLayout: React.FC<SalonProLayoutProps> = ({
  profile,
  products,
  links,
  reviews,
  onSelectProduct,
  onShare,
}) => {
  const { entitlements } = usePlanEntitlements(profile.plan);
  const isDark = (profile.theme_mode || 'dark') === 'dark';
  const accent = profile.accent_color || '#C8A165';

  // Scope public bookings to this storefront; the owner dashboard includes all owned website IDs.
  const { orderTargetId: bookingTargetId } = resolveStorefrontSubmissionTargets(profile);

  const [entries, setEntries] = useState<QueueEntry[]>([]);
  const [queueLoading, setQueueLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [myTicketId, setMyTicketId] = useState<string | null>(() =>
    StorageService.getMyTicketId(bookingTargetId),
  );

  // Build unified bookable services menu from profile.services + products
  const bookableServices = useMemo<BookableSalonService[]>(() => {
    const prodByName = new Map<string, Product>();
    for (const p of products) {
      prodByName.set(p.name.trim().toLowerCase(), p);
    }

    const baseServices =
      profile.services && profile.services.length > 0
        ? profile.services
        : products.length > 0
          ? products.map((p) => ({ name: p.name, price: p.price, minutes: 30 }))
          : DEFAULT_SALON_SERVICES;

    const result: BookableSalonService[] = baseServices.map((svc, idx) => {
      const matched = prodByName.get(svc.name.trim().toLowerCase());
      const basePrice =
        typeof svc.price === 'number' && svc.price > 0 ? svc.price : matched?.price ?? 299;
      const effectiveOfferPrice =
        entitlements.canUseDiscounts && matched?.offer_price && matched.offer_price > 0 && matched.offer_price < basePrice
          ? matched.offer_price
          : entitlements.canUseDiscounts && matched?.discount_pct && matched.discount_pct > 0
            ? Math.round(basePrice * (1 - matched.discount_pct / 100))
            : undefined;
      return {
        id: matched?.id || `svc_${idx}_${svc.name}`,
        name: svc.name,
        price: effectiveOfferPrice ?? basePrice,
        comparePrice: effectiveOfferPrice ? basePrice : undefined,
        minutes: svc.minutes || 30,
        description: matched?.description || `Approx ${svc.minutes || 30} min · Master stylist session`,
        image: matched?.image_url?.trim() || fallbackServiceImage(svc.name, idx),
        product: matched,
      };
    });

    // Append any extra published products that aren't already listed in profile.services
    const seenNames = new Set(result.map((r) => r.name.trim().toLowerCase()));
    products.forEach((p, idx) => {
      if (!seenNames.has(p.name.trim().toLowerCase())) {
        const effectiveOfferPrice =
          entitlements.canUseDiscounts && p.offer_price && p.offer_price > 0 && p.offer_price < p.price
            ? p.offer_price
            : entitlements.canUseDiscounts && p.discount_pct && p.discount_pct > 0
              ? Math.round(p.price * (1 - p.discount_pct / 100))
              : undefined;
        result.push({
          id: p.id,
          name: p.name,
          price: effectiveOfferPrice ?? p.price,
          comparePrice: effectiveOfferPrice ? p.price : undefined,
          minutes: 30,
          description: p.description || 'Salon studio service',
          image: p.image_url?.trim() || fallbackServiceImage(p.name, idx),
          product: p,
        });
      }
    });

    return result;
  }, [profile.services, products, entitlements.canUseDiscounts]);

  const [selectedServiceName, setSelectedServiceName] = useState<string>(
    () => bookableServices[0]?.name || DEFAULT_SALON_SERVICES[0].name,
  );
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerPhoto, setCustomerPhoto] = useState<string>('');
  const [photoProgress, setPhotoProgress] = useState<number | null>(null);
  const [photoError, setPhotoError] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingToast, setBookingToast] = useState('');

  const bookingSectionRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (bookableServices.length > 0 && !bookableServices.some((s) => s.name === selectedServiceName)) {
      setSelectedServiceName(bookableServices[0].name);
    }
  }, [bookableServices, selectedServiceName]);

  const selectedService = useMemo(
    () => bookableServices.find((s) => s.name === selectedServiceName) || bookableServices[0],
    [bookableServices, selectedServiceName],
  );

  const loadQueue = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true);
      try {
        const list = await StorageService.fetchQueueEntries(bookingTargetId);
        setEntries(list);
      } finally {
        setQueueLoading(false);
        setRefreshing(false);
      }
    },
    [bookingTargetId],
  );

  useEffect(() => {
    setMyTicketId(StorageService.getMyTicketId(bookingTargetId));
    loadQueue(true);
    const interval = setInterval(() => {
      loadQueue(true);
    }, 5000);
    return () => clearInterval(interval);
  }, [bookingTargetId, loadQueue]);

  // Derived live queue metrics
  const servingEntry = useMemo(() => entries.find((e) => e.status === 'serving') || null, [entries]);
  const waitingEntries = useMemo(
    () => entries.filter((e) => e.status === 'waiting').sort((a, b) => a.token - b.token),
    [entries],
  );
  const myTicket = useMemo(
    () => (myTicketId ? entries.find((e) => e.id === myTicketId) || null : null),
    [entries, myTicketId],
  );

  const totalWaitMinutes = useMemo(() => {
    const waitingMins = waitingEntries.reduce((sum, e) => sum + (e.service_minutes || 25), 0);
    const servingRem = servingEntry ? Math.max(10, Math.round((servingEntry.service_minutes || 25) * 0.5)) : 0;
    return waitingMins + servingRem;
  }, [waitingEntries, servingEntry]);

  const myAheadCount = useMemo(() => {
    if (!myTicket || myTicket.status !== 'waiting') return 0;
    return waitingEntries.filter((e) => e.token < myTicket.token).length;
  }, [myTicket, waitingEntries]);

  const myTurnNumber = useMemo(() => {
    if (!myTicket) return 0;
    if (myTicket.status === 'serving') return 0;
    if (myTicket.status === 'waiting') return myAheadCount + 1;
    return 0;
  }, [myTicket, myAheadCount]);

  const myEstWait = useMemo(() => {
    if (!myTicket || myTicket.status !== 'waiting') return 0;
    const aheadMins = waitingEntries
      .filter((e) => e.token < myTicket.token)
      .reduce((sum, e) => sum + (e.service_minutes || 25), 0);
    const servingRem = servingEntry ? Math.max(8, Math.round((servingEntry.service_minutes || 25) * 0.5)) : 0;
    return aheadMins + servingRem;
  }, [myTicket, waitingEntries, servingEntry]);

  const nextTokenNumber = useMemo(
    () => entries.reduce((max, e) => Math.max(max, e.token), 0) + 1,
    [entries],
  );

  const handlePickService = (svc: BookableSalonService) => {
    setSelectedServiceName(svc.name);
    bookingSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');
    setPhotoProgress(10);
    try {
      const compressed = await StorageService.compressCustomerPhoto(file, (pct) => {
        setPhotoProgress(pct);
      });
      setCustomerPhoto(compressed);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Could not upload photo.');
    } finally {
      setTimeout(() => setPhotoProgress(null), 350);
      e.target.value = '';
    }
  };

  const handleBookChair = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError('');

    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.trim();
    if (cleanName.length < 2) {
      setBookingError('Please enter your full name.');
      return;
    }
    if (cleanPhone.replace(/\D/g, '').length < 7) {
      setBookingError('Please enter a valid mobile number.');
      return;
    }
    if (!customerPhoto) {
      setBookingError('Please upload your photo or reference style photo to complete booking.');
      return;
    }
    if (!selectedService) {
      setBookingError('Please choose a salon service.');
      return;
    }

    setSubmitting(true);
    try {
      const entry = await StorageService.joinQueueAsync(bookingTargetId, {
        customer_name: cleanName,
        customer_phone: cleanPhone,
        customer_photo: customerPhoto,
        service_name: selectedService.name,
        service_minutes: selectedService.minutes,
        service_price: selectedService.price,
        business_name: profile.business_name,
      });

      setMyTicketId(entry.id);
      setCustomerName('');
      setCustomerPhone('');
      setCustomerPhoto('');
      setBookingToast(`Confirmed! Your Token is #${entry.token}`);
      setTimeout(() => setBookingToast(''), 4000);
      await loadQueue(true);
      StorageService.recordAnalyticsEvent(profile.id, 'product_click', {
        source: 'salon_booking',
        service: selectedService.name,
        token: entry.token,
      }).catch(() => {});
    } catch {
      setBookingError('Could not confirm your booking right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelMyTicket = async () => {
    if (!myTicket) return;
    await StorageService.updateQueueEntryAsync(bookingTargetId, myTicket.id, 'skipped');
    StorageService.clearMyTicket(bookingTargetId);
    setMyTicketId(null);
    await loadQueue(true);
  };

  const handleBookAgain = () => {
    StorageService.clearMyTicket(bookingTargetId);
    setMyTicketId(null);
    bookingSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const whatsappHref = profile.whatsapp
    ? `https://wa.me/${profile.whatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
        profile.whatsapp_message || `Hi ${profile.business_name}, I'd like to book a salon appointment!`,
      )}`
    : '';
  const telHref = profile.phone ? `tel:${profile.phone.replace(/[^0-9+]/g, '')}` : '';
  const mapsHref = toSafeMapsUrl(
    profile.google_maps_url,
    [profile.address, profile.city, profile.state].filter(Boolean).join(', ') || profile.business_name,
  );

  const coverUrl = profile.cover_url?.trim() || DEFAULT_SALON_COVER;
  const logoUrl = profile.logo_url?.trim() || DEFAULT_SALON_LOGO;
  const gallery =
    profile.gallery && profile.gallery.length > 0 ? profile.gallery : DEFAULT_SALON_GALLERY;
  const specialtyTags =
    profile.service_tags && profile.service_tags.length > 0
      ? profile.service_tags
      : DEFAULT_SALON_TAGS;
  const businessHours =
    profile.business_hours && profile.business_hours.length > 0
      ? profile.business_hours
      : [
          { days: 'Mon – Fri', hours: '10:00 AM – 9:00 PM' },
          { days: 'Saturday', hours: '9:30 AM – 10:00 PM' },
          { days: 'Sunday', hours: '9:30 AM – 9:30 PM' },
        ];

  const headingColor = isDark ? '#F5F2EB' : '#161618';
  const surfaceBg = isDark ? 'bg-[#0E0E10] text-[#F5F2EB]' : 'bg-[#FAF9F6] text-[#161618]';
  const cardBg = isDark
    ? 'bg-[#16161A] border-white/[0.08] text-[#F5F2EB]'
    : 'bg-white border-black/[0.08] text-[#161618] shadow-[0_1px_2px_rgba(0,0,0,0.03)]';
  const subtleBg = isDark ? 'bg-[#1E1E24] text-[#F5F2EB]' : 'bg-[#F3F1EC] text-[#161618]';
  const mutedText = isDark ? 'text-[#B5B0A6]' : 'text-[#6B665D]';
  const borderColor = isDark ? 'border-white/[0.08]' : 'border-black/[0.08]';

  return (
    <div className={`min-h-screen flex flex-col ${surfaceBg}`} style={{ color: headingColor }}>
      {/* ---------------- HERO BANNER ---------------- */}
      <header className="relative">
        <div className="relative h-56 sm:h-72 w-full overflow-hidden">
          <img
            src={coverUrl}
            alt={profile.business_name}
            className="w-full h-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background: isDark
                ? 'linear-gradient(180deg, rgba(14,14,16,0.35) 0%, rgba(14,14,16,0.58) 55%, #0E0E10 100%)'
                : 'linear-gradient(180deg, rgba(22,22,24,0.35) 0%, rgba(22,22,24,0.62) 65%, #FAF9F6 100%)',
            }}
          />

          {/* Top Bar */}
          <div className="absolute inset-x-0 top-0 max-w-2xl mx-auto px-3.5 sm:px-4 pt-3.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold tracking-[0.1em] uppercase text-white bg-black/55 backdrop-blur-md px-2.5 py-1.5 rounded-full border border-white/15 whitespace-nowrap shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
              Live Queue Active
            </span>
            <button
              type="button"
              onClick={onShare}
              aria-label="Share salon page"
              className="w-9 h-9 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white flex items-center justify-center hover:bg-black/75 transition-colors shrink-0"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Identity Block */}
        <div className="max-w-2xl mx-auto px-4 sm:px-6 -mt-12 sm:-mt-14 relative z-10">
          <div className="flex flex-col sm:flex-row sm:items-end gap-3 sm:gap-4">
            <div
              className="w-18 h-18 sm:w-24 sm:h-24 rounded-full p-[3px] shrink-0 shadow-xl"
              style={{ background: `linear-gradient(135deg, ${accent}, #7A5C2B)` }}
            >
              <img
                src={logoUrl}
                alt={profile.business_name}
                className="w-full h-full rounded-full object-cover bg-[#16161A]"
              />
            </div>
            <div className="pb-0.5 min-w-0">
              <p
                className="text-[11px] font-semibold uppercase tracking-[0.16em]"
                style={{ color: accent }}
              >
                {profile.custom_texts?.tagline || profile.category || 'Luxury Hair & Grooming Studio'}
              </p>
              <h1
                className="text-[22px] sm:text-3xl font-bold tracking-tight leading-[1.15] mt-1 text-balance"
                style={{
                  fontFamily: "'Playfair Display', Georgia, serif",
                  color: headingColor,
                }}
              >
                {profile.business_name}
              </h1>
            </div>
          </div>

          <div className={`mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs ${mutedText}`}>
            {profile.verified && (
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-500">
                <CheckCircle2 className="w-3.5 h-3.5" /> Verified Salon
              </span>
            )}
            {(profile.city || profile.state) && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {[profile.city, profile.state].filter(Boolean).join(', ')}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              4.9 Studio Rating
            </span>
          </div>

          {profile.description && (
            <p className={`mt-3 text-sm leading-relaxed ${mutedText}`}>{profile.description}</p>
          )}

          {/* Primary Action Bar */}
          <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() =>
                bookingSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl text-sm font-bold tracking-wide transition-all active:scale-[0.98] shadow-sm"
              style={{ backgroundColor: accent, color: '#111113' }}
            >
              <Scissors className="w-4 h-4" />
              {profile.custom_texts?.cta_label || 'Book Your Chair'}
            </button>
            <div className="grid grid-cols-3 gap-2 sm:w-auto">
              {whatsappHref && entitlements.canUseBookingAndWhatsappCta && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    StorageService.recordAnalyticsEvent(profile.id, 'whatsapp_click', {
                      source: 'salon_hero',
                    }).catch(() => {})
                  }
                  className={`inline-flex items-center justify-center gap-1.5 py-3 px-3.5 rounded-xl border text-xs font-semibold transition-opacity hover:opacity-85 ${cardBg}`}
                >
                  <MessageCircle className="w-4 h-4 text-emerald-500" />
                  <span className="sm:hidden lg:inline">WhatsApp</span>
                </a>
              )}
              {telHref && (
                <a
                  href={telHref}
                  onClick={() =>
                    StorageService.recordAnalyticsEvent(profile.id, 'call_click', {
                      source: 'salon_hero',
                    }).catch(() => {})
                  }
                  className={`inline-flex items-center justify-center gap-1.5 py-3 px-3.5 rounded-xl border text-xs font-semibold transition-opacity hover:opacity-85 ${cardBg}`}
                >
                  <Phone className="w-4 h-4" style={{ color: accent }} />
                  <span>Call</span>
                </a>
              )}
              {entitlements.canUseContactLocation && (
                <a
                  href={mapsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    StorageService.recordAnalyticsEvent(profile.id, 'directions_click', {
                      source: 'salon_hero',
                    }).catch(() => {})
                  }
                  className={`inline-flex items-center justify-center gap-1.5 py-3 px-3.5 rounded-xl border text-xs font-semibold transition-opacity hover:opacity-85 ${cardBg}`}
                >
                  <Navigation className="w-4 h-4" style={{ color: accent }} />
                  <span>Map</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ---------------- STICKY STUDIO MENU ---------------- */}
      <ProgressiveBlur edge="viewport-top" tone="neutral" className="z-20" />
      <nav
        aria-label={`${profile.business_name} sections`}
        className={`sticky top-0 z-30 border-b backdrop-blur-xl ${
          isDark ? 'bg-[#0E0E10]/62 border-white/[0.08]' : 'bg-[#FAF9F6]/68 border-black/[0.08]'
        }`}
      >
        <div className="max-w-2xl mx-auto px-4 sm:px-6 h-11 flex items-center gap-4 overflow-x-auto [scrollbar-width:none]">
          {[
            { id: 'salon-queue', label: 'Live Queue' },
            { id: 'salon-services', label: 'Services' },
            { id: 'salon-booking', label: 'Book Chair' },
            ...(gallery.length > 0 ? [{ id: 'salon-gallery', label: 'Lookbook' }] : []),
            { id: 'salon-hours', label: 'Hours & Location' },
          ].map((navItem) => (
            <button
              key={navItem.id}
              type="button"
              onClick={() => document.getElementById(navItem.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="shrink-0 py-1 text-[12px] font-semibold opacity-75 hover:opacity-100 transition-opacity whitespace-nowrap"
              style={{ color: headingColor }}
            >
              {navItem.label}
            </button>
          ))}
        </div>
      </nav>

      <main className="max-w-2xl mx-auto w-full px-4 sm:px-6 py-7 space-y-8 flex-1">
        {/* ---------------- LIVE QUEUE BOARD ---------------- */}
        <ScrollReveal direction="up" distance={20}>
          <section id="salon-queue" className={`rounded-2xl border p-4 sm:p-5 scroll-mt-14 ${cardBg}`}>
          <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-dashed border-current/10">
            <div>
              <p
                className="text-[10px] font-bold uppercase tracking-[0.22em]"
                style={{ color: accent }}
              >
                Live Chair Status
              </p>
              <h2 className="text-base font-bold mt-0.5" style={{ color: headingColor }}>
                {profile.custom_texts?.booking_heading || 'Real-Time Queue & Turn Tracker'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => loadQueue(false)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-opacity hover:opacity-80 shrink-0 whitespace-nowrap ${borderColor}`}
              style={{ color: headingColor }}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {/* 3 Tabular Live Metrics */}
          <div className="grid grid-cols-3 gap-2 sm:gap-2.5 mt-4">
            <div className={`rounded-xl p-2.5 sm:p-3.5 text-center ${subtleBg}`}>
              <p className={`text-[10px] font-semibold uppercase tracking-wider ${mutedText}`}>
                In Line
              </p>
              <p className="text-xl sm:text-2xl font-extrabold tabular-nums mt-1" style={{ color: headingColor }}>
                {queueLoading ? '—' : waitingEntries.length}
              </p>
              <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                {waitingEntries.length === 1 ? 'person' : 'people'}
              </p>
            </div>

            <div className={`rounded-xl p-2.5 sm:p-3.5 text-center ${subtleBg}`}>
              <p className={`text-[10px] font-semibold uppercase tracking-wider ${mutedText}`}>
                Now Serving
              </p>
              <p className="text-xl sm:text-2xl font-extrabold tabular-nums mt-1" style={{ color: accent }}>
                {queueLoading ? '—' : servingEntry ? `#${servingEntry.token}` : 'Open'}
              </p>
              <p className={`text-[11px] mt-0.5 truncate ${mutedText}`}>
                {servingEntry ? maskCustomerName(servingEntry.customer_name) : 'Chair ready'}
              </p>
            </div>

            <div className={`rounded-xl p-2.5 sm:p-3.5 text-center ${subtleBg}`}>
              <p className={`text-[10px] font-semibold uppercase tracking-wider ${mutedText}`}>
                Est. Wait
              </p>
              <p className="text-xl sm:text-2xl font-extrabold tabular-nums mt-1" style={{ color: headingColor }}>
                {queueLoading ? '—' : totalWaitMinutes > 0 ? `~${totalWaitMinutes}m` : '0m'}
              </p>
              <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                {totalWaitMinutes > 0 ? 'for new booking' : 'Walk right in'}
              </p>
            </div>
          </div>

          {/* Customer's Active Token & Live Turn Pass */}
          {myTicket && (
            <div
              className="mt-4 rounded-xl border-2 p-4"
              style={{
                borderColor:
                  myTicket.status === 'serving'
                    ? '#10B981'
                    : myTicket.status === 'done'
                      ? '#71717A'
                      : accent,
                backgroundColor: isDark ? 'rgba(200,161,101,0.06)' : 'rgba(200,161,101,0.08)',
              }}
            >
              <div className="flex items-start gap-3.5">
                {myTicket.customer_photo ? (
                  <img
                    src={myTicket.customer_photo}
                    alt={myTicket.customer_name}
                    className="w-16 h-16 rounded-xl object-cover border-2 shrink-0"
                    style={{ borderColor: accent }}
                  />
                ) : (
                  <div
                    className="w-16 h-16 rounded-xl flex flex-col items-center justify-center shrink-0 font-black"
                    style={{ backgroundColor: accent, color: '#111113' }}
                  >
                    <span className="text-[9px] uppercase tracking-widest opacity-80">Token</span>
                    <span className="text-xl tabular-nums leading-none">#{myTicket.token}</span>
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded-md tabular-nums"
                      style={{ backgroundColor: accent, color: '#111113' }}
                    >
                      Your Token #{myTicket.token}
                    </span>
                    {myTicket.status === 'serving' && (
                      <span className="text-xs font-bold text-emerald-500">
                        It&apos;s Your Turn!
                      </span>
                    )}
                    {myTicket.status === 'waiting' && (
                      <span className="text-xs font-bold" style={{ color: accent }}>
                        {myAheadCount === 0
                          ? 'You are NEXT in line!'
                          : `Turn #${myTurnNumber} · ${myAheadCount} ${myAheadCount === 1 ? 'person' : 'people'} ahead`}
                      </span>
                    )}
                    {myTicket.status === 'done' && (
                      <span className="text-xs font-bold text-emerald-500">Service Completed</span>
                    )}
                  </div>

                  <p className="text-sm font-bold mt-1.5 truncate">
                    {myTicket.customer_name} · {myTicket.service_name}
                  </p>

                  {myTicket.status === 'waiting' && (
                    <p className={`text-xs mt-1 ${mutedText}`}>
                      Estimated wait: <strong className="tabular-nums">~{myEstWait} min</strong> ·{' '}
                      {servingEntry
                        ? `Currently serving Token #${servingEntry.token}`
                        : 'Stylist preparing next chair'}
                    </p>
                  )}
                  {myTicket.status === 'serving' && (
                    <p className="text-xs mt-1 text-emerald-500 font-medium">
                      Please head to your stylist chair now.
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-3.5 flex flex-wrap gap-2">
                {myTicket.status === 'waiting' && (
                  <button
                    type="button"
                    onClick={handleCancelMyTicket}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold hover:opacity-80 transition-opacity ${borderColor}`}
                  >
                    <X className="w-3.5 h-3.5" />
                    Cancel Booking
                  </button>
                )}
                {(myTicket.status === 'done' || myTicket.status === 'skipped') && (
                  <button
                    type="button"
                    onClick={handleBookAgain}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold"
                    style={{ backgroundColor: accent, color: '#111113' }}
                  >
                    <Scissors className="w-3.5 h-3.5" />
                    Book Another Service
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Live Queue Lineup Preview */}
          {(servingEntry || waitingEntries.length > 0) && (
            <div className="mt-4 pt-3.5 border-t border-dashed border-current/10">
              <div className="flex items-center justify-between mb-2">
                <span className={`text-[11px] font-semibold uppercase tracking-wider ${mutedText}`}>
                  Today&apos;s Live Queue
                </span>
                <span className={`text-[11px] tabular-nums ${mutedText}`}>
                  {(servingEntry ? 1 : 0) + waitingEntries.length} active
                </span>
              </div>
              <div className="space-y-1.5">
                {servingEntry && (
                  <div
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-emerald-500/30 ${
                      isDark ? 'bg-emerald-500/10' : 'bg-emerald-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-black tabular-nums text-emerald-500">
                        #{servingEntry.token}
                      </span>
                      <span className="text-xs font-semibold truncate">
                        {maskCustomerName(servingEntry.customer_name)}
                      </span>
                      <span className={`text-[11px] truncate ${mutedText}`}>
                        · {servingEntry.service_name}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-500 shrink-0">
                      In Chair
                    </span>
                  </div>
                )}
                {waitingEntries.slice(0, 5).map((entry, idx) => {
                  const isMine = entry.id === myTicketId;
                  return (
                    <div
                      key={entry.id}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl ${subtleBg} ${
                        isMine ? 'ring-1 ring-inset' : ''
                      }`}
                      style={isMine ? { borderColor: accent } : undefined}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xs font-bold tabular-nums" style={{ color: accent }}>
                          #{entry.token}
                        </span>
                        <span className="text-xs font-semibold truncate">
                          {isMine ? `${entry.customer_name} (You)` : maskCustomerName(entry.customer_name)}
                        </span>
                        <span className={`text-[11px] truncate ${mutedText}`}>
                          · {entry.service_name}
                        </span>
                      </div>
                      <span className={`text-[11px] font-semibold tabular-nums shrink-0 ${mutedText}`}>
                        {idx === 0 ? 'Next' : `Line #${idx + 1}`}
                      </span>
                    </div>
                  );
                })}
                {waitingEntries.length > 5 && (
                  <p className={`text-[11px] text-center pt-1 ${mutedText}`}>
                    +{waitingEntries.length - 5} more waiting in queue
                  </p>
                )}
              </div>
            </div>
          )}
        </section>
        </ScrollReveal>

        {/* ---------------- SERVICES MENU ---------------- */}
        <ScrollReveal direction="up" distance={20}>
        <section id="salon-services" className="scroll-mt-14">
          <div className="flex items-end justify-between mb-4">
            <div>
              <p
                className="text-[10px] font-bold uppercase tracking-[0.22em]"
                style={{ color: accent }}
              >
                Studio Menu
              </p>
              <h2
                className="text-xl sm:text-2xl font-bold mt-0.5"
                style={{ fontFamily: "'Playfair Display', Georgia, serif", color: headingColor }}
              >
                {profile.custom_texts?.services_heading || 'Salon Services'}
              </h2>
            </div>
            <span className={`text-xs font-medium ${mutedText}`}>
              {bookableServices.length} services
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {bookableServices.map((svc, idx) => {
              const isSelected = selectedService?.name === svc.name;
              return (
                <div
                  key={`${svc.id}-${idx}`}
                  className={`rounded-2xl border overflow-hidden flex flex-col transition-all ${cardBg}`}
                  style={isSelected ? { borderColor: accent } : undefined}
                >
                  <div
                    className="relative aspect-[16/10] w-full overflow-hidden cursor-pointer"
                    onClick={() => {
                      if (svc.product) onSelectProduct(svc.product);
                      else handlePickService(svc);
                    }}
                  >
                    <img
                      src={svc.image}
                      alt={svc.name}
                      className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                    />
                    <div className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-md bg-black/70 backdrop-blur-sm text-white text-[11px] font-semibold inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {svc.minutes} min
                    </div>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold leading-snug" style={{ color: headingColor }}>
                          {svc.name}
                        </h3>
                        <div className="text-right shrink-0">
                          <span className="text-sm font-extrabold tabular-nums" style={{ color: accent }}>
                            ₹{svc.price}
                          </span>
                          {svc.comparePrice && (
                            <span className={`block text-[11px] line-through tabular-nums ${mutedText}`}>
                              ₹{svc.comparePrice}
                            </span>
                          )}
                        </div>
                      </div>
                      {svc.description && (
                        <p className={`text-xs mt-1 line-clamp-2 ${mutedText}`}>{svc.description}</p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handlePickService(svc)}
                      className="w-full py-2.5 rounded-xl text-xs font-bold transition-all active:scale-[0.98]"
                      style={
                        isSelected
                          ? { backgroundColor: accent, color: '#111113' }
                          : {
                              backgroundColor: isDark ? '#23232A' : '#161618',
                              color: '#FFFFFF',
                            }
                      }
                    >
                      {isSelected ? 'Selected · Book Below' : 'Select & Book'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        </ScrollReveal>

        {/* ---------------- BOOKING FORM (NAME + PHONE + PHOTO) ---------------- */}
        <ScrollReveal direction="up" distance={20}>
        <section
          ref={bookingSectionRef}
          id="salon-booking"
          className={`rounded-2xl border p-5 sm:p-6 scroll-mt-14 ${cardBg}`}
        >
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-dashed border-current/10">
            <div>
              <p
                className="text-[10px] font-bold uppercase tracking-[0.22em]"
                style={{ color: accent }}
              >
                Instant Chair Booking
              </p>
              <h2
                className="text-xl sm:text-2xl font-bold mt-0.5"
                style={{ fontFamily: "'Playfair Display', Georgia, serif", color: headingColor }}
              >
                {profile.custom_texts?.booking_heading || 'Book Your Slot & Get Token'}
              </h2>
              <p className={`text-xs mt-1 ${mutedText}`}>
                Pick your service, enter your details, and upload a photo to confirm your turn.
              </p>
            </div>
            <div
              className="px-3 py-2 rounded-xl text-center shrink-0"
              style={{
                backgroundColor: isDark ? 'rgba(200,161,101,0.12)' : 'rgba(200,161,101,0.14)',
              }}
            >
              <p className="text-[9px] font-bold uppercase tracking-widest" style={{ color: accent }}>
                Next Token
              </p>
              <p className="text-lg font-black tabular-nums leading-tight" style={{ color: accent }}>
                #{nextTokenNumber}
              </p>
            </div>
          </div>

          {bookingToast && (
            <div className="mt-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {bookingToast}
            </div>
          )}

          <form onSubmit={handleBookChair} className="mt-5 space-y-4">
            {/* Step 1: Service Picker */}
            <div>
              <label
                className="block text-xs font-bold uppercase tracking-wider mb-2"
                style={{ color: headingColor }}
              >
                1. Choose Service
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {bookableServices.map((svc, idx) => {
                  const active = selectedService?.name === svc.name;
                  return (
                    <button
                      key={`pick-${svc.id}-${idx}`}
                      type="button"
                      onClick={() => setSelectedServiceName(svc.name)}
                      className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                        active ? '' : borderColor
                      }`}
                      style={
                        active
                          ? {
                              borderColor: accent,
                              backgroundColor: isDark
                                ? 'rgba(200,161,101,0.12)'
                                : 'rgba(200,161,101,0.10)',
                              color: headingColor,
                            }
                          : { color: headingColor }
                      }
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate" style={{ color: headingColor }}>
                          {svc.name}
                        </p>
                        <p className={`text-[11px] mt-0.5 ${mutedText}`}>{svc.minutes} min</p>
                      </div>
                      <span className="text-xs font-extrabold tabular-nums shrink-0" style={{ color: accent }}>
                        ₹{svc.price}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Customer Name & Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: headingColor }}
                >
                  2. Your Name *
                </label>
                <div className="relative">
                  <User className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${mutedText}`} />
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Rahul Sharma"
                    style={{ color: headingColor }}
                    className={`w-full pl-10 pr-3.5 py-3 rounded-xl border text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 transition-colors ${subtleBg} ${borderColor}`}
                  />
                </div>
              </div>

              <div>
                <label
                  className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                  style={{ color: headingColor }}
                >
                  3. Phone Number *
                </label>
                <div className="relative">
                  <Phone className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${mutedText}`} />
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    style={{ color: headingColor }}
                    className={`w-full pl-10 pr-3.5 py-3 rounded-xl border text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40 transition-colors ${subtleBg} ${borderColor}`}
                  />
                </div>
              </div>
            </div>

            {/* Step 3: Photo Upload with Progress Bar */}
            <div>
              <label
                className="block text-xs font-bold uppercase tracking-wider mb-1.5"
                style={{ color: headingColor }}
              >
                4. Upload Your Photo *
              </label>
              <p className={`text-[11px] mb-2.5 ${mutedText}`}>
                Upload your selfie or hairstyle reference photo so your stylist recognizes you at your turn.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />

              {customerPhoto ? (
                <div className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${subtleBg} ${borderColor}`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={customerPhoto}
                      alt="Uploaded preview"
                      className="w-14 h-14 rounded-xl object-cover border"
                      style={{ borderColor: accent }}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold flex items-center gap-1 text-emerald-500">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Photo attached
                      </p>
                      <p className={`text-[11px] ${mutedText}`}>Ready for salon check-in</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${borderColor}`}
                    >
                      Change
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomerPhoto('')}
                      aria-label="Remove photo"
                      className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`w-full p-5 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-colors hover:opacity-90 ${subtleBg} ${borderColor}`}
                >
                  <div
                    className="w-11 h-11 rounded-full flex items-center justify-center"
                    style={{
                      backgroundColor: isDark ? 'rgba(200,161,101,0.16)' : 'rgba(200,161,101,0.18)',
                      color: accent,
                    }}
                  >
                    <Camera className="w-5 h-5" />
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-bold inline-flex items-center gap-1.5">
                      <ImagePlus className="w-3.5 h-3.5" />
                      Tap to Take or Upload Photo
                    </p>
                  </div>
                </button>
              )}

              {photoProgress !== null && (
                <div className="mt-2.5 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-medium">
                    <span className={mutedText}>Processing photo...</span>
                    <span className="tabular-nums font-bold" style={{ color: accent }}>
                      {photoProgress}%
                    </span>
                  </div>
                  <div className={`h-1.5 w-full rounded-full overflow-hidden ${subtleBg}`}>
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{ width: `${photoProgress}%`, backgroundColor: accent }}
                    />
                  </div>
                </div>
              )}

              {photoError && <p className="mt-1.5 text-xs text-red-500 font-medium">{photoError}</p>}
            </div>

            {bookingError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 text-xs font-medium">
                {bookingError}
              </div>
            )}

            {/* Live Summary + Submit */}
            <div className={`p-3.5 rounded-xl flex items-center justify-between gap-3 ${subtleBg}`}>
              <div className="text-xs">
                <p className="font-bold">
                  {selectedService?.name} · ₹{selectedService?.price ?? 0}
                </p>
                <p className={`text-[11px] mt-0.5 ${mutedText}`}>
                  <Users className="w-3 h-3 inline mr-1" />
                  {waitingEntries.length} in line ahead · Token #{nextTokenNumber}
                </p>
              </div>
              <span className="text-xs font-bold tabular-nums shrink-0" style={{ color: accent }}>
                ~{totalWaitMinutes}m wait
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting || photoProgress !== null}
              className="w-full py-3.5 px-5 rounded-xl text-sm font-extrabold tracking-wide inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-60"
              style={{ backgroundColor: accent, color: '#111113' }}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Confirming Your Token...
                </>
              ) : (
                <>
                  <Ticket className="w-4 h-4" />
                  Confirm Booking &amp; Get Token #{nextTokenNumber}
                </>
              )}
            </button>
          </form>
        </section>
        </ScrollReveal>

        {/* ---------------- STUDIO GALLERY ---------------- */}
        {gallery.length > 0 && (
          <ScrollReveal direction="up" distance={20}>
          <section id="salon-gallery" className="scroll-mt-14">
            <div className="mb-3.5">
              <p
                className="text-[10px] font-bold uppercase tracking-[0.22em]"
                style={{ color: accent }}
              >
                Lookbook
              </p>
              <h2
                className="text-xl font-bold mt-0.5"
                style={{ fontFamily: "'Playfair Display', Georgia, serif", color: headingColor }}
              >
                {profile.custom_texts?.gallery_heading || 'Inside Our Studio'}
              </h2>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {gallery.slice(0, 6).map((src, idx) => (
                <div
                  key={`gal-${idx}`}
                  className={`aspect-square rounded-xl overflow-hidden border ${borderColor}`}
                >
                  <img
                    src={src}
                    alt={`${profile.business_name} work ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          </section>
          </ScrollReveal>
        )}

        {/* ---------------- SPECIALTIES ---------------- */}
        <ScrollReveal direction="up" distance={20}>
        <section className={`rounded-2xl border p-5 ${cardBg}`}>
          <div className="flex items-center gap-2 mb-3.5">
            <Sparkles className="w-4 h-4" style={{ color: accent }} />
            <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: headingColor }}>
              Why Choose Us
            </h2>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {specialtyTags.slice(0, 8).map((tag, idx) => (
              <li key={`${tag}-${idx}`} className="flex items-center gap-2.5 text-sm">
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: isDark ? 'rgba(200,161,101,0.16)' : 'rgba(200,161,101,0.18)',
                    color: accent,
                  }}
                >
                  <Check className="w-3 h-3" strokeWidth={3} />
                </span>
                <span>{tag}</span>
              </li>
            ))}
          </ul>
        </section>
        </ScrollReveal>

        {/* ---------------- HOURS & LOCATION ---------------- */}
        <ScrollReveal direction="up" distance={20}>
        <section id="salon-hours" className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 scroll-mt-14">
          <div className={`rounded-2xl border p-5 ${cardBg}`}>
            <h3
              className="text-xs font-bold uppercase tracking-wider flex items-center gap-2 mb-3"
              style={{ color: headingColor }}
            >
              <Clock className="w-4 h-4" style={{ color: accent }} />
              {profile.custom_texts?.hours_heading || 'Salon Hours'}
            </h3>
            <div className="space-y-2 text-xs">
              {businessHours.map((row, idx) => (
                <div
                  key={`${row.days}-${idx}`}
                  className="flex items-center justify-between gap-2 pb-1.5 border-b border-dashed border-current/10 last:border-0 last:pb-0"
                >
                  <span className={mutedText}>{row.days}</span>
                  <span className="font-semibold tabular-nums">{row.hours}</span>
                </div>
              ))}
            </div>
          </div>

          <div className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 ${cardBg}`}>
            <div>
              <h3
                className="text-xs font-bold uppercase tracking-wider flex items-center gap-2 mb-3"
                style={{ color: headingColor }}
              >
                <MapPin className="w-4 h-4" style={{ color: accent }} />
                Visit Studio
              </h3>
              <p className={`text-xs leading-relaxed ${mutedText}`}>
                {[profile.address, profile.city, profile.state, profile.country]
                  .filter(Boolean)
                  .join(', ') || 'Walk-ins & online bookings welcome daily.'}
              </p>
              {profile.phone && (
                <a
                  href={telHref}
                  className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                  style={{ color: accent }}
                >
                  <Phone className="w-3.5 h-3.5" />
                  {profile.phone}
                </a>
              )}
            </div>
            <button
              type="button"
              onClick={onShare}
              style={{ color: headingColor }}
              className={`w-full py-2.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-85 transition-opacity ${borderColor}`}
            >
              <Share2 className="w-3.5 h-3.5" />
              Share Salon QR Card
            </button>
          </div>
        </section>
        </ScrollReveal>

        {/* ---------------- SOCIAL LINKS ---------------- */}
        {links.length > 0 && (
          <section>
            <h2
              className="text-xs font-bold uppercase tracking-wider mb-3"
              style={{ color: headingColor }}
            >
              {profile.custom_texts?.contact_heading || 'Connect With Us'}
            </h2>
            <LinksList links={links} profile={profile} />
          </section>
        )}

        {/* ---------------- REVIEWS ---------------- */}
        {reviews.length > 0 && <ReviewsSection reviews={reviews} />}
      </main>

      {/* ---------------- LINKOS BRANDING FOOTER ---------------- */}
      <SiteFooter profile={profile} />
    </div>
  );
};
