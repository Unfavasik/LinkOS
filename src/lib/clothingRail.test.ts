import test from 'node:test';
import assert from 'node:assert/strict';
import type { Product } from '../types';
import {
  DEFAULT_RAIL_GARMENTS,
  effectiveProductPrice,
  formatCurrencySymbol,
  formatProductPriceTag,
  inferGarmentKind,
  productsToRailGarments,
} from './clothingRail';

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'prod_1',
    profile_id: 'prof_1',
    name: 'Test Garment',
    description: 'Clean boutique garment',
    price: 2000,
    currency: 'INR',
    image_url: '',
    category: 'Apparel',
    available: true,
    featured: false,
    sort_order: 0,
    created_at: '2026-12-11T00:00:00Z',
    updated_at: '2026-12-11T00:00:00Z',
    ...overrides,
  };
}

test('inferGarmentKind detects garment silhouettes accurately and falls back to tee', () => {
  assert.equal(inferGarmentKind('Double-Breasted Atelier Trench'), 'coat');
  assert.equal(inferGarmentKind('Tailored Overcoat', 'Outerwear'), 'coat');
  assert.equal(inferGarmentKind('Selvedge Chore Jacket'), 'jacket');
  assert.equal(inferGarmentKind('Cropped Denim Overshirt', 'Outerwear'), 'jacket');
  assert.equal(inferGarmentKind('Heavyweight Loopback Hoodie'), 'hoodie');
  assert.equal(inferGarmentKind('Brushed Fleece Pullover'), 'hoodie');
  assert.equal(inferGarmentKind('Merino Crewneck Knit'), 'knit');
  assert.equal(inferGarmentKind('Cashmere Cardigan'), 'knit');
  assert.equal(inferGarmentKind('Relaxed Linen Oxford Shirt'), 'shirt');
  assert.equal(inferGarmentKind('Handloom Kurta', 'Ethnic'), 'shirt');
  assert.equal(inferGarmentKind('Supima Heavyweight Tee'), 'tee');
  assert.equal(inferGarmentKind('Everyday Essential', 'Basics'), 'tee');
});

test('effectiveProductPrice prioritizes valid offer_price, then discount_pct, else regular price', () => {
  assert.equal(effectiveProductPrice(makeProduct({ price: 2000, offer_price: 1490, discount_pct: 10 })), 1490);
  assert.equal(effectiveProductPrice(makeProduct({ price: 2000, offer_price: 2200, discount_pct: 25 })), 1500);
  assert.equal(effectiveProductPrice(makeProduct({ price: 2000, discount_pct: 25 })), 1500);
  assert.equal(effectiveProductPrice(makeProduct({ price: 2000 })), 2000);
});

test('formatCurrencySymbol and formatProductPriceTag format prices properly', () => {
  assert.equal(formatCurrencySymbol(), '₹');
  assert.equal(formatCurrencySymbol('INR'), '₹');
  assert.equal(formatCurrencySymbol('USD'), '$');
  assert.equal(formatCurrencySymbol('EUR'), '€');
  assert.equal(formatCurrencySymbol('GBP'), '£');

  assert.equal(formatProductPriceTag(makeProduct({ price: 2490, offer_price: 1890 })), '₹1,890');
  assert.equal(formatProductPriceTag(makeProduct({ price: 120, currency: 'USD' })), '$120');
  assert.equal(formatProductPriceTag(makeProduct({ price: 0 })), 'New Arrival');
});

test('productsToRailGarments falls back to defaults when no available products exist', () => {
  const emptyRes = productsToRailGarments([]);
  assert.equal(emptyRes.items.length, DEFAULT_RAIL_GARMENTS.length);
  assert.equal(emptyRes.productById.size, 0);

  const allUnavailable = productsToRailGarments([makeProduct({ available: false })]);
  assert.equal(allUnavailable.items.length, DEFAULT_RAIL_GARMENTS.length);
  assert.equal(allUnavailable.productById.size, 0);
});

test('productsToRailGarments preserves uploaded WebP images, discounted price tags, and filters unavailable items', () => {
  const products: Product[] = [
    makeProduct({
      id: 'p_linen',
      name: 'Coastal Linen Shirt',
      category: 'Shirts',
      price: 2500,
      offer_price: 1990,
      image_url: 'https://cdn.example.com/uploads/shirt.webp',
      available: true,
    }),
    makeProduct({
      id: 'p_hidden',
      name: 'Archived Coat',
      price: 5990,
      available: false,
    }),
    makeProduct({
      id: 'p_jacket',
      name: 'Waxed Canvas Jacket',
      price: 4000,
      discount_pct: 20,
      image_url: '  ',
      available: true,
    }),
  ];

  const { items, productById } = productsToRailGarments(products);
  assert.equal(items.length, 2);
  assert.equal(productById.size, 2);
  assert.equal(productById.has('p_hidden'), false);

  assert.equal(items[0].id, 'p_linen');
  assert.equal(items[0].kind, 'shirt');
  assert.equal(items[0].image, 'https://cdn.example.com/uploads/shirt.webp');
  assert.equal(items[0].tag, '₹1,990');
  assert.ok(items[0].details?.some((d) => d.includes('Offer Price: ₹1,990 (MRP ₹2,500)')));

  assert.equal(items[1].id, 'p_jacket');
  assert.equal(items[1].kind, 'jacket');
  assert.equal(items[1].image, undefined);
  assert.equal(items[1].tag, '₹3,200');
});
