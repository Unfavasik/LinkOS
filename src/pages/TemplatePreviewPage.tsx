import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Lock, Rocket } from 'lucide-react';
import { getTemplateById } from '../data/templates';
import { useTemplateOverrides, mergeTemplate, isProTemplate, templatePromoBadge } from '../lib/templateService';
import { ProPaywallModal } from '../components/templates/ProPaywallModal';
import { StorageService } from '../lib/storage';
import { TemplateSite } from '../components/profile/TemplateSite';
import { TemplateApplyWizard } from '../components/templates/TemplateApplyWizard';
import { DEMO_PROFILE, DEMO_PRODUCTS, DEMO_LINKS, DEMO_REVIEWS } from '../data/demoData';
import { Profile, Product } from '../types';
import { hasAuthenticatedTemplateUser, templateLoginPath, templateSetupPath } from '../lib/templateAuth';
import { usePlanEntitlements } from '../lib/planLimits';
import { THEME_PALETTES, FONT_STACKS, getContrastText } from '../lib/theme';

const CAFE_PRODUCTS: Product[] = [
  {
    id: 'cafe_prod_1', profile_id: 'preview', name: 'Cappuccino',
    description: 'Rich & Smooth', price: 120, currency: '₹',
    image_url: '/images/cafe/cappuccino.webp', category: 'Coffee',
    available: true, featured: true, sort_order: 1,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  },
  {
    id: 'cafe_prod_2', profile_id: 'preview', name: 'Classic Burger',
    description: 'Juicy & Delicious', price: 180, currency: '₹',
    image_url: '/images/cafe/burger.webp', category: 'Food',
    available: true, featured: false, sort_order: 2,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  },
  {
    id: 'cafe_prod_3', profile_id: 'preview', name: 'French Fries',
    description: 'Crispy & Tasty', price: 99, currency: '₹', discount_pct: 20,
    image_url: '/images/cafe/fries.webp', category: 'Sides',
    available: true, featured: false, sort_order: 3,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  },
  {
    id: 'cafe_prod_4', profile_id: 'preview', name: 'Iced Latte',
    description: 'Chilled Perfection', price: 140, currency: '₹',
    image_url: '/images/cafe/latte.webp', category: 'Coffee',
    available: true, featured: false, sort_order: 4,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  },
];

const GARAGE_PRODUCTS: Product[] = [
  {
    id: 'garage_prod_1', profile_id: 'preview', name: 'Engine Oil Change',
    description: 'Keep your engine healthy', price: 1199, currency: '₹',
    image_url: '/images/garage/svc-oil.webp', category: 'Service',
    available: true, featured: true, sort_order: 1,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  },
  {
    id: 'garage_prod_2', profile_id: 'preview', name: 'Brake Service',
    description: 'Safe & smooth drive', price: 999, currency: '₹',
    image_url: '/images/garage/svc-brake.webp', category: 'Service',
    available: true, featured: false, sort_order: 2,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  },
  {
    id: 'garage_prod_3', profile_id: 'preview', name: 'Wheel Alignment',
    description: 'Better control', price: 799, currency: '₹',
    image_url: '/images/garage/svc-wheel.webp', category: 'Service',
    available: true, featured: false, sort_order: 3,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  },
  {
    id: 'garage_prod_4', profile_id: 'preview', name: 'AC Service',
    description: 'Cooler & fresher rides', price: 1299, currency: '₹',
    image_url: '/images/garage/svc-ac.webp', category: 'Service',
    available: true, featured: false, sort_order: 4,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  },
];

const GARAGE_REVIEWS = [
  { id: 'garage_rev_1', author_name: 'Rohit Das', rating: 5, date: '2 weeks ago', text: 'Excellent service! Staff are professional and friendly. Highly recommended!' },
  { id: 'garage_rev_2', author_name: 'Suhana Khatun', rating: 5, date: '1 month ago', text: 'Very good experience. Quick service and genuine parts. Best in Berhampore!' },
];

const GODI_PRODUCTS: Product[] = [
  {
    id: 'godi_prod_1', profile_id: 'preview', name: 'Car Seat Covers',
    description: 'Premium & Custom Fit', price: 2499, currency: '₹',
    image_url: '/images/godi/prod-car.webp', category: 'Seat Covers',
    available: true, featured: true, sort_order: 1,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  },
  {
    id: 'godi_prod_2', profile_id: 'preview', name: 'Bike Seat Covers',
    description: 'Stylish & Durable', price: 799, currency: '₹',
    image_url: '/images/godi/prod-bike.webp', category: 'Seat Covers',
    available: true, featured: false, sort_order: 2,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  },
  {
    id: 'godi_prod_3', profile_id: 'preview', name: 'Steering Covers',
    description: 'Comfort & Grip', price: 499, currency: '₹',
    image_url: '/images/godi/prod-steering.webp', category: 'Accessories',
    available: true, featured: false, sort_order: 3,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  },
  {
    id: 'godi_prod_4', profile_id: 'preview', name: 'Car Accessories',
    description: 'Pillows, Mats & More', price: 999, currency: '₹',
    image_url: '/images/godi/prod-accessories.webp', category: 'Accessories',
    available: true, featured: false, sort_order: 4,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  },
];

const GODI_REVIEWS = [
  { id: 'godi_rev_1', author_name: 'Sk Imran', rating: 5, date: '1 week ago', text: 'Best seat cover shop in Berhampore! Premium quality material and perfect fitting. Highly recommended!' },
  { id: 'godi_rev_2', author_name: 'Sabbir Hossain', rating: 5, date: '3 weeks ago', text: 'Got my car interior done from here. Excellent finishing and very reasonable price.' },
];

const SALON_PRODUCTS: Product[] = [
  {
    id: 'salon_prod_1', profile_id: 'preview_salon', name: 'Signature Haircut & Styling',
    description: 'Precision scissor & fade cut with blow-dry finish', price: 399, offer_price: 299, currency: '₹',
    image_url: '/images/salon/haircut.jpg', category: 'Haircut',
    available: true, featured: true, sort_order: 1,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  },
  {
    id: 'salon_prod_2', profile_id: 'preview_salon', name: 'Luxury Beard Sculpt & Towel',
    description: 'Hot towel prep, razor lining, and nourishing beard oil', price: 199, currency: '₹',
    image_url: '/images/salon/beard.jpg', category: 'Beard & Grooming',
    available: true, featured: false, sort_order: 2,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  },
  {
    id: 'salon_prod_3', profile_id: 'preview_salon', name: 'Haircut + Beard Royal Combo',
    description: 'Complete haircut, beard trim, and scalp wash', price: 549, offer_price: 449, currency: '₹',
    image_url: '/images/salon/haircut.jpg', category: 'Haircut',
    available: true, featured: false, sort_order: 3,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  },
  {
    id: 'salon_prod_4', profile_id: 'preview_salon', name: 'Relaxing Hair Wash & Head Spa',
    description: 'Deep scalp massage with botanical serum & steam', price: 399, currency: '₹',
    image_url: '/images/salon/spa.jpg', category: 'Spa & Facial',
    available: true, featured: false, sort_order: 4,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  },
];

const SALON_REVIEWS = [
  { id: 'salon_rev_1', author_name: 'Aarav Sen', rating: 5, date: '4 days ago', text: 'Booked my haircut online, saw 2 people ahead of me, and walked in right on my turn! Zero waiting.' },
  { id: 'salon_rev_2', author_name: 'Riya Chatterjee', rating: 5, date: '2 weeks ago', text: 'Super clean studio, skilled stylists, and love the live token tracker. Best salon in town!' },
];

export const TemplatePreviewPage: React.FC = () => {
  const { templateId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isEmbedded = searchParams.get('embed') === '1';
  const { data: overrides } = useTemplateOverrides();
  const baseTemplate = getTemplateById(templateId || '');
  // Admin edits from the panel land in Supabase; merge them over the local
  // base so the preview always shows the latest admin-configured version.
  const template = useMemo(
    () => (baseTemplate ? mergeTemplate(baseTemplate, overrides?.[baseTemplate.id]) : undefined),
    [baseTemplate, overrides]
  );
  const override = baseTemplate ? overrides?.[baseTemplate.id] : undefined;
  const [wizardOpen, setWizardOpen] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [existingProfile, setExistingProfile] = useState<Profile | null>(null);
  const { entitlements } = usePlanEntitlements(
    existingProfile?.plan || StorageService.getActiveUser()?.plan
  );

  const handleUseTemplate = async () => {
    const targetId = template?.id || templateId || '';
    // Never navigate Linkos inside an embedded device preview iframe — hand off to parent window.
    if (isEmbedded && typeof window !== 'undefined' && window.parent && window.parent !== window) {
      window.parent.postMessage(
        { type: 'linkos:use-template', templateId: targetId },
        window.location.origin,
      );
      return;
    }
    if (!(await hasAuthenticatedTemplateUser())) {
      navigate(templateLoginPath(targetId));
      return;
    }
    if (template && isProTemplate(template) && !entitlements.canUsePremiumTemplates) {
      setPaywallOpen(true);
      return;
    }
    navigate(templateSetupPath(targetId));
  };

  // If the visitor already owns a page, the wizard pre-fills and re-themes it
  useEffect(() => {
    StorageService.getCurrentUserProfile()
      .then((p) => setExistingProfile(p))
      .catch(() => setExistingProfile(null));
  }, []);

  const profile = useMemo<Profile>(() => {
    if (!template) return DEMO_PROFILE;
    const build = (): Profile => {
    const base: Profile = {
      ...DEMO_PROFILE,
      business_name: 'Urban Brew Café',
      category: template.category,
      template_id: template.id,
      theme: template.theme,
      accent_color: template.accent_color,
      button_style: template.button_style,
      font_family: template.font_family,
    };
    if (template.layout === 'cafe') {
      return {
        ...base,
        avatar_url: '/images/cafe/logo.webp',
        cover_url: '/images/cafe/cover.webp',
        bio: 'Great coffee, delicious food and a cozy ambience. Your everyday escape.',
        stats: { rating: 4.8, customers: '1K+', years: '3+' },
        business_hours: [
          { days: 'Mon - Sat', hours: '8:00 AM – 10:00 PM' },
          { days: 'Sunday', hours: '9:00 AM – 9:00 PM' },
        ],
        gallery: ['/images/cafe/interior.webp', '/images/cafe/cappuccino.webp', '/images/cafe/neon.webp', '/images/cafe/latte.webp'],
        service_tags: ['Dine-in', 'Takeaway', 'Home Delivery', 'Birthday & Event Bookings', 'Custom Orders', 'Free WiFi'],
        instagram: '@urbanbrewcafe',
      };
    }
    if (template.layout === 'garage') {
      return {
        ...base,
        business_name: 'AutoCare Service Centre',
        category: 'Car & Bike Service',
        avatar_url: '/images/garage/logo.webp',
        cover_url: '/images/garage/cover.webp',
        bio: 'AutoCare Service Centre is your trusted partner for car and bike servicing, repairs and genuine spare parts. Our skilled technicians ensure high-quality service, so you can drive with confidence.',
        description: 'Reliable Service. Smoother Journeys.',
        stats: { rating: 4.8, customers: '3K+', years: '8+' },
        city: 'Berhampore',
        state: 'West Bengal',
        phone: '+91 98765 43210',
        whatsapp: '+919876543210',
        email: 'autocare.bhp@gmail.com',
        instagram: '@autocare.bhp',
        business_hours: [
          { days: 'Mon - Sat', hours: '9:00 AM – 8:00 PM' },
          { days: 'Sunday', hours: '10:00 AM – 5:00 PM' },
        ],
        gallery: ['/images/garage/gal-1.webp', '/images/garage/gal-2.webp', '/images/garage/gal-3.webp', '/images/garage/gal-4.webp', '/images/garage/svc-oil.webp', '/images/garage/svc-brake.webp', '/images/garage/svc-wheel.webp', '/images/garage/svc-ac.webp', '/images/garage/cover.webp', '/images/garage/logo.webp'],
        service_tags: ['Experienced Technicians', 'Genuine Spare Parts', 'Affordable Pricing', 'Multi-Brand Service', 'Quick Turnaround', 'Customer Support'],
      };
    }
    if (template.layout === 'godi') {
      return {
        ...base,
        business_name: 'Rofik Godi Centre',
        category: 'Car Seat Covers & Interior Accessories',
        avatar_url: '/images/godi/avatar.webp',
        cover_url: '/images/godi/cover.webp',
        bio: 'We provide premium quality seat covers and interior accessories for cars, bikes and commercial vehicles. Our goal is to give you comfort, durability and style — all at the best price.',
        description: 'Car Seat Covers & Interior Accessories',
        stats: { rating: 4.8, customers: '2K+', years: '8+' },
        address: 'Kadbeltala',
        city: 'Berhampore',
        state: 'Murshidabad',
        phone: '+91 98765 43210',
        whatsapp: '+919876543210',
        email: 'rofikgodicentre@gmail.com',
        instagram: '@rofikgodicentre',
        gallery: ['/images/godi/prod-car.webp', '/images/godi/prod-bike.webp', '/images/godi/prod-steering.webp', '/images/godi/prod-accessories.webp', '/images/godi/hero-seat.webp', '/images/godi/shop.webp'],
        service_tags: ['Custom Fit Seat Covers', 'Premium Material', 'Cars, Bikes & Commercial Vehicles', 'Affordable Pricing', 'Expert Fitting', 'Long Lasting Quality'],
      };
    }
    if (template.layout === 'salon') {
      return {
        ...base,
        id: 'preview_salon',
        business_name: 'Royal Cuts Salon & Studio',
        category: 'Hair Salon & Grooming Studio',
        logo_url: '/images/salon/logo.jpg',
        avatar_url: '/images/salon/logo.jpg',
        cover_url: '/images/salon/cover.jpg',
        bio: 'Luxury haircuts, beard sculpting, and hair spa with live queue tracking. Book your chair online and skip the wait.',
        description: 'Luxury haircuts, beard sculpting, and hair spa with live queue tracking.',
        stats: { rating: 4.9, customers: '4K+', years: '6+' },
        address: 'Park Street Main Road',
        city: 'Kolkata',
        state: 'West Bengal',
        phone: '+91 98765 43210',
        whatsapp: '+919876543210',
        email: 'hello@royalcutssalon.in',
        instagram: '@royalcutssalon',
        theme_mode: 'dark',
        queue_enabled: true,
        services: template.services,
        business_hours: [
          { days: 'Mon – Fri', hours: '10:00 AM – 9:00 PM' },
          { days: 'Saturday', hours: '9:30 AM – 10:00 PM' },
          { days: 'Sunday', hours: '9:30 AM – 9:30 PM' },
        ],
        gallery: ['/images/salon/haircut.jpg', '/images/salon/beard.jpg', '/images/salon/spa.jpg'],
        service_tags: ['Precision Haircuts', 'Beard Styling', 'Keratin & Hair Spa', 'Bridal & Groom Prep', 'Hot Towel Shave', 'Sanitized Tools'],
      };
    }
    return base;
    };
    const built = build();
    const svc = override?.services;
    // Admin-configured images, services, text colors, labels, and copy from the panel win over demo content
    return {
      ...built,
      business_name: override?.name || built.business_name,
      category: override?.category || built.category,
      bio: svc?.bio || override?.description || built.bio,
      description: override?.description || built.description,
      logo_url: override?.preview_url || built.logo_url,
      avatar_url: override?.preview_url || built.avatar_url,
      cover_url: override?.cover_url || built.cover_url,
      accent_color: override?.accent_color || built.accent_color,
      theme: (override?.theme as Profile['theme']) || built.theme,
      font_family: (override?.font_family as Profile['font_family']) || built.font_family,
      button_style: (override?.button_style as Profile['button_style']) || built.button_style,
      gallery: svc?.gallery?.length ? svc.gallery : built.gallery,
      business_hours: svc?.business_hours?.length ? svc.business_hours : built.business_hours,
      service_tags: svc?.tags?.length ? svc.tags : built.service_tags,
      services: svc?.queue_services?.length ? svc.queue_services : built.services,
      theme_mode: svc?.theme_mode || built.theme_mode,
      text_colors: svc?.text_colors || built.text_colors,
      custom_texts: svc?.custom_texts || built.custom_texts,
      phone: svc?.phone || built.phone,
      whatsapp: svc?.whatsapp || built.whatsapp,
      email: svc?.email || built.email,
      website: svc?.website || built.website,
      address: svc?.address || built.address,
      city: svc?.city || built.city,
      state: svc?.state || built.state,
      instagram: svc?.instagram || built.instagram,
    };
  }, [template, override]);

  if (!template) {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-sm text-zinc-400">Template not found.</p>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-zinc-900 text-xs font-bold"
        >
          <ArrowLeft className="w-4 h-4" /> Go back
        </button>
      </div>
    );
  }

  const baseProducts =
    template.layout === 'cafe'
      ? CAFE_PRODUCTS
      : template.layout === 'garage'
        ? GARAGE_PRODUCTS
        : template.layout === 'godi'
          ? GODI_PRODUCTS
          : template.layout === 'salon'
            ? SALON_PRODUCTS
            : DEMO_PRODUCTS;
  const products = override?.services?.items?.length ? override.services.items : baseProducts;
  const palette = THEME_PALETTES[profile.theme] || THEME_PALETTES.neutral;
  const siteVars = {
    '--lk-bg': profile.text_colors?.bg || palette.bg,
    '--lk-surface': profile.text_colors?.surface || palette.surface,
    '--lk-text': profile.text_colors?.body || palette.text,
    '--lk-heading': profile.text_colors?.heading || profile.text_colors?.body || palette.text,
    '--lk-sub': profile.text_colors?.muted || palette.sub,
    '--lk-border': palette.border,
    '--lk-accent': profile.text_colors?.button_bg || profile.accent_color,
    '--lk-accent-text': profile.text_colors?.button_text || getContrastText(profile.text_colors?.button_bg || profile.accent_color),
    fontFamily: FONT_STACKS[profile.font_family] || FONT_STACKS.inter,
  } as React.CSSProperties;
  const promoBadge = templatePromoBadge(template);
  const isPro = isProTemplate(template);

  return (
    <div className={isEmbedded ? 'min-h-screen' : 'min-h-screen bg-zinc-950'}>
      {/* Read-only preview bar — only shown on full standalone preview, never inside device mockups */}
      {!isEmbedded && (
        <div className="sticky top-0 z-50 bg-zinc-950/95 backdrop-blur border-b border-white/10">
          <div className="max-w-2xl mx-auto px-3 py-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[12px] font-semibold transition-colors shrink-0 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="hidden xs:inline-flex sm:inline-flex items-center gap-1.5 min-w-0 text-[11px] font-semibold text-amber-300 bg-amber-500/10 border border-amber-500/25 px-2.5 py-1 rounded-full">
                <Lock className="w-3 h-3 shrink-0" />
                <span className="truncate">Preview only</span>
              </span>
              {isPro && (
                <span className="hidden sm:inline-flex text-[11px] font-semibold text-white bg-[#FF9500] px-2.5 py-0.5 rounded-full shrink-0">
                  Premium
                </span>
              )}
              {promoBadge && (
                <span className="hidden sm:inline-flex text-[11px] font-semibold text-white bg-[#007AFF] px-2.5 py-0.5 rounded-full shrink-0">
                  {promoBadge}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleUseTemplate}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#34C759] hover:bg-[#2DB24D] text-white text-[12px] font-semibold transition-colors shrink-0 whitespace-nowrap"
            >
              <Rocket className="w-3.5 h-3.5 shrink-0" /> Use Template
            </button>
          </div>
        </div>
      )}

      {/* The actual template page, rendered with demo data — fills device viewport cleanly when embedded */}
      <div
        className={isEmbedded ? 'w-full min-h-screen' : 'max-w-lg mx-auto sm:border-x sm:border-white/10 sm:shadow-2xl sm:shadow-black/50'}
        style={{ ...siteVars, background: 'var(--lk-bg)', color: 'var(--lk-text)' }}
      >
        <TemplateSite
          profile={profile}
          products={products}
          links={DEMO_LINKS}
          reviews={
            template.layout === 'garage'
              ? GARAGE_REVIEWS
              : template.layout === 'godi'
                ? GODI_REVIEWS
                : template.layout === 'salon'
                  ? SALON_REVIEWS
                  : DEMO_REVIEWS
          }
          onSelectProduct={() => {}}
          onShare={() => {}}
        />
      </div>

      {/* Apply wizard — collects the user's own details and publishes their own URL */}
      {wizardOpen && (
        <TemplateApplyWizard
          template={template}
          existingProfile={existingProfile}
          onClose={() => setWizardOpen(false)}
          onPublished={() => navigate('/dashboard')}
        />
      )}
      {paywallOpen && template && (
        <ProPaywallModal
          templateName={template.name}
          templateId={template.id}
          onClose={() => setPaywallOpen(false)}
        />
      )}
    </div>
  );
};
