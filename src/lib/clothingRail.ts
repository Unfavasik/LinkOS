import type { Product } from '../types';
import type { GarmentKind, RailGarment } from '../components/ui/product-rail-gallery';

const STUDIO_COLOR_SWATCHES = [
  { color: '#1F2937', trim: '#111827' }, // Charcoal Obsidian
  { color: '#C8B8A2', trim: '#8F7E68' }, // Warm Oat Linen
  { color: '#3E5B4E', trim: '#293D34' }, // Sage Pine
  { color: '#2F486D', trim: '#1E314D' }, // Indigo Slate
  { color: '#7A3E3E', trim: '#542828' }, // Terracotta Rust
  { color: '#5A4A42', trim: '#3D312B' }, // Espresso Wool
];

/** Infers garment silhouette kind cleanly from product name or category. */
export function inferGarmentKind(name: string, category?: string): GarmentKind {
  const text = `${name} ${category || ''}`.toLowerCase();
  if (/(coat|trench|overcoat|parka)/.test(text)) return 'coat';
  if (/(jacket|blazer|denim|bomber|overshirt)/.test(text)) return 'jacket';
  if (/(hoodie|sweatshirt|pullover|fleece)/.test(text)) return 'hoodie';
  if (/(knit|sweater|cardigan|cashmere|wool)/.test(text)) return 'knit';
  if (/(shirt|kurta|oxford|linen|polo|blouse)/.test(text)) return 'shirt';
  return 'tee';
}

export function formatCurrencySymbol(currency?: string): string {
  if (!currency) return '₹';
  if (currency === 'INR') return '₹';
  if (currency === 'USD') return '$';
  if (currency === 'EUR') return '€';
  if (currency === 'GBP') return '£';
  return currency;
}

export function effectiveProductPrice(product: Product): number {
  const hasOffer =
    typeof product.offer_price === 'number' &&
    product.offer_price > 0 &&
    product.offer_price < product.price;
  if (hasOffer) return product.offer_price as number;
  if (typeof product.discount_pct === 'number' && product.discount_pct > 0 && product.discount_pct < 100) {
    return Math.round(product.price * (1 - product.discount_pct / 100));
  }
  return product.price;
}

export function formatProductPriceTag(product: Product): string {
  const sym = formatCurrencySymbol(product.currency);
  const price = effectiveProductPrice(product);
  return price > 0 ? `${sym}${price.toLocaleString('en-IN')}` : 'New Arrival';
}

export const DEFAULT_RAIL_GARMENTS: RailGarment[] = [
  {
    id: 'rail_demo_1',
    name: 'Relaxed Linen Oxford Shirt',
    description: '100% breathable coastal flax with mother-of-pearl buttons and tailored drape.',
    kind: 'shirt',
    color: '#D8CFC2',
    trim: '#9A8D7B',
    tag: '₹1,890',
    details: ['100% European Flax Linen', 'Sizes S · M · L · XL', 'Pre-washed soft handfeel'],
  },
  {
    id: 'rail_demo_2',
    name: 'Heavyweight Loopback Hoodie',
    description: '460 GSM combed cotton fleece with dropped shoulders and double-lined hood.',
    kind: 'hoodie',
    color: '#2B3A4A',
    trim: '#1C2632',
    tag: '₹2,490',
    details: ['460 GSM Organic Cotton', 'Relaxed Boxy Fit', 'Reinforced Rib Cuffs'],
  },
  {
    id: 'rail_demo_3',
    name: 'Merino Crewneck Knit',
    description: 'Fine-gauge brushed merino sweater engineered for all-season layering.',
    kind: 'knit',
    color: '#465D50',
    trim: '#2D3E34',
    tag: '₹2,790',
    details: ['Extra-Fine Merino Blend', 'Breathable Mid-Weight Knit', 'Ribbed Collar & Hem'],
  },
  {
    id: 'rail_demo_4',
    name: 'Selvedge Chore Jacket',
    description: 'Structured cotton canvas work jacket with utility chest pockets and brass hardware.',
    kind: 'jacket',
    color: '#5A4A42',
    trim: '#3D312B',
    tag: '₹3,490',
    details: ['12oz Japanese Twill', '3 Patch Utility Pockets', 'All-Season Layer'],
  },
  {
    id: 'rail_demo_5',
    name: 'Double-Breasted Atelier Trench',
    description: 'Water-repellent gabardine overcoat tailored with clean storm flaps.',
    kind: 'coat',
    color: '#1F2937',
    trim: '#111827',
    tag: '₹4,990',
    details: ['Water-Repellent Gabardine', 'Full Satin Lining', 'Tailored Long Silhouette'],
  },
  {
    id: 'rail_demo_6',
    name: 'Supima Heavyweight Tee',
    description: '260 GSM extra-long-staple Supima jersey with crisp collar retention.',
    kind: 'tee',
    color: '#7A3E3E',
    trim: '#542828',
    tag: '₹999',
    details: ['260 GSM Supima Cotton', 'Zero-Torque Collar', 'Everyday Essential'],
  },
];

/**
 * Converts live user-uploaded/edited products into interactive ClothingRailHero items.
 * When a user adds product images and prices in the Editor or Products dashboard,
 * they automatically appear on the clothing rail with zero manual setup.
 */
export function productsToRailGarments(
  products: Product[],
  fallbackItems: RailGarment[] = DEFAULT_RAIL_GARMENTS,
): { items: RailGarment[]; productById: Map<string, Product> } {
  const available = products.filter((p) => p.available !== false);
  const productById = new Map<string, Product>();

  if (available.length === 0) {
    return { items: fallbackItems, productById };
  }

  const items: RailGarment[] = available.slice(0, 10).map((p, idx) => {
    productById.set(p.id, p);
    const swatch = STUDIO_COLOR_SWATCHES[idx % STUDIO_COLOR_SWATCHES.length];
    const effective = effectiveProductPrice(p);
    const sym = formatCurrencySymbol(p.currency);
    const hasDiscount = effective < p.price;

    const details: string[] = [];
    if (p.category?.trim()) details.push(`Category: ${p.category.trim()}`);
    if (hasDiscount) {
      details.push(`Offer Price: ${sym}${effective.toLocaleString('en-IN')} (MRP ${sym}${p.price.toLocaleString('en-IN')})`);
    } else if (p.price > 0) {
      details.push(`Price: ${sym}${p.price.toLocaleString('en-IN')}`);
    }
    details.push(p.available ? 'In Stock · Ready to Dispatch' : 'Made to Order');

    return {
      id: p.id,
      name: p.name?.trim() || `Piece #${idx + 1}`,
      description: p.description?.trim() || 'Crafted boutique piece available for instant WhatsApp or bag order.',
      kind: inferGarmentKind(p.name || '', p.category),
      color: swatch.color,
      trim: swatch.trim,
      image: p.image_url?.trim() || undefined,
      tag: formatProductPriceTag(p),
      details,
    };
  });

  return { items, productById };
}
