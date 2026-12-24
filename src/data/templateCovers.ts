// Per-template cover images — each card shows artwork matching its own theme.
// Templates data has no cover asset, so we map template ids to artwork here.
export const TEMPLATE_COVERS: Record<string, string> = {
  // Business
  'boardroom-slate': '/images/cards/office.webp',
  'corporate-navy': '/images/cards/office.webp',
  'consulting-ivory': '/images/cards/office.webp',
  'startup-pitch': '/images/resources/growth-tips.webp',
  'agency-mono': '/images/cards/portfolio.webp',
  'executive-noir': '/images/cards/office.webp',
  // Food & Cafe
  'cafe-pro': '/images/cafe/cover.webp',
  'cafe-crema': '/images/cafe/latte.webp',
  'spice-route': '/images/cards/spice.webp',
  'bakery-butter': '/images/cafe/cake.webp',
  'bistro-noir': '/images/cafe/burger.webp',
  'sushi-slate': '/images/cards/sushi.webp',
  'juice-bar': '/images/cards/juice.webp',
  // Retail
  'vastra-rail-apparel': '/images/collage/clothing.webp',
  'boutique-rose': '/images/cards/retail.webp',
  'market-green': '/images/cards/market.webp',
  'denim-indigo': '/images/cards/retail.webp',
  'tech-mart': '/images/cards/techmart.webp',
  'jewel-box': '/images/cards/jewel.webp',
  // Services
  'handyman-amber': '/images/cards/handyman.webp',
  'clean-sweep': '/images/cards/handyman.webp',
  'legal-ledger': '/images/cards/office.webp',
  'autocare-pro': '/images/garage/cover.webp',
  'auto-garage': '/images/garage/cover.webp',
  'godi-royal': '/images/cards/car.webp',
  'pet-care': '/images/cards/pet.webp',
  // Beauty & Spa
  'salon-pro': '/images/salon/cover.jpg',
  'rose-quartz': '/images/cards/salon.webp',
  'salon-noir': '/images/cards/salon.webp',
  'mint-spa': '/images/cards/spa.webp',
  'glow-gold': '/images/cards/spa.webp',
  'lilac-studio': '/images/cards/salon.webp',
  // Fitness
  'iron-grid': '/images/cards/gym.webp',
  'yoga-sage': '/images/cards/yoga.webp',
  'sprint-red': '/images/cards/sprint.webp',
  'aqua-fit': '/images/cards/sprint.webp',
  // Creative
  'portfolio-paper': '/images/cards/portfolio.webp',
  'gallery-white': '/images/cards/portfolio.webp',
  'ink-mono': '/images/cards/portfolio.webp',
  'sunset-studio': '/images/cards/portfolio.webp',
  'neon-folio': '/images/cards/portfolio.webp',
  // Real Estate
  'estate-emerald': '/images/cards/estate.webp',
  'villa-sand': '/images/cards/estate.webp',
  'skyline-blue': '/images/cards/estate.webp',
  'brick-mortar': '/images/cards/estate.webp',
  // Education
  chalkboard: '/images/cards/education.webp',
  'campus-blue': '/images/cards/education.webp',
  'library-sepia': '/images/cards/education.webp',
  'stem-lab': '/images/cards/education.webp',
  // Events
  'wedding-blush': '/images/cards/wedding.webp',
  'conference-dark': '/images/cards/office.webp',
  'party-pop': '/images/cards/wedding.webp',
  'festival-field': '/images/cards/wedding.webp',
  // Health
  'clinic-mint': '/images/cards/clinic.webp',
  'pharmacy-cross': '/images/cards/clinic.webp',
  'wellness-wave': '/images/cards/spa.webp',
  // Tech
  'terminal-green': '/images/resources/growth-tips.webp',
  'cloud-slate': '/images/resources/growth-tips.webp',
  'circuit-violet': '/images/cards/portfolio.webp',
  // Apple iOS Classic Glass Series
  'ios-clinic-glass': '/images/cards/clinic.webp',
  'ios-boutique-glass': '/images/cards/retail.webp',
  'ios-estate-glass': '/images/cards/estate.webp',
  'ios-studio-glass': '/images/cards/office.webp',
  'ios-fitness-glass': '/images/cards/gym.webp',
  // Editorial Creative Studio Series
  'lumina-photo-studio': '/images/lumina/hero.webp',
  'roast-hearth-cafe': '/images/roast-cafe/hero.webp',
};

const CATEGORY_FALLBACKS: Record<string, string> = {
  'Food & Cafe': '/images/cafe/cover.webp',
  'Beauty & Spa': '/images/cards/salon.webp',
  Fitness: '/images/cards/gym.webp',
  Retail: '/images/cards/retail.webp',
  Health: '/images/cards/clinic.webp',
  'Real Estate': '/images/cards/estate.webp',
  Tech: '/images/cards/office.webp',
  Education: '/images/cards/education.webp',
  Creative: '/images/cards/portfolio.webp',
  Business: '/images/cards/office.webp',
  Services: '/images/garage/cover.webp',
};

export function coverFor(templateId: string | undefined, category: string): string {
  if (templateId && TEMPLATE_COVERS[templateId]) return TEMPLATE_COVERS[templateId];
  return CATEGORY_FALLBACKS[category] || '/images/cafe/cover.webp';
}
