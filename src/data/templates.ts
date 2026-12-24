import { Profile } from '../types';
import { QueueType } from './industries';
import { ServiceItem } from '../types';

export type TemplateCategory =
  | 'Business'
  | 'Food & Cafe'
  | 'Retail'
  | 'Services'
  | 'Beauty & Spa'
  | 'Fitness'
  | 'Creative'
  | 'Real Estate'
  | 'Education'
  | 'Events'
  | 'Health'
  | 'Tech';

export type TemplateLayout =
  | 'classic' | 'banner' | 'split' | 'minimal' | 'bold'
  /* Refero-inspired design languages — each a genuinely distinct page structure */
  | 'terminal' | 'editorial' | 'storybook' | 'aurora' | 'swiss'
  | 'velvet' | 'bonfire' | 'darkroom' | 'graphite' | 'bento'
  | 'blueprint' | 'brutal' | 'notebook' | 'sticker' | 'linen'
  | 'candy' | 'mono' | 'dusk' | 'forest' | 'market'
  | 'cafe' | 'garage' | 'godi' | 'salon'
  | 'clothing-rail'
  | 'photo-studio'
  | 'table-cafe'
  | 'ios-clinic' | 'ios-boutique' | 'ios-estate' | 'ios-studio' | 'ios-fitness';

export interface PageTemplate {
  id: string;
  name: string;
  category: TemplateCategory;
  description: string;
  tags: string[];
  theme: Profile['theme'];
  accent_color: string;
  button_style: Profile['button_style'];
  font_family: Profile['font_family'];
  layout: TemplateLayout;
  popularity: number;
  is_pro: boolean;
  /* Admin-configured overrides (from the Supabase templates table) */
  cover_url?: string;
  preview_url?: string;
  industry_id?: string;
  queue_type?: QueueType;
  queue_label?: string;
  services?: ServiceItem[];
}

export const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  'Food & Cafe',
  'Services',
  'Retail',
  'Beauty & Spa',
  'Creative',
  'Health',
  'Real Estate',
  'Tech',
  'Fitness',
];

const BASE_TEMPLATES: PageTemplate[] = [
  {
    id: 'cafe-pro',
    name: 'Urban Brew Café',
    category: 'Food & Cafe',
    description: 'Full-featured café & restaurant page — cover photo, menu with discounts, services, business hours, photo gallery and socials.',
    tags: ['cafe', 'restaurant', 'menu', 'gallery', 'bestseller'],
    theme: 'dark',
    accent_color: '#22C55E',
    button_style: 'rounded',
    font_family: 'inter',
    layout: 'cafe',
    popularity: 100,
    is_pro: true,
  },
  {
    id: 'autocare-pro',
    name: 'AutoCare Service Centre',
    category: 'Services',
    description: 'Full-featured car & bike service page — dark garage cover, priced service cards, why-choose-us checklist, business hours, photo gallery and reviews.',
    tags: ['auto', 'car service', 'bike service', 'garage', 'workshop'],
    theme: 'neutral',
    accent_color: '#2563EB',
    button_style: 'rounded',
    font_family: 'inter',
    layout: 'garage',
    popularity: 100,
    is_pro: true,
  },
  {
    id: 'godi-royal',
    name: 'Rofik Godi Centre',
    category: 'Retail',
    description: 'Premium dark-and-gold page for car seat covers & interior accessories — hero banner, product grid, trust stats, about section and sticky WhatsApp CTA.',
    tags: ['car seat covers', 'car accessories', 'auto', 'premium', 'dark'],
    theme: 'charcoal',
    accent_color: '#E8C87A',
    button_style: 'rounded',
    font_family: 'inter',
    layout: 'godi',
    popularity: 100,
    is_pro: true,
  },
  {
    id: 'salon-pro',
    name: 'Royal Cuts Salon & Studio',
    category: 'Beauty & Spa',
    description: 'Full-featured hair salon & barber studio website — interactive service booking with name, phone & photo, live queue token tracker, stylist gallery, hours, reviews and Linkos branding.',
    tags: ['salon', 'haircut', 'barber', 'booking', 'live queue', 'New'],
    theme: 'charcoal',
    accent_color: '#C8A165',
    button_style: 'rounded',
    font_family: 'playfair',
    layout: 'salon',
    popularity: 100,
    is_pro: true,
    cover_url: '/images/salon/cover.jpg',
    preview_url: '/images/salon/logo.jpg',
    queue_type: 'token',
    queue_label: 'Book your chair & track your live turn',
    services: [
      { name: 'Classic Haircut & Styling', price: 199, minutes: 25 },
      { name: 'Beard Trim & Shape', price: 120, minutes: 15 },
      { name: 'Haircut + Beard Combo', price: 299, minutes: 35 },
      { name: 'Hair Wash & Blowdry', price: 150, minutes: 20 },
      { name: 'Deep Nourishing Hair Spa', price: 499, minutes: 40 },
      { name: 'De-Tan Facial & Grooming', price: 599, minutes: 45 },
    ],
  },
  {
    id: 'ios-clinic-glass',
    name: 'CarePlus Glass Clinic',
    category: 'Health',
    description: 'Apple iOS Classic Glass medical & dental clinic website — translucent care portal, segmented department filters, grouped treatment pricing, instant appointment slot booking, and patient reviews.',
    tags: ['clinic', 'medical', 'dental', 'ios glass', 'appointment', 'New'],
    theme: 'neutral',
    accent_color: '#007AFF',
    button_style: 'rounded',
    font_family: 'inter',
    layout: 'ios-clinic',
    popularity: 99,
    is_pro: false,
    cover_url: '/images/cards/clinic.webp',
    preview_url: '/images/cards/clinic.webp',
  },
  {
    id: 'ios-boutique-glass',
    name: 'Lumière Glass Boutique',
    category: 'Retail',
    description: 'Apple iOS Classic Glass luxury boutique & retail storefront — dark translucent lookbook hero, segmented category browser, 2-column frosted product grid, live shopping bag, and 1-tap WhatsApp checkout.',
    tags: ['boutique', 'fashion', 'store', 'ios glass', 'shopping bag', 'Bestseller'],
    theme: 'neutral',
    accent_color: '#007AFF',
    button_style: 'rounded',
    font_family: 'inter',
    layout: 'ios-boutique',
    popularity: 98,
    is_pro: true,
    cover_url: '/images/cards/retail.webp',
    preview_url: '/images/cards/jewel.webp',
  },
  {
    id: 'ios-estate-glass',
    name: 'Horizon Glass Residences',
    category: 'Real Estate',
    description: 'Apple iOS Classic Glass luxury real estate & residences showcase — architectural cover with floating glass agency card, property type filters, live EMI mortgage calculator, and private site visit booking.',
    tags: ['real estate', 'property', 'villas', 'ios glass', 'emi calculator', 'Hot'],
    theme: 'neutral',
    accent_color: '#007AFF',
    button_style: 'rounded',
    font_family: 'inter',
    layout: 'ios-estate',
    popularity: 97,
    is_pro: true,
    cover_url: '/images/cards/estate.webp',
    preview_url: '/images/cards/estate.webp',
  },
  {
    id: 'ios-studio-glass',
    name: 'Apex Glass Digital Studio',
    category: 'Tech',
    description: 'Apple iOS Classic Glass agency & tech studio site — high-contrast dark frosted Keynote showcase hero, Services vs Case Studies segmented toggle, 3-step delivery process, and interactive project brief form.',
    tags: ['agency', 'studio', 'tech', 'portfolio', 'ios glass', 'New'],
    theme: 'neutral',
    accent_color: '#007AFF',
    button_style: 'rounded',
    font_family: 'inter',
    layout: 'ios-studio',
    popularity: 96,
    is_pro: true,
    cover_url: '/images/cards/office.webp',
    preview_url: '/images/cards/portfolio.webp',
  },
  {
    id: 'ios-fitness-glass',
    name: 'Pulse Glass Athletic Club',
    category: 'Fitness',
    description: 'Apple iOS Classic Glass fitness & wellness club website — concentric activity rings hero, interactive 7-day class schedule with live spot hold, membership plans, and instant 3-day free trial pass generator.',
    tags: ['fitness', 'gym', 'wellness', 'ios glass', 'class schedule', 'Hot'],
    theme: 'neutral',
    accent_color: '#34C759',
    button_style: 'rounded',
    font_family: 'inter',
    layout: 'ios-fitness',
    popularity: 95,
    is_pro: false,
    cover_url: '/images/cards/gym.webp',
    preview_url: '/images/cards/gym.webp',
  },
  {
    id: 'vastra-rail-apparel',
    name: 'Vastra Atelier & Clothing Rail',
    category: 'Retail',
    description: 'Interactive 3D hanging garment rail website — spin garments front-to-back on wood hangers, filter seasonal collections, shop with an Apple-style bag & instant checkout.',
    tags: ['clothing', 'apparel', 'fashion', 'clothing rail', 'store', 'New'],
    theme: 'neutral',
    accent_color: '#007AFF',
    button_style: 'rounded',
    font_family: 'inter',
    layout: 'clothing-rail',
    popularity: 100,
    is_pro: false,
    cover_url: '/images/collage/clothing.webp',
    preview_url: '/images/cards/retail.webp',
  },
  {
    id: 'lumina-photo-studio',
    name: 'Lumina Frame Studio',
    category: 'Creative',
    description: 'Sunlit editorial photography & film studio website — filterable portfolio with interactive lightbox, transparent package collections, 3-step client experience, testimonials, and instant date inquiry form.',
    tags: ['photography', 'studio', 'wedding', 'editorial', 'portfolio', 'New'],
    theme: 'neutral',
    accent_color: '#8F7248',
    button_style: 'pill',
    font_family: 'playfair',
    layout: 'photo-studio',
    popularity: 99,
    is_pro: false,
    cover_url: '/images/lumina/hero.webp',
    preview_url: '/images/lumina/wedding.webp',
  },
  {
    id: 'roast-hearth-cafe',
    name: 'Roast & Hearth Table QR Café',
    category: 'Food & Cafe',
    description: 'Full-stack café ordering website with per-table QR codes (?table=1..N) — guests scan at the table, browse animated category tabs, add to cart, and send orders directly to your dashboard with their exact table number.',
    tags: ['cafe', 'table qr', 'menu', 'cart', 'ordering', 'Hot', 'New'],
    theme: 'neutral',
    accent_color: '#C26D3A',
    button_style: 'pill',
    font_family: 'playfair',
    layout: 'table-cafe',
    popularity: 100,
    is_pro: false,
    cover_url: '/images/roast-cafe/hero.webp',
    preview_url: '/images/roast-cafe/latte.webp',
  },
];

export function getTemplateById(id: string | undefined | null): PageTemplate | undefined {
  if (!id) return undefined;
  return TEMPLATES.find((t) => t.id === id);
}

export const TEMPLATES: PageTemplate[] = BASE_TEMPLATES;
export const ALL_TEMPLATES = TEMPLATES;
