import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  X,
  ArrowLeft,
  ArrowRight,
  Rocket,
  Store,
  Phone,
  Package,
  Check,
  Copy,
  Download,
  ExternalLink,
  LayoutDashboard,
  QrCode as QrIcon,
  Plus,
  Trash2,
  Loader2,
  Crown,
  Image as ImageIcon,
  Camera,
  Share2,
  Star,
  MapPin,
  GripVertical,
  Mail,
  Sparkles,
  MessageCircle,
  Upload,
  Briefcase,
  Lock,
  Eye,
  EyeOff,
  ChevronDown,
  Globe,
  RefreshCw,
  AlertCircle,
  Volume2,
} from 'lucide-react';
import useSWR, { useSWRConfig } from 'swr';
import { Profile, Product, Review } from '../../types';
import { StorageService } from '../../lib/storage';
import { playPublishSuccessSound } from '../../lib/successSound';
import { getAppHost, displaySlugUrl, fullSlugUrl } from '../../lib/siteConfig';
import {
  createWebsiteFromContent,
  deleteWebsite,
  DuplicateTemplateError,
  fetchMyWebsites,
  findWebsiteByTemplate,
  generateRandomAvailableSlug,
  isSlugAvailable,
  suggestSlugs,
  type WebsiteRecord,
} from '../../lib/websites';
import { useUploadProgress, UploadProgressBar } from '../UploadProgressBar';
import { PageTemplate, TEMPLATE_CATEGORIES } from '../../data/templates';
import { GoogleMapEmbed, buildMapQuery, isValidMapsLink } from '../common/GoogleMapEmbed';
import { Toggle, TipBox, StarInput, SOCIAL_PLATFORMS, BrandIcon, SERVICE_ICONS } from './WizardUI';
import { PlanLimitError, nextUpgradeTier, usePlanEntitlements } from '../../lib/planLimits';
import { isProTemplate, useTemplateOverrides } from '../../lib/templateService';
import { PlanFeatureLock, PlanLimitBanner } from '../common/PlanUpgradeGate';
import { planDrawer } from '../../lib/planDrawerStore';
import { LinkosBrand } from '../common/LinkOsLogo';

interface TemplateApplyWizardProps {
  template: PageTemplate;
  existingProfile: Profile | null;
  onClose: () => void;
  onPublished: (profile: Profile) => void;
  /** Create Website flow: publish creates a user-owned website instead of
   *  overwriting the user's My Page profile. */
  websiteMode?: boolean;
  onWebsitePublished?: (site: WebsiteRecord) => void;
  /** Suggested URL slug, prefilled from the Create Website page's name field. */
  initialSlug?: string;
}

interface ProductDraft {
  id?: string;
  name: string;
  price: string;
  offerPrice: string;
  offerOn: boolean;
  category: string;
  description: string;
  image: string;
  available: boolean;
}

interface ServiceDraft {
  name: string;
  description: string;
  icon: string;
  enabled: boolean;
}

interface ReviewDraft {
  author_name: string;
  rating: number;
  text: string;
  date: string;
}

interface SocialDraft {
  platform: string;
  url: string;
  enabled: boolean;
}

const CAFE_DEMO_GALLERY = ['/images/cafe/interior.webp', '/images/cafe/cappuccino.webp', '/images/cafe/cake.webp', '/images/cafe/latte.webp'];

const CAFE_DEMO_PRODUCTS: ProductDraft[] = [
  { name: 'Cappuccino', price: '120', offerPrice: '100', offerOn: true, category: 'Drinks', description: 'Rich & Smooth. A perfect start to your day.', image: '/images/cafe/cappuccino.webp', available: true },
  { name: 'Classic Burger', price: '180', offerPrice: '150', offerOn: true, category: 'Food', description: 'Juicy, delicious and always a favorite.', image: '/images/cafe/burger.webp', available: true },
  { name: 'Chocolate Cake', price: '140', offerPrice: '', offerOn: false, category: 'Desserts', description: 'Rich chocolate with a soft and moist texture.', image: '/images/cafe/cake.webp', available: true },
  { name: 'Iced Latte', price: '130', offerPrice: '110', offerOn: true, category: 'Drinks', description: 'Chilled coffee for a cooler you.', image: '/images/cafe/latte.webp', available: true },
];

const CAFE_DEMO_SERVICES: ServiceDraft[] = [
  { name: 'Dine-in', description: 'Enjoy a cozy dining experience at our cafe.', icon: 'utensils', enabled: true },
  { name: 'Takeaway', description: 'Quick and easy takeaway service.', icon: 'bag', enabled: true },
  { name: 'Home Delivery', description: 'Fresh food delivered to your doorstep.', icon: 'bike', enabled: true },
  { name: 'Event & Party Booking', description: 'Book for birthdays, meetups and events.', icon: 'calendar', enabled: true },
  { name: 'Free WiFi', description: 'High speed WiFi for all customers.', icon: 'wifi', enabled: true },
  { name: 'Custom Orders', description: 'Let us know your special request.', icon: 'settings', enabled: true },
];

const CAFE_DEMO_REVIEWS: ReviewDraft[] = [
  { author_name: 'Rahul Verma', rating: 5, text: 'Amazing coffee and peaceful ambience. The staff is very friendly. Highly recommended!', date: '12 Aug 2024' },
  { author_name: 'Sana Khan', rating: 5, text: 'Love the food! Great taste and beautiful interior. Best cafe in Berhampore!', date: '5 Aug 2024' },
  { author_name: 'Arjun Das', rating: 4, text: 'Nice place to hangout with friends. Cappuccino was excellent!', date: '28 Jul 2024' },
];

const CAFE_DEMO_SOCIAL: SocialDraft[] = [
  { platform: 'instagram', url: 'https://instagram.com/urbanbrew', enabled: true },
  { platform: 'facebook', url: 'https://facebook.com/urbanbrew', enabled: true },
  { platform: 'youtube', url: 'https://youtube.com/@urbanbrew', enabled: true },
  { platform: 'whatsapp', url: 'https://wa.me/919876543210', enabled: true },
  { platform: 'twitter', url: 'https://twitter.com/urbanbrew', enabled: false },
  { platform: 'linkedin', url: 'https://linkedin.com/company/urbanbrew', enabled: true },
  { platform: 'tiktok', url: 'https://tiktok.com/@urbanbrew', enabled: false },
  { platform: 'website', url: 'https://www.urbanbrew.in', enabled: true },
];

const SALON_DEMO_GALLERY = ['/images/salon/haircut.jpg', '/images/salon/beard.jpg', '/images/salon/spa.jpg'];

const SALON_DEMO_PRODUCTS: ProductDraft[] = [
  { name: 'Signature Haircut & Styling', price: '299', offerPrice: '249', offerOn: true, category: 'Haircut', description: 'Precision scissor & fade cut with blow-dry finish (30 min).', image: '/images/salon/haircut.jpg', available: true },
  { name: 'Luxury Beard Sculpt & Towel', price: '199', offerPrice: '', offerOn: false, category: 'Beard & Grooming', description: 'Hot towel prep, razor lining, and beard oil finish (20 min).', image: '/images/salon/beard.jpg', available: true },
  { name: 'Haircut + Beard Royal Combo', price: '449', offerPrice: '399', offerOn: true, category: 'Haircut', description: 'Complete haircut, beard trim, and relaxing wash (45 min).', image: '/images/salon/haircut.jpg', available: true },
  { name: 'Relaxing Hair Wash & Head Spa', price: '399', offerPrice: '', offerOn: false, category: 'Spa & Facial', description: 'Deep scalp massage with nourishing serum & steam (30 min).', image: '/images/salon/spa.jpg', available: true },
  { name: 'De-Tan & Glow Facial', price: '699', offerPrice: '599', offerOn: true, category: 'Spa & Facial', description: 'Brightening organic facial for instant glow (45 min).', image: '/images/salon/spa.jpg', available: true },
];

const SALON_DEMO_SERVICES: ServiceDraft[] = [
  { name: 'Precision Haircuts', description: 'Tailored fades, classic cuts & modern styling.', icon: 'sparkles', enabled: true },
  { name: 'Beard Styling', description: 'Hot towel straight-razor sculpting & grooming.', icon: 'settings', enabled: true },
  { name: 'Keratin & Hair Spa', description: 'Deep conditioning & damage repair treatments.', icon: 'sparkles', enabled: true },
  { name: 'Live Token Queue', description: 'Book online and track your exact turn number.', icon: 'calendar', enabled: true },
  { name: 'Sanitized Tools', description: 'Hospital-grade sterilization between every client.', icon: 'settings', enabled: true },
  { name: 'Bridal & Groom Prep', description: 'Special occasion grooming & styling packages.', icon: 'calendar', enabled: true },
];

const SALON_DEMO_REVIEWS: ReviewDraft[] = [
  { author_name: 'Aarav Sen', rating: 5, text: 'Booked my haircut online, saw exactly 2 people ahead, walked in right on my turn! Best salon experience.', date: '18 Oct 2025' },
  { author_name: 'Riya Chatterjee', rating: 5, text: 'Loved the hair spa and serene studio vibe. Zero waiting thanks to the live token tracker.', date: '2 Nov 2025' },
  { author_name: 'Kabir Roy', rating: 5, text: 'Sharpest fade and beard sculpt in town. Super clean tools and friendly stylists.', date: '14 Nov 2025' },
];

const SALON_DEMO_SOCIAL: SocialDraft[] = [
  { platform: 'instagram', url: 'https://instagram.com/royalcutssalon', enabled: true },
  { platform: 'facebook', url: 'https://facebook.com/royalcutssalon', enabled: true },
  { platform: 'whatsapp', url: 'https://wa.me/919876543210', enabled: true },
  { platform: 'youtube', url: '', enabled: false },
  { platform: 'twitter', url: '', enabled: false },
  { platform: 'linkedin', url: '', enabled: false },
  { platform: 'tiktok', url: '', enabled: false },
  { platform: 'website', url: '', enabled: false },
];

const CLOTHING_DEMO_GALLERY = [
  '/images/collage/clothing.webp',
  '/images/cards/retail.webp',
  '/images/cards/portfolio.webp',
];

const CLOTHING_DEMO_PRODUCTS: ProductDraft[] = [
  { name: 'Handloom Oxford Shirt', price: '2890', offerPrice: '2490', offerOn: true, category: 'Shirts', description: 'Tailored long-staple cotton shirt with mother-of-pearl buttons.', image: '', available: true },
  { name: 'Merino Crewneck Sweater', price: '3690', offerPrice: '3290', offerOn: true, category: 'Knitwear', description: 'Fine 100% Australian merino wool with ribbed collar and cuffs.', image: '', available: true },
  { name: 'Selvedge Field Jacket', price: '4990', offerPrice: '', offerOn: false, category: 'Outerwear', description: 'Structured cotton canvas jacket with four utility pockets.', image: '', available: true },
  { name: 'Heavyweight Loopback Hoodie', price: '3190', offerPrice: '2790', offerOn: true, category: 'Hoodies', description: '420 GSM organic French terry hoodie with matte drawcords.', image: '', available: true },
  { name: 'Heavy Cotton Atelier Tee', price: '1490', offerPrice: '', offerOn: false, category: 'Tees', description: '260 GSM combed jersey crew tee in a relaxed boxy block.', image: '', available: true },
  { name: 'Structured Wool Trench', price: '6990', offerPrice: '6290', offerOn: true, category: 'Coats', description: 'Double-faced wool coat with horn buttons and storm welt.', image: '', available: true },
];

const CLOTHING_DEMO_SERVICES: ServiceDraft[] = [
  { name: 'Tailored Fit & Alterations', description: 'Complimentary sleeve and hem tailoring on every order.', icon: 'sparkles', enabled: true },
  { name: 'Express Dispatch', description: 'Same-day dispatch across India with tracked courier.', icon: 'bike', enabled: true },
  { name: 'Gift Packaging', description: 'Signature linen garment bag and handwritten note.', icon: 'bag', enabled: true },
  { name: 'Easy 7-Day Exchange', description: 'Hassle-free size swap from your doorstep.', icon: 'settings', enabled: true },
];

const CLOTHING_DEMO_REVIEWS: ReviewDraft[] = [
  { author_name: 'Meera Kapoor', rating: 5, text: 'The Handloom Oxford Shirt drapes effortlessly and the fabric weight feels genuinely luxury.', date: '2 days ago' },
  { author_name: 'Kabir Malhotra', rating: 5, text: 'Ordered the Merino Crewneck and Selvedge Jacket — impeccable stitching and fast delivery.', date: '1 week ago' },
];

const CLOTHING_DEMO_SOCIAL: SocialDraft[] = [
  { platform: 'instagram', url: 'https://instagram.com/vastraatelier', enabled: true },
  { platform: 'whatsapp', url: 'https://wa.me/919876543210', enabled: true },
  { platform: 'facebook', url: '', enabled: false },
  { platform: 'youtube', url: '', enabled: false },
  { platform: 'twitter', url: '', enabled: false },
  { platform: 'linkedin', url: '', enabled: false },
  { platform: 'tiktok', url: '', enabled: false },
  { platform: 'website', url: '', enabled: false },
];

const QUICK_ACTIONS = ['WhatsApp', 'Call', 'Directions', 'Email'];

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30);

const STEPS = [
  { id: 0, label: 'Business', icon: Store },
  { id: 1, label: 'Photos & Bio', icon: ImageIcon },
  { id: 2, label: 'Contact & Location', icon: Phone },
  { id: 3, label: 'Products', icon: Package },
  { id: 4, label: 'Services', icon: Briefcase },
  { id: 5, label: 'Reviews', icon: Star },
  { id: 6, label: 'Social Links', icon: Share2 },
];

const inputCls =
  'w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D1D1D6] bg-white text-[15px] sm:text-[14px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/20 focus:border-[#007AFF] transition-all';

const labelCls = 'block text-[13px] font-semibold text-[#1C1C1E] mb-1.5';

const todayLabel = () =>
  new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export const TemplateApplyWizard: React.FC<TemplateApplyWizardProps> = ({
  template,
  existingProfile,
  onClose,
  onPublished,
  websiteMode = false,
  onWebsitePublished,
  initialSlug,
}) => {
  const navigate = useNavigate();
  const { mutate: globalMutate } = useSWRConfig();
  const { entitlements } = usePlanEntitlements(
    existingProfile?.plan || StorageService.getActiveUser()?.plan
  );
  const { data: myWebsites = [], mutate: mutateMyWebsites } = useSWR(
    websiteMode ? 'my-websites' : null,
    fetchMyWebsites,
  );
  const { data: templateOverrides } = useTemplateOverrides();
  const tplOverride = templateOverrides?.[template.id];
  const existingTemplateSite = websiteMode
    ? findWebsiteByTemplate(myWebsites, template.id)
    : undefined;
  const atWebsiteLimit =
    websiteMode &&
    !existingTemplateSite &&
    entitlements.websiteLimit !== null &&
    myWebsites.length >= entitlements.websiteLimit;
  const isLockedPremium = isProTemplate(template) && !entitlements.canUsePremiumTemplates;
  const productLimit = entitlements.productLimit;

  const [confirmDeleteExisting, setConfirmDeleteExisting] = useState(false);
  const [deletingExisting, setDeletingExisting] = useState(false);
  const [deleteExistingError, setDeleteExistingError] = useState<string | null>(null);

  const [step, setStep] = useState(0);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishedProfile, setPublishedProfile] = useState<Profile | null>(null);
  const [createdSite, setCreatedSite] = useState<WebsiteRecord | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const bodyScrollRef = useRef<HTMLDivElement>(null);
  const stepButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const isCafe = template.layout === 'cafe';
  const isSalon = template.layout === 'salon';
  const isClothingRail = template.layout === 'clothing-rail';

  // ---- Step 0: Business ----
  const [businessName, setBusinessName] = useState(existingProfile?.business_name || '');
  const [category, setCategory] = useState(existingProfile?.category || template.category);
  const [description, setDescription] = useState(existingProfile?.description || '');
  const hasExplicitInitialSlug = Boolean(initialSlug?.trim());
  const [username, setUsername] = useState(() => {
    if (hasExplicitInitialSlug) return slugify(initialSlug!.trim());
    if (!websiteMode && existingProfile?.username) return existingProfile.username;
    return '';
  });
  const [usernameTouched, setUsernameTouched] = useState(
    websiteMode || hasExplicitInitialSlug || Boolean(existingProfile?.username),
  );
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'short' | 'checking' | 'taken' | 'free'>('idle');
  const [usernameSuggestions, setUsernameSuggestions] = useState<string[]>([]);
  const [randomizingSlug, setRandomizingSlug] = useState(false);
  const [showLinkosBranding, setShowLinkosBranding] = useState<boolean>(
    existingProfile?.show_branding !== false
  );

  // Start with a verified unique random address in websiteMode (or when no handle exists yet)
  useEffect(() => {
    const needsInitialRandom =
      (websiteMode && !hasExplicitInitialSlug) || (!websiteMode && !existingProfile?.username && !hasExplicitInitialSlug);
    if (!needsInitialRandom) return;
    let cancelled = false;
    setRandomizingSlug(true);
    setUsernameStatus('checking');
    generateRandomAvailableSlug('site', { excludeProfileId: existingProfile?.id })
      .then((rand) => {
        if (cancelled) return;
        setUsername(rand);
        setUsernameTouched(true);
        setUsernameStatus('free');
        setUsernameSuggestions([]);
      })
      .finally(() => {
        if (!cancelled) setRandomizingSlug(false);
      });
    return () => {
      cancelled = true;
    };
  }, [websiteMode, hasExplicitInitialSlug, existingProfile?.id, existingProfile?.username]);

  const handleRandomizeAddress = async () => {
    setRandomizingSlug(true);
    setUsernameStatus('checking');
    setUsernameSuggestions([]);
    try {
      const rand = await generateRandomAvailableSlug('site', {
        excludeProfileId: existingProfile?.id,
      });
      setUsernameTouched(true);
      setUsername(rand);
      setUsernameStatus('free');
    } finally {
      setRandomizingSlug(false);
    }
  };

  // Scroll wizard content cleanly to top & keep active step pill visible when switching steps
  useEffect(() => {
    bodyScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    stepButtonRefs.current[step]?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [step]);

  // Lock background page scroll while wizard is open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // ---- Step 1: Photos & Bio ----
  const [avatarUrl, setAvatarUrl] = useState(
    existingProfile?.avatar_url || template.preview_url || (isSalon ? '/images/salon/logo.jpg' : isCafe ? '/images/cafe/logo.webp' : ''),
  );
  const [coverUrl, setCoverUrl] = useState(
    existingProfile?.cover_url || template.cover_url || (isSalon ? '/images/salon/cover.jpg' : isCafe ? '/images/cafe/cover.webp' : ''),
  );
  const [gallery, setGallery] = useState<string[]>(
    existingProfile?.gallery?.length
      ? existingProfile.gallery
      : isSalon
        ? SALON_DEMO_GALLERY
        : isCafe
          ? CAFE_DEMO_GALLERY
          : isClothingRail
            ? CLOTHING_DEMO_GALLERY
            : [],
  );
  const [bio, setBio] = useState(
    existingProfile?.bio ||
      (isSalon
        ? 'Luxury haircuts, beard sculpting, and hair spa with live queue tracking. Book your chair online and skip the wait.'
        : isCafe
          ? 'Great coffee, delicious food and a cozy ambience. Your everyday escape.'
          : isClothingRail
            ? 'Small-batch seasonal garments cut from organic cotton, handloom oxford, and fine merino wool.'
            : ''),
  );
  const logoInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);


  // ---- Step 2: Contact & Location ----
  const [phone, setPhone] = useState(existingProfile?.phone || '');
  const [whatsapp, setWhatsapp] = useState(existingProfile?.whatsapp || '');
  const [email, setEmail] = useState(existingProfile?.email || '');
  const [website, setWebsite] = useState(existingProfile?.website || '');
  const [address, setAddress] = useState(existingProfile?.address || '');
  const [city, setCity] = useState(existingProfile?.city || '');
  const [stateName, setStateName] = useState(existingProfile?.state || '');
  const [pinCode, setPinCode] = useState(existingProfile?.pin_code || '');
  const [mapsUrl, setMapsUrl] = useState(existingProfile?.google_maps_url || '');
  const [mapZoom, setMapZoom] = useState(14);
  const [quickActions, setQuickActions] = useState<string[]>(existingProfile?.quick_actions || QUICK_ACTIONS);

  // ---- Step 3: Products ----
  const [productDrafts, setProductDrafts] = useState<ProductDraft[]>(
    existingProfile && !isSalon && !isClothingRail
      ? [{ name: '', price: '', offerPrice: '', offerOn: false, category: '', description: '', image: '', available: true }]
      : isSalon
        ? SALON_DEMO_PRODUCTS
        : isCafe
          ? CAFE_DEMO_PRODUCTS
          : isClothingRail
            ? CLOTHING_DEMO_PRODUCTS
            : [{ name: '', price: '', offerPrice: '', offerOn: false, category: '', description: '', image: '', available: true }]
  );
  // Prefill the Products step with the user's existing My Page catalog so
  // Create Website starts from everything they already added.
  useEffect(() => {
    if (!existingProfile?.id || isClothingRail) return;
    let cancelled = false;
    StorageService.getProducts(existingProfile.id).then((items) => {
      if (cancelled || items.length === 0) return;
      setProductDrafts(
        items.map((p) => ({
          id: p.id,
          name: p.name,
          price: String(p.price ?? ''),
          offerPrice: p.discount_pct && p.price ? String(Math.round(p.price * (1 - p.discount_pct / 100))) : '',
          offerOn: Boolean(p.discount_pct),
          category: p.category || '',
          description: p.description || '',
          image: p.image_url || '',
          available: p.available,
        })),
      );
    }).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [existingProfile?.id, isClothingRail]);
  const [productCategories, setProductCategories] = useState<string[]>(
    isSalon
      ? ['Haircut', 'Beard & Grooming', 'Spa & Facial']
      : isCafe
        ? ['Drinks', 'Food', 'Desserts']
        : isClothingRail
          ? ['Shirts', 'Knitwear', 'Outerwear', 'Hoodies', 'Tees', 'Coats']
          : []
  );
  const [productFilter, setProductFilter] = useState('All');
  const csvInputRef = useRef<HTMLInputElement>(null);

  // ---- Step 4: Services ----
  const [services, setServices] = useState<ServiceDraft[]>(
    existingProfile?.service_details?.length && !isSalon && !isClothingRail
      ? existingProfile.service_details.map((s) => ({ name: s.name, description: s.description, icon: s.icon || 'sparkles', enabled: s.enabled }))
      : isSalon
        ? SALON_DEMO_SERVICES
        : isCafe
          ? CAFE_DEMO_SERVICES
          : isClothingRail
            ? CLOTHING_DEMO_SERVICES
            : []
  );

  // ---- Step 5: Reviews ----
  const [reviewMode, setReviewMode] = useState<'add' | 'import'>('add');
  const [reviews, setReviews] = useState<ReviewDraft[]>(
    existingProfile?.reviews?.length && !isSalon && !isClothingRail
      ? existingProfile.reviews.map((r) => ({ author_name: r.author_name, rating: r.rating, text: r.text, date: r.date }))
      : isSalon
        ? SALON_DEMO_REVIEWS
        : isCafe
          ? CAFE_DEMO_REVIEWS
          : isClothingRail
            ? CLOTHING_DEMO_REVIEWS
            : []
  );

  // ---- Step 6: Social links ----
  const [socials, setSocials] = useState<SocialDraft[]>(() => {
    if (existingProfile?.social_links?.length && !isSalon && !isClothingRail) return existingProfile.social_links;
    if (isSalon) return SALON_DEMO_SOCIAL;
    if (isCafe) return CAFE_DEMO_SOCIAL;
    if (isClothingRail) return CLOTHING_DEMO_SOCIAL;
    return SOCIAL_PLATFORMS.map((p) => ({ platform: p.key, url: '', enabled: false }));
  });

  // Legacy flat fields kept in sync for older layouts
  const flatSocial = (key: string) => socials.find((s) => s.platform === key)?.url || '';

  // Auto-slug username from business name only in My Page mode if user hasn't touched it
  useEffect(() => {
    if (!usernameTouched && !websiteMode) {
      setUsername(slugify(businessName));
    }
  }, [businessName, usernameTouched, websiteMode]);

  // Debounced live Supabase availability check across both websites and profiles
  useEffect(() => {
    const clean = slugify(username);
    if (!username.trim()) {
      setUsernameStatus('idle');
      setUsernameSuggestions([]);
      return;
    }
    if (clean.length < 4) {
      setUsernameStatus('short');
      setUsernameSuggestions([]);
      return;
    }
    let cancelled = false;
    setUsernameStatus('checking');
    const t = setTimeout(async () => {
      const free = websiteMode
        ? await isSlugAvailable(clean, { excludeProfileId: existingProfile?.id })
        : await StorageService.checkUsernameAvailability(clean, existingProfile?.id);
      if (cancelled) return;
      setUsernameStatus(free ? 'free' : 'taken');
      if (!free) {
        const nextSuggestions = websiteMode
          ? await suggestSlugs(clean, { excludeProfileId: existingProfile?.id })
          : await StorageService.suggestAvailableUsernames(clean, existingProfile?.id);
        if (!cancelled) setUsernameSuggestions(nextSuggestions);
      } else {
        setUsernameSuggestions([]);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [username, existingProfile?.id, websiteMode]);

  const liveUrl = useMemo(
    () =>
      websiteMode && createdSite
        ? fullSlugUrl(createdSite.slug)
        : fullSlugUrl(slugify(username) || 'your-business'),
    [username, createdSite, websiteMode]
  );

  useEffect(() => {
    if (publishedProfile) {
      QRCode.toDataURL(liveUrl, {
        width: 480,
        margin: 1.5,
        color: { dark: '#111827', light: '#FFFFFF' },
        errorCorrectionLevel: 'H',
      })
        .then((url: string) => setQrDataUrl(url))
        .catch(() => setQrDataUrl(''));
    }
  }, [publishedProfile, liveUrl]);

  const soundPlayedRef = useRef(false);

  useEffect(() => {
    if (!publishedProfile) {
      soundPlayedRef.current = false;
      return;
    }
    if (!soundPlayedRef.current) {
      soundPlayedRef.current = true;
      playPublishSuccessSound();
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [publishedProfile, onClose]);

  const canProceed = () => {
    switch (step) {
      case 0:
        return (
          businessName.trim().length >= 2 &&
          slugify(username).length >= 4 &&
          usernameStatus === 'free' &&
          !randomizingSlug
        );
      case 2:
        return phone.trim().length >= 6;
      case 3:
        // Products are optional when creating a website — the user may not
        // have a catalog yet. My Page creation still requires one.
        return websiteMode || productDrafts.some((p) => p.name.trim().length >= 2);
      default:
        return true;
    }
  };

  /* Upload file functionality */
  const up = useUploadProgress();
  const uploadingImage = up.active;

  const uploadFile = async (file: File | undefined): Promise<string | null> => {
    if (!file) return null;
    try {
      return await up.run('Processing image…', (report) => StorageService.uploadImage(file, 'products', report), file.name);
    } catch (err) {
      console.error('Image upload failed:', err);
      return null;
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const url = await uploadFile(e.target.files?.[0]);
    if (url) setAvatarUrl(url);
    e.target.value = '';
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const url = await uploadFile(e.target.files?.[0]);
    if (url) setCoverUrl(url);
    e.target.value = '';
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 20 - gallery.length);
    if (files.length === 0) return;
    try {
      const urls = await up.run(`Processing ${files.length} image${files.length === 1 ? '' : 's'}…`, async (report) => {
        const out: string[] = [];
        for (let i = 0; i < files.length; i++) {
          const u = await StorageService.uploadImage(files[i], 'products', (p) =>
            report(Math.round(((i + p / 100) / files.length) * 100)),
          );
          if (u) out.push(u);
        }
        return out;
      }, files.length === 1 ? files[0].name : `${files.length} files`);
      setGallery((g) => [...g, ...urls] as string[]);
    } catch (err) {
      console.error('Gallery upload failed:', err);
    } finally {
      e.target.value = '';
    }
  };

  const handleProductImageUpload = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const url = await uploadFile(e.target.files?.[0]);
    if (url) updateDraft(index, { image: url });
    e.target.value = '';
  };

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await up.runFile(file, 'Importing CSV…', (report) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onprogress = (ev) => {
            if (ev.lengthComputable) report(Math.round((ev.loaded / ev.total) * 90));
          };
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Failed to read CSV'));
          reader.readAsText(file);
        }),
      );
      const rows = text.split(/\r?\n/).filter(Boolean);
      const imported: ProductDraft[] = rows.slice(1).map((line) => {
        const [name, price, cat, desc] = line.split(',').map((s) => s.trim());
        return {
          name: name || '',
          price: price || '',
          offerPrice: '',
          offerOn: false,
          category: cat && productCategories.includes(cat) ? cat : productCategories[0] || '',
          description: desc || '',
          image: '',
          available: true,
        };
      }).filter((p) => p.name);
      if (imported.length) {
        setProductDrafts((d) => {
          const combined = [...d.filter((p) => p.name.trim()), ...imported];
          return productLimit !== null ? combined.slice(0, productLimit) : combined;
        });
      }
    } catch (err) {
      console.error('CSV import failed:', err);
    } finally {
      e.target.value = '';
    }
  };

  /* Publish profile */
  const handlePublish = async () => {
    setPublishing(true);
    setPublishError(null);
    try {
      const now = new Date().toISOString();
      const resolvedExistingProfile =
        existingProfile || (await StorageService.getCurrentUserProfile().catch(() => null));
      const activeUser = StorageService.getActiveUser();
      const profile: Profile = {
        ...(resolvedExistingProfile || {
          id: '',
          user_id: activeUser?.id || '',
          logo_url: '',
          plan: 'free' as const,
          created_at: now,
        }),
        business_name: businessName.trim(),
        username: username.trim().toLowerCase(),
        category,
        description: description.trim(),
        phone: phone.trim(),
        whatsapp: entitlements.canUseBookingAndWhatsappCta ? (whatsapp || phone).replace(/[^0-9+]/g, '') : '',
        email: email.trim(),
        website: flatSocial('website') || website.trim(),
        address: entitlements.canUseContactLocation ? address.trim() : '',
        city: entitlements.canUseContactLocation ? city.trim() : '',
        state: entitlements.canUseContactLocation ? stateName.trim() : '',
        country: existingProfile?.country || 'India',
        pin_code: entitlements.canUseContactLocation ? (pinCode.trim() || undefined) : undefined,
        google_maps_url: entitlements.canUseContactLocation ? mapsUrl.trim() : '',
        quick_actions: quickActions.filter((action) => {
          if (action === 'WhatsApp' && !entitlements.canUseBookingAndWhatsappCta) return false;
          if (action === 'Directions' && !entitlements.canUseContactLocation) return false;
          return true;
        }),
        logo_url: avatarUrl.trim() || existingProfile?.logo_url || '',
        avatar_url: avatarUrl.trim() || existingProfile?.avatar_url,
        cover_url: coverUrl.trim() || existingProfile?.cover_url,
        bio: bio.trim() || description.trim(),
        stats: existingProfile?.stats,
        business_hours: entitlements.canUseContactLocation
          ? existingProfile?.business_hours?.length
            ? existingProfile.business_hours
            : isSalon
              ? [
                  { days: 'Mon – Fri', hours: '10:00 AM – 9:00 PM' },
                  { days: 'Saturday', hours: '9:30 AM – 10:00 PM' },
                  { days: 'Sunday', hours: '9:30 AM – 9:30 PM' },
                ]
              : []
          : [],
        gallery: entitlements.canUsePhotoGallery ? gallery : [],
        service_tags: Array.from(new Set(services.filter((s) => s.enabled && s.name.trim()).map((s) => s.name.trim()))),
        service_details: services.filter((s) => s.name.trim()).map((s) => ({ name: s.name.trim(), description: s.description.trim(), icon: s.icon, enabled: s.enabled })),
        reviews: entitlements.canUseReviews
          ? reviews
              .filter((r) => r.author_name.trim() && r.text.trim())
              .map((r, i) => ({ id: `rev_${Date.now()}_${i}`, author_name: r.author_name.trim(), rating: r.rating, text: r.text.trim(), date: r.date }) as Review)
          : [],
        social_links: entitlements.canUseSocialLinks ? socials.filter((s) => s.enabled && s.url.trim()) : [],
        instagram: entitlements.canUseSocialLinks ? (flatSocial('instagram') || existingProfile?.instagram) : '',
        facebook: entitlements.canUseSocialLinks ? (flatSocial('facebook') || existingProfile?.facebook) : '',
        youtube: entitlements.canUseSocialLinks ? (flatSocial('youtube') || existingProfile?.youtube) : '',
        twitter: entitlements.canUseSocialLinks ? (flatSocial('twitter') || existingProfile?.twitter) : '',
        theme: template.theme,
        theme_mode: tplOverride?.services?.theme_mode || (isSalon ? 'dark' : existingProfile?.theme_mode),
        accent_color: template.accent_color,
        button_style: template.button_style,
        font_family: template.font_family,
        text_colors: tplOverride?.services?.text_colors || existingProfile?.text_colors,
        custom_texts: tplOverride?.services?.custom_texts || existingProfile?.custom_texts,
        template_id: template.id,
        show_branding: entitlements.canRemoveBranding ? showLinkosBranding : true,
        queue_enabled: entitlements.canUseBookingAndWhatsappCta
          ? (isSalon || template.queue_type ? true : existingProfile?.queue_enabled)
          : false,
        services: isSalon
          ? (() => {
              const valid = productDrafts.filter((p) => p.name.trim().length >= 2);
              if (valid.length > 0) {
                return valid.map((d) => {
                  const matchedTpl = template.services?.find(
                    (ts) => ts.name.toLowerCase() === d.name.trim().toLowerCase(),
                  );
                  return {
                    name: d.name.trim(),
                    price: Number(d.price) || matchedTpl?.price || 299,
                    minutes: matchedTpl?.minutes || 30,
                  };
                });
              }
              return template.services?.length ? template.services : existingProfile?.services;
            })()
          : template.services?.length
            ? template.services
            : existingProfile?.services,
        updated_at: now,
      };

      const validDraftsRaw = productDrafts.filter((p) => p.name.trim().length >= 2);
      const validDrafts = productLimit !== null ? validDraftsRaw.slice(0, productLimit) : validDraftsRaw;

      // Create Website flow: store the wizard content as a NEW user-owned
      // website. My Page stays untouched; the template library is never
      // modified. Website content, including products, is saved in the
      // Supabase websites row as one complete snapshot.
      if (websiteMode) {
        const websiteProducts = validDrafts
          .map((draft, i) => {
            const price = Number(draft.price) || 0;
            const offer = Number(draft.offerPrice) || 0;
            return {
              id: `website_product_${Date.now()}_${i}`,
              name: draft.name.trim(),
              description: draft.description.trim(),
              price,
              currency: 'INR',
              image_url: draft.image.trim(),
              category: draft.category || category,
              available: draft.available,
              featured: false,
              sort_order: 100 + i,
              offer_price:
                entitlements.canUseDiscounts && draft.offerOn && offer > 0 && offer < price
                  ? offer
                  : undefined,
              discount_pct:
                entitlements.canUseDiscounts && draft.offerOn && offer > 0 && offer < price
                  ? Math.round((1 - offer / price) * 100)
                  : undefined,
            };
          });
        const websiteContent = { ...profile, products: websiteProducts } as Profile;
        const cleanSlug = slugify(username);
        const site = await createWebsiteFromContent(
          template.id,
          profile.business_name,
          websiteContent,
          cleanSlug,
          { strictSlug: true },
        );
        if (!site) {
          setPublishError('Website was not saved. Please sign in and try again.');
          return;
        }
        void globalMutate('my-websites');
        setCreatedSite(site);
        setPublishedProfile(profile);
        onWebsitePublished?.(site);
        return;
      }

      const saved = await StorageService.saveProfile(profile);

      const existingProducts = await StorageService.getProducts(saved.id).catch(() => []);
      const keptIds = new Set(
        validDrafts.map((d) => d.id).filter((id): id is string => Boolean(id)),
      );
      for (const oldProd of existingProducts) {
        if (!keptIds.has(oldProd.id)) {
          await StorageService.deleteProduct(oldProd.id);
        }
      }

      for (let i = 0; i < validDrafts.length; i++) {
        const draft = validDrafts[i];
        const price = Number(draft.price) || 0;
        const offer = Number(draft.offerPrice) || 0;
        const product: Product = {
          id: draft.id || `prod_${Date.now()}_${i}`,
          profile_id: saved.id,
          name: draft.name.trim(),
          description: draft.description.trim(),
          price,
          currency: 'INR',
          image_url: draft.image.trim(),
          category: draft.category || category,
          available: draft.available,
          featured: i === 0,
          sort_order: i,
          discount_pct:
            entitlements.canUseDiscounts && draft.offerOn && offer > 0 && offer < price
              ? Math.round((1 - offer / price) * 100)
              : undefined,
          created_at: now,
          updated_at: now,
        };
        await StorageService.saveProduct(product);
      }

      StorageService.setActiveUser({
        id: saved.user_id,
        email: saved.email || `${saved.username}@linkos.app`,
        business_name: saved.business_name,
        username: saved.username,
      });

      setPublishedProfile(saved);
      onPublished(saved);
    } catch (err) {
      console.error('Publish failed:', err);
      if (err instanceof DuplicateTemplateError) {
        setPublishError(err.message);
        void globalMutate('my-websites');
      } else if (err instanceof PlanLimitError) {
        setPublishError(err.message);
      } else if (err instanceof Error && /already taken|at least 4 characters/i.test(err.message)) {
        setUsernameStatus('taken');
        setPublishError(err.message);
      } else if (websiteMode) {
        setPublishError('Could not save your website. Please check your connection and try again.');
      } else {
        setPublishError('Could not publish your page. Please try again.');
      }
    } finally {
      setPublishing(false);
    }
  };

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(liveUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWhatsAppShare = () => {
    const business = publishedProfile?.business_name || businessName.trim() || 'my website';
    const text = `Check out ${business} on LinkOS: ${liveUrl}`;
    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer',
    );
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `${username}-linkos-qr.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const updateDraft = (index: number, patch: Partial<ProductDraft>) => {
    setProductDrafts((drafts) => drafts.map((d, i) => (i === index ? { ...d, ...patch } : d)));
  };

  const updateService = (index: number, patch: Partial<ServiceDraft>) => {
    setServices((list) => list.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  };

  const updateReview = (index: number, patch: Partial<ReviewDraft>) => {
    setReviews((list) => list.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  };

  const updateSocial = (platform: string, patch: Partial<SocialDraft>) => {
    setSocials((list) => list.map((s) => (s.platform === platform ? { ...s, ...patch } : s)));
  };

  const openInMaps = () => {
    const url = mapsUrl.trim() && isValidMapsLink(mapsUrl)
      ? mapsUrl.trim()
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const mapQuery = useMemo(() => {
    const q = buildMapQuery([address, city, stateName]);
    return q || buildMapQuery([businessName, city]) || 'India';
  }, [address, city, stateName, businessName]);

  const visibleProducts = productFilter === 'All' ? productDrafts : productDrafts.filter((p) => p.category === productFilter);
  const enabledSocials = socials.filter((s) => s.enabled && s.url.trim());
  const atProductLimit = productLimit !== null && productDrafts.length >= productLimit;

  const progressPct = Math.round(((step + 1) / STEPS.length) * 100);
  const activeStepMeta = STEPS[step];

  /* Full-Page Live Celebration Screen — checked BEFORE existingTemplateSite/atWebsiteLimit so mutating my-websites never overrides the live confirmation */
  if (publishedProfile) {
    const liveHref =
      websiteMode && createdSite ? `/${createdSite.slug}` : `/${publishedProfile.username}`;
    const confettiPieces = [
      { tx: '-88px', ty: '-74px', rot: '-140deg', color: '#34C759', delay: '0.06s', size: 'w-2.5 h-2.5 rounded-full' },
      { tx: '86px', ty: '-68px', rot: '160deg', color: '#007AFF', delay: '0.08s', size: 'w-2.5 h-2.5 rounded-sm' },
      { tx: '-64px', ty: '-104px', rot: '-210deg', color: '#FF9500', delay: '0.1s', size: 'w-2 h-2 rounded-full' },
      { tx: '62px', ty: '-102px', rot: '190deg', color: '#AF52DE', delay: '0.12s', size: 'w-2 h-2 rounded-sm' },
      { tx: '-112px', ty: '-18px', rot: '120deg', color: '#30B0C7', delay: '0.14s', size: 'w-2 h-2 rounded-full' },
      { tx: '110px', ty: '-16px', rot: '-120deg', color: '#FF3B30', delay: '0.15s', size: 'w-2 h-2 rounded-sm' },
      { tx: '-34px', ty: '-116px', rot: '220deg', color: '#34C759', delay: '0.11s', size: 'w-2 h-3 rounded-sm' },
      { tx: '34px', ty: '-114px', rot: '-200deg', color: '#007AFF', delay: '0.09s', size: 'w-2 h-3 rounded-sm' },
    ];

    return createPortal(
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="wizard-live-title"
        className="ios-modal-solid fixed inset-0 z-[130] overflow-y-auto bg-[#F2F2F7] dark:bg-[#0B0B0F] text-[#1C1C1E] dark:text-[#F5F5F7]"
      >
        {/* Subtle radial celebration ambiance */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 overflow-hidden"
        >
          <div
            className="absolute -top-32 left-1/2 -translate-x-1/2 w-[560px] h-[360px] rounded-full opacity-45 dark:opacity-25 blur-3xl"
            style={{ background: 'radial-gradient(circle, rgba(52,199,89,0.28) 0%, rgba(0,122,255,0.16) 50%, transparent 75%)' }}
          />
        </div>

        <div className="relative z-10 min-h-dvh w-full max-w-xl mx-auto flex flex-col px-5 sm:px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {/* Top Bar */}
          <div className="flex items-center justify-between py-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-white dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] px-3 py-1.5 text-[12.5px] font-semibold text-[#15803D] dark:text-[#4CD964]">
              <span className="w-2 h-2 rounded-full bg-[#34C759]" aria-hidden="true" />
              Live on LinkOS
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => playPublishSuccessSound()}
                aria-label="Replay success sound"
                title="Replay sound"
                className="w-10 h-10 rounded-full bg-white dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] text-[#007AFF] hover:bg-[#F8F9FB] dark:hover:bg-[#2C2C2E] flex items-center justify-center transition-colors cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="w-10 h-10 rounded-full bg-white dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] text-[#6B7280] dark:text-[#AEAEB2] hover:text-[#1C1C1E] dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Main Centered Celebration Content */}
          <div className="ios-confirm-sheet flex-1 flex flex-col justify-center py-6 sm:py-10">
            {/* Hero Checkmark + Confetti Sparkles */}
            <div className="text-center">
              <div className="relative mx-auto w-24 h-24 flex items-center justify-center">
                {confettiPieces.map((piece, idx) => (
                  <span
                    key={idx}
                    aria-hidden="true"
                    className={`lk-confetti-piece ${piece.size}`}
                    style={
                      {
                        backgroundColor: piece.color,
                        '--tx': piece.tx,
                        '--ty': piece.ty,
                        '--rot': piece.rot,
                        '--delay': piece.delay,
                      } as React.CSSProperties
                    }
                  />
                ))}
                <span
                  aria-hidden="true"
                  className="ios-confirm-ring absolute inset-0 rounded-full border-2 border-[#34C759]/55"
                />
                <span
                  aria-hidden="true"
                  className="ios-confirm-ring absolute inset-2 rounded-full border border-[#34C759]/35"
                />
                <div className="ios-confirm-badge w-[72px] h-[72px] rounded-full bg-[#34C759] flex items-center justify-center shadow-[0_14px_34px_-8px_rgba(52,199,89,0.55)]">
                  <Check className="w-9 h-9 text-white" strokeWidth={2.8} aria-hidden="true" />
                </div>
              </div>

              <h2
                id="wizard-live-title"
                className="mt-6 text-[28px] sm:text-[34px] font-bold tracking-[-0.03em] text-[#1C1C1E] dark:text-white leading-tight"
              >
                Your website is live
              </h2>
              <p className="mt-2 text-[14.5px] sm:text-[15.5px] leading-[1.45] text-[#6B7280] dark:text-[#98989D] max-w-md mx-auto">
                <span className="font-semibold text-[#1C1C1E] dark:text-white">{publishedProfile.business_name}</span>
                {' '}is now live using <span className="font-medium text-[#1C1C1E] dark:text-[#E5E5EA]">{template.name}</span>.
              </p>
            </div>

            {/* Live URL Card */}
            <div className="mt-7 p-2.5 pl-4 rounded-2xl bg-white dark:bg-[#1C1C1E] border border-[#E5E5EA] dark:border-[#2C2C2E] flex items-center justify-between gap-2.5 shadow-[0_4px_20px_-8px_rgba(0,0,0,0.08)]">
              <span className="text-[13px] sm:text-[14px] font-mono text-[#1C1C1E] dark:text-[#F5F5F7] truncate select-all">
                {liveUrl}
              </span>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="shrink-0 inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl bg-[#007AFF]/10 dark:bg-[#007AFF]/20 hover:bg-[#007AFF]/18 text-[13px] font-semibold text-[#007AFF] dark:text-[#5AC8FA] transition-colors whitespace-nowrap cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-[#34C759]" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4 text-[#007AFF] dark:text-[#5AC8FA]" aria-hidden="true" />
                )}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            {/* QR & Share Card */}
            <div className="mt-3.5 p-4 sm:p-5 rounded-2xl border border-[#E5E5EA] dark:border-[#2C2C2E] bg-white dark:bg-[#1C1C1E] flex flex-col sm:flex-row items-center gap-4 sm:gap-5 text-center sm:text-left shadow-[0_4px_20px_-8px_rgba(0,0,0,0.08)]">
              <div className="qr-light-surface shrink-0 w-32 h-32 sm:w-28 sm:h-28 rounded-2xl bg-white p-2 border border-[#E5E5EA] flex items-center justify-center">
                {qrDataUrl?.trim() ? (
                  <img
                    src={qrDataUrl.trim()}
                    alt={`QR code for ${publishedProfile.business_name}`}
                    className="w-full h-full object-contain rounded-lg"
                  />
                ) : (
                  <QrIcon className="w-8 h-8 text-[#8E8E93]" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-[16px] font-semibold text-[#1C1C1E] dark:text-white tracking-[-0.01em]">
                  Share &amp; QR Code
                </h3>
                <p className="mt-1 text-[13px] leading-[1.4] text-[#6B7280] dark:text-[#98989D]">
                  Scan with any phone camera or share directly with your customers.
                </p>
                <div className="mt-3.5 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadQr}
                    disabled={!qrDataUrl}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 h-10 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] border border-[#E5E5EA] dark:border-[#3A3A3C] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] disabled:opacity-50 text-[13px] font-semibold text-[#1C1C1E] dark:text-white transition-colors whitespace-nowrap cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
                  >
                    <Download className="w-4 h-4 text-[#007AFF]" aria-hidden="true" />
                    <span>Download QR</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleWhatsAppShare}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 h-10 rounded-xl bg-[#34C759] hover:bg-[#2DB24D] text-white text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34C759]/40"
                  >
                    <MessageCircle className="w-4 h-4 text-white" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Actions */}
          <div className="pt-3 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="inline-flex items-center justify-center gap-2 h-12 rounded-2xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[15px] font-semibold transition-colors whitespace-nowrap cursor-pointer active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
              >
                <LayoutDashboard className="w-4 h-4 text-white" aria-hidden="true" />
                <span>Go to Dashboard</span>
              </button>
              <a
                href={liveHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 h-12 rounded-2xl border border-[#E5E5EA] dark:border-[#2C2C2E] bg-white dark:bg-[#1C1C1E] hover:bg-[#F8F9FB] dark:hover:bg-[#2C2C2E] text-[15px] font-semibold text-[#1C1C1E] dark:text-white transition-colors whitespace-nowrap active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/40"
              >
                <ExternalLink className="w-4 h-4 text-[#007AFF]" aria-hidden="true" />
                <span>Open Live Page</span>
              </a>
            </div>
            <p className="text-center text-[12px] leading-[1.35] text-[#8E8E93] dark:text-[#636366]">
              Edit content, products, branding, and QR codes anytime from your dashboard.
            </p>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  if (existingTemplateSite) {
    const handleDeleteAndReuse = async () => {
      setDeletingExisting(true);
      setDeleteExistingError(null);
      try {
        const ok = await deleteWebsite(existingTemplateSite.id);
        if (!ok) {
          setDeleteExistingError('Could not delete the existing website. Please try again.');
          return;
        }
        setConfirmDeleteExisting(false);
        await mutateMyWebsites();
        await globalMutate('my-websites');
      } catch {
        setDeleteExistingError('Could not delete the existing website. Please try again.');
      } finally {
        setDeletingExisting(false);
      }
    };

    return createPortal(
      <div
        className="fixed inset-0 z-[130] bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-5"
        onClick={onClose}
      >
        <div
          role="dialog"
          aria-modal="true"
          className="ios-modal-solid bg-white rounded-t-[28px] sm:rounded-[28px] shadow-[0_24px_70px_-12px_rgba(0,0,0,0.35)] border border-[#E5E5EA] w-full max-w-md p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] relative"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-10 h-1 rounded-full bg-[#D1D1D6] mx-auto mb-3 sm:hidden" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#F2F2F7] text-[#6B7280] hover:text-[#1C1C1E] hover:bg-[#E5E5EA] flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="w-12 h-12 rounded-2xl bg-[#FF9500]/12 text-[#FF9500] flex items-center justify-center">
            <AlertCircle className="w-6 h-6" />
          </div>

          <h2 className="mt-4 text-[19px] font-bold tracking-[-0.02em] text-[#111827]">
            Template Already In Use
          </h2>
          <p className="mt-1.5 text-[14px] text-[#3C3C43] leading-[1.45]">
            You already created a website using{' '}
            <span className="font-semibold text-[#111827]">{template.name}</span>. Delete your existing website first if you want to create a new one with this template.
          </p>

          <div className="mt-4 rounded-xl border border-[#E5E5EA] bg-[#F8F9FB] p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-[#1C1C1E] truncate">
                {existingTemplateSite.name}
              </p>
              <p className="text-[12px] font-mono text-[#6B7280] truncate">
                {displaySlugUrl(existingTemplateSite.slug)}
              </p>
            </div>
            <span
              className={`shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                existingTemplateSite.status === 'live'
                  ? 'bg-[#34C759]/12 text-[#15803D]'
                  : 'bg-[#FF9500]/12 text-[#B45309]'
              }`}
            >
              {existingTemplateSite.status === 'live' ? 'Live' : 'Draft'}
            </span>
          </div>

          {deleteExistingError && (
            <p className="mt-3 text-[13px] font-medium text-[#FF3B30]">{deleteExistingError}</p>
          )}

          <div className="mt-5 space-y-2.5">
            {!confirmDeleteExisting ? (
              <button
                type="button"
                onClick={() => setConfirmDeleteExisting(true)}
                className="w-full h-11 rounded-xl bg-[#FF3B30] hover:bg-[#E0332A] text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Trash2 className="w-4 h-4 text-white" />
                Delete Existing Website &amp; Reuse
              </button>
            ) : (
              <div className="rounded-xl border border-[#FF3B30]/35 bg-[#FF3B30]/6 p-3 space-y-2.5">
                <p className="text-[13px] font-semibold text-[#B91C1C]">
                  Permanently delete &ldquo;{existingTemplateSite.name}&rdquo;? This cannot be undone.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={deletingExisting}
                    onClick={() => setConfirmDeleteExisting(false)}
                    className="h-9 rounded-lg border border-[#E5E5EA] bg-white text-[13px] font-semibold text-[#3C3C43] hover:bg-[#F2F2F7] disabled:opacity-60"
                  >
                    Keep Site
                  </button>
                  <button
                    type="button"
                    disabled={deletingExisting}
                    onClick={() => void handleDeleteAndReuse()}
                    className="h-9 rounded-lg bg-[#FF3B30] hover:bg-[#E0332A] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                  >
                    {deletingExisting && <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />}
                    Confirm Delete
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate(`/dashboard/websites/${existingTemplateSite.id}`);
                }}
                className="h-10 rounded-xl border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] text-[13px] font-semibold text-[#1C1C1E] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-[#007AFF]" />
                Manage Site
              </button>
              <button
                type="button"
                onClick={onClose}
                className="h-10 rounded-xl border border-[#E5E5EA] bg-[#F8F9FB] hover:bg-[#ECEEF2] text-[13px] font-semibold text-[#4B5563] transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>,
      document.body,
    );
  }

  if (isLockedPremium || atWebsiteLimit) {
    return createPortal(
      <div
        className="fixed inset-0 z-[130] bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-5"
        onClick={onClose}
      >
        <div
          role="dialog"
          aria-modal="true"
          className="ios-modal-solid bg-white rounded-t-[28px] sm:rounded-[28px] shadow-[0_24px_70px_-12px_rgba(0,0,0,0.35)] border border-[#E5E5EA] w-full max-w-lg p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] relative"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-10 h-1 rounded-full bg-[#D1D1D6] mx-auto mb-3 sm:hidden" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#F2F2F7] text-[#6B7280] hover:text-[#1C1C1E] hover:bg-[#E5E5EA] flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <PlanFeatureLock
            compact
            title={
              isLockedPremium
                ? `Unlock "${template.name}" Premium Template`
                : `Website Limit Reached (${myWebsites.length}/${entitlements.websiteLimit})`
            }
            description={
              isLockedPremium
                ? 'Premium templates are included starting on the Starter plan. Upgrade to unlock all industry designs.'
                : `Your ${entitlements.planName} plan includes up to ${entitlements.websiteLimit} ${
                    entitlements.websiteLimit === 1 ? 'website' : 'websites'
                  }. Upgrade your plan to launch additional websites.`
            }
            requiredPlan={isLockedPremium ? 'starter' : nextUpgradeTier(entitlements.planId) || 'pro'}
            currentPlan={entitlements.planId}
          />
        </div>
      </div>,
      document.body
    );
  }

  /* Main wizard */
  return createPortal(
    <div
      className="fixed inset-0 z-[130] bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-5"
      onClick={onClose}
    >
      <UploadProgressBar
        {...up}
        tone="light"
        className="fixed bottom-4 left-1/2 z-[140] w-72 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl border border-[#E5E5EA] bg-white/95 backdrop-blur-xl p-3 shadow-xl"
      />
      <div
        role="dialog"
        aria-modal="true"
        className="ios-modal-solid bg-white rounded-t-[28px] sm:rounded-[28px] shadow-[0_24px_70px_-12px_rgba(0,0,0,0.35)] border border-[#E5E5EA] w-full max-w-2xl h-[94dvh] sm:h-auto sm:max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile sheet handle */}
        <div className="pt-2.5 pb-0.5 flex justify-center sm:hidden shrink-0">
          <div className="w-10 h-1 rounded-full bg-[#D1D1D6]" />
        </div>

        {/* Header */}
        <div className="px-5 sm:px-7 pt-3.5 sm:pt-5 pb-3.5 border-b border-[#E5E5EA] shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center flex-wrap gap-2">
                <h2 className="text-[19px] sm:text-[21px] font-bold tracking-[-0.02em] text-[#1C1C1E]">
                  Set up your website
                </h2>
                {template.is_pro && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#B45309]">
                    <Crown className="w-3.5 h-3.5 text-[#F59E0B]" />
                    Premium
                  </span>
                )}
              </div>
              <p className="text-[12px] sm:text-[13px] text-[#6B7280] mt-0.5 truncate">
                {template.name} · {template.category}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close setup"
              className="w-9 h-9 rounded-full bg-[#F2F2F7] text-[#6B7280] hover:text-[#1C1C1E] hover:bg-[#E5E5EA] flex items-center justify-center shrink-0 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Step progress summary + smooth bar */}
          <div className="mt-3.5">
            <div className="flex items-center justify-between text-[12px] mb-1.5">
              <span className="font-semibold text-[#1C1C1E]">
                Step {step + 1} of {STEPS.length}{' '}
                <span className="text-[#8E8E93] font-normal">· {activeStepMeta.label}</span>
              </span>
              <span className="font-semibold text-[#007AFF] tabular-nums">{progressPct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#E5E5EA] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#007AFF] transition-all duration-300 ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Clean scrollable step tabs with smooth edge padding */}
        <div className="relative bg-[#F8F9FB] border-b border-[#E5E5EA] shrink-0">
          <div className="px-5 sm:px-7 py-2.5 flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden scroll-px-5">
            {STEPS.map((s) => {
              const Icon = s.icon;
              const active = step === s.id;
              const done = step > s.id;
              return (
                <button
                  key={s.id}
                  ref={(el) => {
                    stepButtonRefs.current[s.id] = el;
                  }}
                  type="button"
                  onClick={() => !publishing && setStep(s.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl text-[12px] font-semibold transition-all ${
                    active
                      ? 'bg-[#007AFF] text-white shadow-sm'
                      : done
                      ? 'bg-white text-[#1C1C1E] border border-[#34C759]/40'
                      : 'bg-white text-[#6B7280] border border-[#E5E5EA] hover:border-[#D1D1D6] hover:text-[#1C1C1E]'
                  }`}
                >
                  {done ? (
                    <span className="w-4 h-4 rounded-full bg-[#34C759]/15 text-[#34C759] flex items-center justify-center">
                      <Check className="w-2.5 h-2.5" strokeWidth={3} />
                    </span>
                  ) : (
                    <Icon className="w-3.5 h-3.5" />
                  )}
                  <span>{s.label}</span>
                </button>
              );
            })}
            <span className="w-3 shrink-0" aria-hidden="true" />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#F8F9FB] to-transparent"
          />
        </div>

        {/* Body */}
        <div ref={bodyScrollRef} className="flex-1 overflow-y-auto overscroll-contain">
          <div className="px-5 sm:px-7 py-5 sm:py-6">
            {step === 0 && (
              <div className="space-y-4">
                {/* Group 1: Business Identity */}
                <div className="p-4 sm:p-5 rounded-2xl bg-[#F8F9FB] border border-[#E5E5EA] space-y-4">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-[#007AFF]/10 text-[#007AFF] flex items-center justify-center shrink-0">
                      <Store className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="text-[15px] font-bold text-[#1C1C1E] leading-tight">
                        Business Details
                      </h3>
                      <p className="text-[12px] text-[#6B7280]">
                        Core information displayed on your live website
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className={labelCls} htmlFor="biz-name">
                      Business name <span className="text-[#FF3B30]">*</span>
                    </label>
                    <input
                      id="biz-name"
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="e.g. Sharma Electronics"
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls} htmlFor="cat">
                      Business category <span className="text-[#FF3B30]">*</span>
                    </label>
                    <div className="relative">
                      <select
                        id="cat"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className={`${inputCls} appearance-none pr-10`}
                      >
                        {TEMPLATE_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-[#8E8E93] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[13px] font-semibold text-[#1C1C1E]" htmlFor="tagline">
                        Short tagline / about
                      </label>
                      <span className="text-[11px] font-medium text-[#8E8E93] tabular-nums">
                        {description.length}/120
                      </span>
                    </div>
                    <textarea
                      id="tagline"
                      value={description}
                      onChange={(e) => setDescription(e.target.value.slice(0, 120))}
                      placeholder="e.g. Great coffee, delicious food and a cozy ambience."
                      rows={3}
                      className={`${inputCls} min-h-[84px] resize-none`}
                    />
                  </div>
                </div>

                {/* Group 2: Website Address */}
                <div className="p-4 sm:p-5 rounded-2xl bg-[#F8F9FB] border border-[#E5E5EA] space-y-3">
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-[#34C759]/12 text-[#34C759] flex items-center justify-center shrink-0">
                        <Globe className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <label className="block text-[15px] font-bold text-[#1C1C1E] leading-tight" htmlFor="page-addr">
                          Your page address <span className="text-[#FF3B30]">*</span>
                        </label>
                        <p className="text-[12px] text-[#6B7280]">
                          Randomly generated for you — edit anytime to customize
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleRandomizeAddress()}
                      disabled={randomizingSlug}
                      title="Generate a new random address"
                      className="shrink-0 inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] text-[12px] font-semibold text-[#1C1C1E] disabled:opacity-60 transition-colors"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 text-[#007AFF] ${randomizingSlug ? 'animate-spin' : ''}`} />
                      Random
                    </button>
                  </div>

                  <div
                    className={`flex items-center rounded-xl border overflow-hidden bg-white focus-within:ring-2 transition-all ${
                      usernameStatus === 'taken'
                        ? 'border-[#FF3B30] focus-within:ring-[#FF3B30]/20 focus-within:border-[#FF3B30]'
                        : usernameStatus === 'free'
                        ? 'border-[#34C759]/60 focus-within:ring-[#007AFF]/20 focus-within:border-[#007AFF]'
                        : 'border-[#D1D1D6] focus-within:ring-[#007AFF]/20 focus-within:border-[#007AFF]'
                    }`}
                  >
                    <span className="px-3.5 h-11 inline-flex items-center text-[13px] font-mono text-[#6B7280] bg-[#F2F2F7] border-r border-[#E5E5EA] shrink-0">
                      {getAppHost()}/
                    </span>
                    <input
                      id="page-addr"
                      type="text"
                      value={username}
                      onChange={(e) => {
                        setUsernameTouched(true);
                        const cleaned = e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9-]/g, '')
                          .replace(/--+/g, '-')
                          .slice(0, 30);
                        setUsername(cleaned);
                      }}
                      onBlur={() => {
                        if (username.trim()) setUsername(slugify(username));
                      }}
                      placeholder="site-a7k3m9"
                      className="flex-1 min-w-0 px-3 h-11 font-mono text-[15px] sm:text-[14px] text-[#1C1C1E] bg-white focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <div className="min-h-[18px] min-w-0">
                      {usernameStatus === 'free' && (
                        <p className="text-[12px] leading-snug text-[#34C759] font-semibold inline-flex items-center gap-1">
                          <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} /> Available
                        </p>
                      )}
                      {usernameStatus === 'taken' && (
                        <p className="text-[12px] leading-snug text-[#FF3B30] font-semibold inline-flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" /> Already taken — try another address
                        </p>
                      )}
                      {usernameStatus === 'short' && (
                        <p className="text-[12px] leading-snug text-[#FF9500] font-semibold inline-flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" /> Minimum 4 characters required
                        </p>
                      )}
                      {usernameStatus === 'checking' && (
                        <p className="text-[12px] leading-snug text-[#8E8E93] inline-flex items-center gap-1.5">
                          <Loader2 className="w-3 h-3 shrink-0 animate-spin" /> Checking availability...
                        </p>
                      )}
                    </div>
                    <span className="text-[11px] text-[#8E8E93] shrink-0">Letters, numbers &amp; hyphens</span>
                  </div>

                  {usernameStatus === 'taken' && usernameSuggestions.length > 0 && (
                    <div className="pt-1 flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-medium text-[#6B7280]">Available:</span>
                      {usernameSuggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            setUsernameTouched(true);
                            setUsername(s);
                          }}
                          className="px-2.5 py-1 rounded-lg border border-[#E5E5EA] bg-white hover:bg-[#F2F2F7] font-mono text-[12px] font-medium text-[#1C1C1E] transition-colors"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Group 3: Linkos Branding Visibility (Pro Show/Hide Control) */}
                <div className="p-4 sm:p-5 rounded-2xl bg-[#F8F9FB] border border-[#E5E5EA] space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                          entitlements.canRemoveBranding
                            ? 'bg-[#FF9500]/12 text-[#FF9500]'
                            : 'bg-[#E5E5EA] text-[#6B7280]'
                        }`}
                      >
                        {showLinkosBranding || !entitlements.canRemoveBranding ? (
                          <Eye className="w-4 h-4" />
                        ) : (
                          <EyeOff className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-[15px] font-bold text-[#1C1C1E] leading-tight">
                            Show Linkos branding
                          </p>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B45309]">
                            <Crown className="w-3 h-3 text-[#F59E0B]" />
                            {entitlements.canRemoveBranding ? 'Pro control' : 'Pro'}
                          </span>
                        </div>
                        <p className="text-[12px] text-[#6B7280] mt-0.5 leading-snug">
                          {!entitlements.canRemoveBranding
                            ? '“Powered by Linkos” is shown at the bottom. Upgrade to Pro to hide it.'
                            : showLinkosBranding
                            ? '“Powered by Linkos” will be shown at the bottom of your template.'
                            : '“Powered by Linkos” will be hidden from the bottom of your template.'}
                        </p>
                      </div>
                    </div>

                    {entitlements.canRemoveBranding ? (
                      <div
                        role="group"
                        aria-label="Show or hide Linkos branding"
                        className="inline-flex rounded-xl bg-[#E5E5EA]/80 p-0.5 shrink-0"
                      >
                        <button
                          type="button"
                          onClick={() => setShowLinkosBranding(true)}
                          className={`px-3 h-8 rounded-[10px] text-[12px] font-semibold transition-all ${
                            showLinkosBranding
                              ? 'bg-white text-[#1C1C1E] shadow-2xs'
                              : 'text-[#6B7280] hover:text-[#1C1C1E]'
                          }`}
                        >
                          Show
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowLinkosBranding(false)}
                          className={`px-3 h-8 rounded-[10px] text-[12px] font-semibold transition-all ${
                            !showLinkosBranding
                              ? 'bg-white text-[#1C1C1E] shadow-2xs'
                              : 'text-[#6B7280] hover:text-[#1C1C1E]'
                          }`}
                        >
                          Hide
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          planDrawer.openForFeature('remove_branding', {
                            currentPlan: entitlements.planId,
                            source: 'template-wizard-branding',
                          });
                        }}
                        className="shrink-0 inline-flex items-center gap-1 px-3 h-8 rounded-xl bg-white border border-[#E5E5EA] text-[12px] font-semibold text-[#007AFF] hover:bg-[#F2F2F7] transition-colors cursor-pointer"
                      >
                        <Lock className="w-3 h-3" />
                        Upgrade
                      </button>
                    )}
                  </div>

                  {/* Live footer branding preview */}
                  <div className="rounded-xl bg-white border border-[#E5E5EA] px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#8E8E93]">Template footer</span>
                    {!entitlements.canRemoveBranding || showLinkosBranding ? (
                      <span className="inline-flex items-center gap-1.5 text-[12px] text-[#4B5563]">
                        <span>Powered by</span>
                        <LinkosBrand tone="dark" className="h-[1.05em]" />
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#34C759]">
                        <Check className="w-3.5 h-3.5" />
                        Hidden on website
                      </span>
                    )}
                  </div>
                </div>

                <TipBox icon={<Sparkles className="w-4 h-4" />} title="Editable anytime">
                  You can update your business details, products, or Linkos branding setting anytime from your dashboard.
                </TipBox>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-bold text-zinc-900">Photos & Bio</h3>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Upload your logo, cover image and write a short bio. These will appear at the top of your page.</p>
                </div>

                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <p className="text-sm font-bold text-zinc-900">Profile picture (Logo)</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5 mb-2">Shown on your page, menu and search results.</p>
                    <div className="flex items-center gap-3">
                      <div className="w-28 h-28 rounded-xl border-2 border-dashed border-zinc-200 flex flex-col items-center justify-center gap-1.5 shrink-0">
                        <Camera className="w-5 h-5 text-zinc-400" />
                        <p className="text-[11px] font-bold text-zinc-700">Upload Logo</p>
                        <p className="text-[9px] text-zinc-400">Max 2MB</p>
                        <button
                          type="button"
                          onClick={() => logoInputRef.current?.click()}
                          disabled={uploadingImage}
                          className="mt-1 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 text-white text-[11px] font-bold transition-colors"
                        >
                          {uploadingImage ? 'Uploading...' : 'Choose Image'}
                        </button>
                      </div>
                      {avatarUrl?.trim() && (
                        <div className="relative">
                          <img src={avatarUrl.trim()} alt="Logo preview" className="w-24 h-24 rounded-xl object-cover border border-zinc-200" />
                          <button
                            type="button"
                            onClick={() => setAvatarUrl('')}
                            aria-label="Remove logo"
                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-zinc-900 text-white flex items-center justify-center"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                    <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                  </div>

                  <div>
                    <p className="text-sm font-bold text-zinc-900">Cover image</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5 mb-2">Shown at the top of your page.</p>
                    <div className="relative h-28 bg-zinc-100 rounded-xl overflow-hidden border border-zinc-200">
                      {coverUrl?.trim() && <img src={coverUrl.trim()} alt="Cover preview" className="w-full h-full object-cover" />}
                      {coverUrl?.trim() && (
                        <button
                          type="button"
                          onClick={() => setCoverUrl('')}
                          aria-label="Remove cover"
                          className="absolute top-2 right-2 w-6 h-6 rounded-full bg-white/90 text-zinc-700 flex items-center justify-center shadow"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => coverInputRef.current?.click()}
                        disabled={uploadingImage}
                        className="absolute bottom-2 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 px-3 py-2 bg-zinc-900/85 hover:bg-zinc-900 text-white text-[11px] font-bold rounded-lg transition-colors"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        {coverUrl ? 'Change Cover' : 'Upload Cover'}
                      </button>
                    </div>
                    <p className="mt-1.5 text-[10px] text-zinc-400 text-center">Recommended size: 1200 × 630</p>
                    <input ref={coverInputRef} type="file" accept="image/*" className="hidden" onChange={handleCoverUpload} />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="text-sm font-bold text-zinc-900">Gallery photos (Optional)</p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">Upload more photos to showcase your business. You can reorder them later.</p>
                    </div>
                    {entitlements.canUsePhotoGallery && (
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] font-bold text-zinc-500">{gallery.length}/20</span>
                        <button
                          type="button"
                          onClick={() => galleryInputRef.current?.click()}
                          disabled={uploadingImage || gallery.length >= 20}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 disabled:opacity-50 text-[11px] font-bold text-zinc-700 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Photos
                        </button>
                      </div>
                    )}
                  </div>
                  {!entitlements.canUsePhotoGallery ? (
                    <PlanLimitBanner
                      compact
                      title="Photo gallery requires Starter"
                      description="Upgrade to Starter or Pro to showcase up to 20 business photos on your storefront."
                      currentPlan={entitlements.planId}
                      requiredPlan="starter"
                    />
                  ) : (
                    <>
                      {gallery.length > 0 && (
                        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                          {gallery.map((src, i) => (
                            src?.trim() ? (
                              <div key={`${src}-${i}`} className="relative aspect-square rounded-lg overflow-hidden border border-zinc-200">
                                <img src={src.trim()} alt={`Gallery photo ${i + 1}`} className="w-full h-full object-cover" />
                                <button
                                  type="button"
                                  onClick={() => setGallery((g) => g.filter((_, gi) => gi !== i))}
                                  aria-label={`Remove gallery photo ${i + 1}`}
                                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-white/90 text-zinc-700 flex items-center justify-center shadow"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ) : null
                          ))}
                        </div>
                      )}
                      <input ref={galleryInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleGalleryUpload} />
                    </>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-bold text-zinc-900 mb-1" htmlFor="bio-line">Bio / about line</label>
                  <p className="text-[11px] text-zinc-500 mb-2">A short description about your business. Keep it short and catchy.</p>
                  <textarea
                    id="bio-line"
                    value={bio}
                    onChange={(e) => setBio(e.target.value.slice(0, 120))}
                    placeholder="Short bio about your business"
                    rows={3}
                    className={inputCls}
                  />
                  <p className="mt-1 text-right text-[10px] text-zinc-400">{bio.length}/120</p>
                </div>

                <div className="p-3.5 rounded-xl bg-blue-50/80 border border-blue-100">
                  <p className="text-xs font-bold text-blue-900 inline-flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5 text-blue-600" /> Tips for a better page</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                    {['Use a clear logo', 'Add high-quality photos', 'Write a catchy bio'].map((tip) => (
                      <span key={tip} className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-800">
                        <span className="w-4 h-4 rounded-full bg-blue-600 flex items-center justify-center"><Check className="w-2.5 h-2.5 text-white" /></span>
                        {tip}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold text-zinc-900">Contact & Location</h3>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Add your contact details and location so customers can easily reach you.</p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl border border-zinc-200">
                    <div className="flex items-center gap-2.5 mb-2">
                      <span className="w-8 h-8 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0"><Phone className="w-4 h-4 text-zinc-700" /></span>
                      <div>
                        <p className="text-xs font-bold text-zinc-900">Phone number <span className="text-red-500">*</span></p>
                        <p className="text-[10px] text-zinc-400">This will be shown on your page</p>
                      </div>
                    </div>
                    <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" className={inputCls} />
                  </div>

                  <div className={`p-3.5 rounded-xl border border-zinc-200 ${!entitlements.canUseBookingAndWhatsappCta ? 'opacity-65 bg-zinc-50' : ''}`}>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0"><MessageCircle className="w-4 h-4 text-emerald-600" /></span>
                        <div>
                          <p className="text-xs font-bold text-zinc-900">WhatsApp number</p>
                          <p className="text-[10px] text-zinc-400">
                            {entitlements.canUseBookingAndWhatsappCta ? 'Leave empty if same as phone' : 'WhatsApp CTAs require Pro plan'}
                          </p>
                        </div>
                      </div>
                      {!entitlements.canUseBookingAndWhatsappCta && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 shrink-0">
                          <Lock className="w-3 h-3" /> Pro
                        </span>
                      )}
                    </div>
                    <input
                      type="tel"
                      value={entitlements.canUseBookingAndWhatsappCta ? whatsapp : ''}
                      disabled={!entitlements.canUseBookingAndWhatsappCta}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="+91 98765 43210"
                      className={`${inputCls} disabled:cursor-not-allowed disabled:bg-zinc-100`}
                    />
                    {entitlements.canUseBookingAndWhatsappCta && !whatsapp.trim() && phone.trim() && (
                      <p className="mt-2 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-100 text-[11px] font-bold text-emerald-700 inline-flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Same as phone number
                      </p>
                    )}
                  </div>

                  <div className="p-3.5 rounded-xl border border-zinc-200">
                    <div className="flex items-center gap-2.5 mb-2">
                      <span className="w-8 h-8 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0"><Mail className="w-4 h-4 text-zinc-700" /></span>
                      <div>
                        <p className="text-xs font-bold text-zinc-900">Email address</p>
                        <p className="text-[10px] text-zinc-400">Shown for direct inquiries</p>
                      </div>
                    </div>
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="hello@business.in" className={inputCls} />
                  </div>

                  <div className="p-3.5 rounded-xl border border-zinc-200">
                    <div className="flex items-center gap-2.5 mb-2">
                      <span className="w-8 h-8 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0"><Share2 className="w-4 h-4 text-zinc-700" /></span>
                      <div>
                        <p className="text-xs font-bold text-zinc-900">Website <span className="font-normal text-zinc-400">(Optional)</span></p>
                        <p className="text-[10px] text-zinc-400">Link to your existing website</p>
                      </div>
                    </div>
                    <input type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://www.yourbusiness.in" className={inputCls} />
                  </div>
                </div>

                {!entitlements.canUseContactLocation ? (
                  <PlanLimitBanner
                    compact
                    title="Shop address & Google Maps location require Starter"
                    description="Upgrade to Starter or Pro to display your full shop address, map embed, and one-tap directions."
                    currentPlan={entitlements.planId}
                    requiredPlan="starter"
                  />
                ) : (
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0"><MapPin className="w-4 h-4 text-zinc-700" /></span>
                      <div>
                        <p className="text-xs font-bold text-zinc-900">Shop / Office address <span className="text-red-500">*</span></p>
                        <p className="text-[10px] text-zinc-400">Full address helps customers find you easily</p>
                      </div>
                    </div>
                    <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="123, College Road, Kadamtala" className={inputCls} />
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelCls} htmlFor="city-in">City <span className="text-red-500">*</span></label>
                        <input id="city-in" type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Berhampore" className={inputCls} />
                      </div>
                      <div>
                        <label className={labelCls} htmlFor="state-in">State <span className="text-red-500">*</span></label>
                        <input id="state-in" type="text" value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="West Bengal" className={inputCls} />
                      </div>
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="pin-in">PIN code <span className="font-normal text-zinc-400">(Optional)</span></label>
                      <input id="pin-in" type="text" inputMode="numeric" value={pinCode} onChange={(e) => setPinCode(e.target.value.slice(0, 6))} placeholder="742101" className={inputCls} />
                    </div>

                    <div className="flex items-center gap-2.5 pt-1">
                      <span className="w-8 h-8 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0"><Share2 className="w-4 h-4 text-zinc-700" /></span>
                      <div>
                        <p className="text-xs font-bold text-zinc-900">Google Maps location link</p>
                        <p className="text-[10px] text-zinc-400">Copy the link from Google Maps (Share → Copy link)</p>
                      </div>
                    </div>
                    <input
                      type="url"
                      value={mapsUrl}
                      onChange={(e) => setMapsUrl(e.target.value)}
                      placeholder="https://maps.app.goo.gl/abc123xyz"
                      className={inputCls}
                    />
                    {mapsUrl.trim() && (
                      isValidMapsLink(mapsUrl) ? (
                        <p className="text-[11px] text-emerald-600 font-bold inline-flex items-center gap-1"><Check className="w-3.5 h-3.5" /> Valid Google Maps link</p>
                      ) : (
                        <p className="text-[11px] text-amber-600 font-bold">This does not look like a Google Maps link</p>
                      )
                    )}
                  </div>

                  <div className="p-3.5 rounded-xl border border-zinc-200 flex flex-col">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-bold text-zinc-900">Location Preview</p>
                      <button
                        type="button"
                        onClick={openInMaps}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-[10px] font-bold text-zinc-700 transition-colors"
                      >
                        Open in Maps <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="relative flex-1 min-h-44 rounded-lg overflow-hidden border border-zinc-200 bg-zinc-100">
                      <GoogleMapEmbed
                        query={mapQuery}
                        zoom={mapZoom}
                        className="absolute inset-0 w-full h-full border-0"
                        title="Location preview"
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-[10px] text-zinc-400 truncate">{mapQuery}</span>
                      <div className="flex gap-1 shrink-0">
                        <button type="button" aria-label="Zoom in" onClick={() => setMapZoom((z) => Math.min(19, z + 1))} className="w-6 h-6 rounded-md border border-zinc-200 bg-white text-zinc-600 text-xs font-bold hover:bg-zinc-50">+</button>
                        <button type="button" aria-label="Zoom out" onClick={() => setMapZoom((z) => Math.max(3, z - 1))} className="w-6 h-6 rounded-md border border-zinc-200 bg-white text-zinc-600 text-xs font-bold hover:bg-zinc-50">−</button>
                      </div>
                    </div>
                  </div>
                </div>
                )}

                <div>
                  <p className="text-xs font-bold text-zinc-900">Quick action buttons <span className="font-normal text-zinc-400">(Show on your page)</span></p>
                  <p className="text-[11px] text-zinc-500 mt-0.5 mb-2">Choose which buttons to display at the top of your page.</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {QUICK_ACTIONS.map((action) => {
                      const lockedFeatureKey =
                        action === 'WhatsApp' && !entitlements.canUseBookingAndWhatsappCta
                          ? ('booking_whatsapp' as const)
                          : action === 'Directions' && !entitlements.canUseContactLocation
                          ? ('contact_location' as const)
                          : null;
                      const locked = Boolean(lockedFeatureKey);
                      const on = !locked && quickActions.includes(action);
                      return (
                        <button
                          key={action}
                          type="button"
                          role="checkbox"
                          aria-checked={on}
                          onClick={() => {
                            if (lockedFeatureKey) {
                              planDrawer.openForFeature(lockedFeatureKey, {
                                currentPlan: entitlements.planId,
                                source: `template-wizard-action-${action.toLowerCase()}`,
                              });
                              return;
                            }
                            setQuickActions((qa) => (on ? qa.filter((a) => a !== action) : [...qa, action]));
                          }}
                          className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                            locked
                              ? 'border-zinc-200 bg-zinc-50 text-zinc-500 hover:border-[#FF9500]/60'
                              : on
                              ? 'border-zinc-300 bg-white text-zinc-900'
                              : 'border-zinc-200 bg-zinc-50 text-zinc-400'
                          }`}
                        >
                          <span className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${on ? 'bg-blue-600' : 'border border-zinc-300 bg-white'}`}>
                            {locked ? <Lock className="w-2.5 h-2.5 text-[#FF9500]" /> : on && <Check className="w-3 h-3 text-white" />}
                          </span>
                          {action}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <TipBox icon={<Sparkles className="w-4 h-4" />} title="Make it easy for customers to reach you">
                  Accurate contact details can increase your customer inquiries.
                </TipBox>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-zinc-900">Products & Menu</h3>
                    <p className="text-[11px] text-zinc-500 mt-0.5">Add the products or services you want to show on your page. Photos and discounts are optional.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => csvInputRef.current?.click()}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-[11px] font-bold text-zinc-700 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" /> Import from CSV
                  </button>
                  <input ref={csvInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={handleCsvImport} />
                </div>

                {productCategories.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] pb-0.5">
                    {Array.from(new Set(['All', ...productCategories])).map((cat, idx) => {
                      const count = cat === 'All' ? productDrafts.length : productDrafts.filter((p) => p.category === cat).length;
                      const active = productFilter === cat;
                      return (
                        <button
                          key={`${cat}-${idx}`}
                          type="button"
                          onClick={() => setProductFilter(cat)}
                          className={`shrink-0 px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-colors ${active ? 'bg-zinc-900 text-white' : 'bg-white border border-zinc-200 text-zinc-600 hover:border-zinc-300'}`}
                        >
                          {cat} {cat !== 'All' && `(${count})`}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => {
                        const name = window.prompt('New category name');
                        const trimmed = name?.trim();
                        if (trimmed && trimmed.toLowerCase() !== 'all' && !productCategories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
                          setProductCategories((c) => [...c, trimmed]);
                        }
                      }}
                      className="shrink-0 px-3.5 py-1.5 rounded-full text-[11px] font-bold text-zinc-600 bg-white border border-zinc-200 hover:border-zinc-300 transition-colors inline-flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" /> Add Category
                    </button>
                  </div>
                )}

                <div className="space-y-3">
                  {visibleProducts.map((draft) => {
                    const i = productDrafts.indexOf(draft);
                    return (
                      <div key={i} className="p-3 rounded-xl border border-zinc-200 flex gap-3">
                        <GripVertical className="w-4 h-4 text-zinc-300 shrink-0 mt-1" aria-hidden="true" />
                        <label className="relative shrink-0 cursor-pointer group">
                          {draft.image?.trim() ? (
                            <img src={draft.image.trim()} alt="" className="w-16 h-16 rounded-lg object-cover border border-zinc-200" />
                          ) : (
                            <span className="w-16 h-16 rounded-lg border-2 border-dashed border-zinc-200 flex items-center justify-center">
                              <Camera className="w-4 h-4 text-zinc-400" />
                            </span>
                          )}
                          <input type="file" accept="image/*" className="hidden" onChange={(e) => handleProductImageUpload(i, e)} />
                        </label>
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap gap-2">
                            <input
                              type="text"
                              value={draft.name}
                              onChange={(e) => updateDraft(i, { name: e.target.value })}
                              placeholder="Product name"
                              aria-label="Product name"
                              className="flex-1 min-w-32 px-3 py-2 rounded-lg border border-zinc-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                            />
                            <div>
                              <label className="block text-[9px] font-bold text-zinc-400 mb-0.5">Price (₹)</label>
                              <input
                                type="number" min="0" inputMode="numeric"
                                value={draft.price}
                                onChange={(e) => updateDraft(i, { price: e.target.value })}
                                placeholder="120"
                                aria-label="Price"
                                className="w-20 px-2.5 py-2 rounded-lg border border-zinc-200 text-xs focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] font-bold text-zinc-400 mb-0.5">
                                Offer Price (₹) {!entitlements.canUseDiscounts && '· Pro'}
                              </label>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number" min="0" inputMode="numeric"
                                  value={entitlements.canUseDiscounts ? draft.offerPrice : ''}
                                  onChange={(e) => entitlements.canUseDiscounts && updateDraft(i, { offerPrice: e.target.value })}
                                  placeholder={entitlements.canUseDiscounts ? '—' : 'Pro'}
                                  aria-label="Offer price"
                                  disabled={!entitlements.canUseDiscounts || !draft.offerOn}
                                  className="w-20 px-2.5 py-2 rounded-lg border border-zinc-200 text-xs focus:outline-none focus:ring-2 focus:ring-zinc-900/10 disabled:bg-zinc-50 disabled:text-zinc-300"
                                />
                                <Toggle
                                  checked={entitlements.canUseDiscounts && draft.offerOn}
                                  onChange={(v) => entitlements.canUseDiscounts && updateDraft(i, { offerOn: v })}
                                  color="red"
                                  label="Offer price on"
                                />
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setProductDrafts((d) => d.filter((_, di) => di !== i))}
                              aria-label={`Delete ${draft.name || 'product'}`}
                              className="ml-auto p-2 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors self-start"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-2 items-center">
                            <select
                              value={draft.category}
                              onChange={(e) => updateDraft(i, { category: e.target.value })}
                              aria-label="Category"
                              className="px-2.5 py-2 rounded-lg border border-zinc-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                            >
                              <option value="">Category</option>
                              {productCategories.map((c, ci) => <option key={`${c}-${ci}`} value={c}>{c}</option>)}
                            </select>
                            <input
                              type="text"
                              value={draft.description}
                              onChange={(e) => updateDraft(i, { description: e.target.value })}
                              placeholder="Short description"
                              aria-label="Product description"
                              className="flex-1 min-w-40 px-3 py-2 rounded-lg border border-zinc-200 text-xs focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
                            />
                            <label className="flex items-center gap-1.5 shrink-0">
                              <span className="text-[10px] font-bold text-zinc-500">Available</span>
                              <Toggle checked={draft.available} onChange={(v) => updateDraft(i, { available: v })} color="green" label="Available" />
                            </label>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {visibleProducts.length === 0 && (
                    <p className="text-center text-xs text-zinc-400 py-6">No products in this category yet.</p>
                  )}
                </div>

                {atProductLimit ? (
                  <PlanLimitBanner
                    compact
                    title={`Product limit reached (${productDrafts.length}/${productLimit})`}
                    description={`Your ${entitlements.planName} plan includes up to ${productLimit} products/services. Upgrade to Starter or Pro for unlimited items.`}
                    currentPlan={entitlements.planId}
                    requiredPlan="starter"
                    usageText={`${productDrafts.length} / ${productLimit}`}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setProductDrafts((d) => [...d, { name: '', price: '', offerPrice: '', offerOn: false, category: productFilter === 'All' ? productCategories[0] || '' : productFilter, description: '', image: '', available: true }])}
                    className="w-full py-5 rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/40 hover:bg-blue-50 transition-colors flex flex-col items-center gap-0.5"
                  >
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-700">
                      <span className="w-5 h-5 rounded-full border-2 border-blue-500 text-blue-600 flex items-center justify-center"><Plus className="w-3 h-3" /></span>
                      Add New Product {productLimit !== null ? `(${productDrafts.length}/${productLimit})` : ''}
                    </span>
                    <span className="text-[11px] text-blue-500/80">Upload image, add details and make your menu look amazing.</span>
                  </button>
                )}

                <div className="grid sm:grid-cols-3 gap-2.5">
                  {[
                    { icon: <Camera className="w-4 h-4 text-blue-600" />, title: 'High quality photos', sub: 'Use clear, attractive images' },
                    { icon: <Star className="w-4 h-4 text-blue-600" />, title: 'Highlight best items', sub: 'Mark popular items' },
                    { icon: <Package className="w-4 h-4 text-violet-600" />, title: 'Offer discounts', sub: 'Show special prices' },
                  ].map((t) => (
                    <div key={t.title} className="p-3 rounded-xl border border-zinc-200 flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0">{t.icon}</span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-zinc-900 truncate">{t.title}</p>
                        <p className="text-[10px] text-zinc-400 truncate">{t.sub}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold text-zinc-900">Services</h3>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Add the services you offer. These will be shown on your page as a service list or cards.</p>
                </div>

                <TipBox icon={<Star className="w-4 h-4" />} title="Services help customers know what you offer">
                  Add your main services. You can use icons and short descriptions.
                </TipBox>

                <button
                  type="button"
                  onClick={() => setServices((s) => [...s, { name: '', description: '', icon: 'sparkles', enabled: true }])}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold transition-colors"
                >
                  <Plus className="w-4 h-4" /> Add Service
                </button>

                <div className="space-y-2.5">
                  {services.map((service, i) => {
                    const IconComp = SERVICE_ICONS[service.icon] || SERVICE_ICONS.sparkles;
                    return (
                      <div key={i} className="p-3 rounded-xl border border-zinc-200 flex gap-3 items-start">
                        <GripVertical className="w-4 h-4 text-zinc-300 shrink-0 mt-1" aria-hidden="true" />
                        <span className="w-10 h-10 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0">
                          <IconComp className="w-5 h-5 text-zinc-700" />
                        </span>
                        <div className="flex-1 min-w-0">
                          <input
                            type="text"
                            value={service.name}
                            onChange={(e) => updateService(i, { name: e.target.value })}
                            placeholder="Service name"
                            aria-label="Service name"
                            className="w-full px-2 py-1 rounded text-sm font-bold text-zinc-900 hover:bg-zinc-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900/10 border border-transparent focus:border-zinc-200"
                          />
                          <input
                            type="text"
                            value={service.description}
                            onChange={(e) => updateService(i, { description: e.target.value })}
                            placeholder="Short description"
                            aria-label="Service description"
                            className="w-full px-2 py-1 rounded text-xs text-zinc-500 hover:bg-zinc-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900/10 border border-transparent focus:border-zinc-200"
                          />
                          <div className="mt-1.5 flex items-center gap-2">
                            <select
                              value={service.icon}
                              onChange={(e) => updateService(i, { icon: e.target.value })}
                              aria-label="Service icon"
                              className="px-2 py-1 rounded-lg border border-zinc-200 text-[10px] bg-white text-zinc-600 focus:outline-none"
                            >
                              {Object.keys(SERVICE_ICONS).map((k) => <option key={k} value={k}>{k}</option>)}
                            </select>
                            <label className="flex items-center gap-1.5">
                              <Toggle checked={service.enabled} onChange={(v) => updateService(i, { enabled: v })} label="Show on page" />
                              <span className="text-[10px] font-semibold text-zinc-500">Show on page</span>
                            </label>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label={`Delete ${service.name || 'service'}`}
                            onClick={() => setServices((s) => s.filter((_, si) => si !== i))}
                            className="p-2 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setServices((s) => [...s, { name: '', description: '', icon: 'sparkles', enabled: true }])}
                  className="w-full py-3.5 rounded-xl bg-zinc-50 border border-zinc-200 hover:bg-zinc-100 transition-colors flex flex-col items-center"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-800">
                    <span className="w-4 h-4 rounded-full border-2 border-zinc-500 text-zinc-600 flex items-center justify-center"><Plus className="w-2.5 h-2.5" /></span>
                    Add Another Service
                  </span>
                  <span className="text-[10px] text-zinc-400 mt-0.5">You can reorder, edit or remove services anytime.</span>
                </button>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold text-zinc-900">Customer Reviews</h3>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Add some customer reviews or testimonials. These will build trust and show on your page.</p>
                </div>

                {!entitlements.canUseReviews ? (
                  <PlanFeatureLock
                    compact
                    title="Customer Reviews Require Pro"
                    description="Upgrade to the Pro plan to display verified customer reviews and testimonials on your storefront."
                    requiredPlan="pro"
                    currentPlan={entitlements.planId}
                  />
                ) : (
                <>
                <div className="grid grid-cols-2 rounded-xl bg-zinc-100 p-1 gap-1">
                  {(['add', 'import'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setReviewMode(mode)}
                      aria-pressed={reviewMode === mode}
                      className={`py-2 rounded-lg text-xs font-bold transition-colors ${reviewMode === mode ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:text-zinc-900'}`}
                    >
                      {mode === 'add' ? 'Add Reviews' : 'Import from Google'}
                    </button>
                  ))}
                </div>

                {reviewMode === 'import' ? (
                  <TipBox icon={<MessageCircle className="w-4 h-4" />} title="Tip: You can also import reviews from Google Maps">
                    It saves time and helps you get real customer feedback. Paste your Google Maps link in the Contact &amp; Location step and we will fetch reviews when available.
                  </TipBox>
                ) : (
                  <>
                    <TipBox icon={<Star className="w-4 h-4" />} title="Real reviews make a big difference">
                      You can add your own reviews or import them from Google.
                    </TipBox>

                    <button
                      type="button"
                      onClick={() => setReviews((r) => [...r, { author_name: '', rating: 5, text: '', date: todayLabel() }])}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold transition-colors"
                    >
                      <Plus className="w-4 h-4" /> Add Review
                    </button>

                    <div className="space-y-2.5">
                      {reviews.map((review, i) => (
                        <div key={i} className="p-3.5 rounded-xl border border-zinc-200 relative">
                          <button
                            type="button"
                            onClick={() => setReviews((r) => r.filter((_, ri) => ri !== i))}
                            aria-label={`Delete review by ${review.author_name || 'unknown'}`}
                            className="absolute top-3 right-3 p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <div className="flex items-center gap-2.5 pr-8">
                            <span className="w-9 h-9 rounded-full bg-zinc-200 text-zinc-600 flex items-center justify-center text-xs font-bold shrink-0" aria-hidden="true">
                              {(review.author_name.trim()[0] || '?').toUpperCase()}
                            </span>
                            <div className="min-w-0 flex-1">
                              <input
                                type="text"
                                value={review.author_name}
                                onChange={(e) => updateReview(i, { author_name: e.target.value })}
                                placeholder="Reviewer name"
                                aria-label="Reviewer name"
                                className="w-full px-2 py-1 rounded text-sm font-bold text-zinc-900 hover:bg-zinc-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900/10 border border-transparent focus:border-zinc-200"
                              />
                              <div className="flex items-center gap-2 mt-0.5">
                                <StarInput value={review.rating} onChange={(v) => updateReview(i, { rating: v })} />
                                <input
                                  type="text"
                                  value={review.date}
                                  onChange={(e) => updateReview(i, { date: e.target.value })}
                                  placeholder="Date"
                                  aria-label="Review date"
                                  className="w-24 px-1.5 py-0.5 rounded text-[10px] text-zinc-400 hover:bg-zinc-50 focus:bg-white focus:outline-none border border-transparent focus:border-zinc-200"
                                />
                              </div>
                            </div>
                          </div>
                          <textarea
                            value={review.text}
                            onChange={(e) => updateReview(i, { text: e.target.value.slice(0, 300) })}
                            placeholder="Review text"
                            aria-label="Review text"
                            rows={2}
                            className="mt-2 w-full px-2 py-1.5 rounded text-xs text-zinc-700 hover:bg-zinc-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900/10 border border-transparent focus:border-zinc-200 resize-none"
                          />
                        </div>
                      ))}
                    </div>
                  </>
                )}
                </>
                )}
              </div>
            )}

            {step === 6 && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold text-zinc-900">Social Media Links</h3>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Add your social media profiles so customers can connect with you.</p>
                </div>

                {!entitlements.canUseSocialLinks ? (
                  <PlanFeatureLock
                    compact
                    title="Social Media Links Require Pro"
                    description="Upgrade to the Pro plan to connect Instagram, Facebook, YouTube, and other social channels."
                    requiredPlan="pro"
                    currentPlan={entitlements.planId}
                  />
                ) : (
                <>
                <TipBox icon={<Share2 className="w-4 h-4" />} title="More ways to connect">
                  Show your social media links on your page with attractive icons.
                </TipBox>

                <div className="space-y-2">
                  {socials.map((social) => {
                    const meta = SOCIAL_PLATFORMS.find((p) => p.key === social.platform);
                    return (
                      <div key={social.platform} className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-zinc-200">
                        <BrandIcon platform={social.platform} />
                        <span className="w-24 shrink-0 text-xs font-bold text-zinc-900">{meta?.label || social.platform}</span>
                        <input
                          type="url"
                          value={social.url}
                          onChange={(e) => updateSocial(social.platform, { url: e.target.value })}
                          placeholder={meta?.placeholder || `${social.platform} URL`}
                          aria-label={`${meta?.label || social.platform} URL`}
                          className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-zinc-200 text-xs focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400"
                        />
                        <Toggle
                          checked={social.enabled}
                          onChange={(v) => updateSocial(social.platform, { enabled: v })}
                          label={`Show ${meta?.label || social.platform} on page`}
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="p-3.5 rounded-xl border border-zinc-200">
                  <p className="text-xs font-bold text-zinc-900 mb-2.5">Preview (shown on your page)</p>
                  {enabledSocials.length > 0 ? (
                    <div className="py-3 rounded-lg bg-zinc-50 flex items-center justify-center gap-3 flex-wrap">
                      {enabledSocials.map((s) => (
                        <BrandIcon key={s.platform} platform={s.platform} className="w-9 h-9 rounded-full" iconClassName="w-5 h-5 text-white" />
                      ))}
                    </div>
                  ) : (
                    <p className="py-3 text-center text-[11px] text-zinc-400">Enable a platform above to see it here.</p>
                  )}
                </div>
                </>
                )}
              </div>
            )}
          </div>
        </div>

        {publishError && (
          <div role="alert" className="mx-5 sm:mx-7 mb-3 rounded-2xl border border-[#FF3B30]/25 bg-[#FF3B30]/[0.08] px-3.5 py-2.5 text-[13px] font-medium text-[#D70015]">
            {publishError}
          </div>
        )}

        {/* Footer */}
        <div className="px-5 sm:px-7 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] bg-white border-t border-[#E5E5EA] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => (step === 0 ? onClose() : setStep(step - 1))}
            className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 h-11 rounded-xl border border-[#D1D1D6] bg-white hover:bg-[#F2F2F7] text-[14px] font-semibold text-[#1C1C1E] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            {step === 0 ? 'Cancel' : 'Back'}
          </button>
          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              disabled={!canProceed()}
              className="inline-flex items-center justify-center gap-1.5 px-6 h-11 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] active:scale-[0.99] text-white text-[14px] font-semibold shadow-sm disabled:opacity-45 disabled:cursor-not-allowed transition-all"
            >
              Continue
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePublish}
              disabled={publishing}
              className="inline-flex items-center justify-center gap-1.5 px-6 h-11 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] active:scale-[0.99] text-white text-[14px] font-semibold shadow-sm disabled:opacity-45 disabled:cursor-not-allowed transition-all"
            >
              {publishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Rocket className="w-4 h-4" />}
              {publishing ? 'Publishing...' : 'Publish Website'}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
