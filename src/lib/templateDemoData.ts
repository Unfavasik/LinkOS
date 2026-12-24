import type React from 'react';
import type { PageTemplate } from '../data/templates';
import type { TemplateOverride } from './templateService';
import { DEMO_PROFILE, DEMO_PRODUCTS, DEMO_LINKS, DEMO_REVIEWS } from '../data/demoData';
import type { LinkItem, Product, Profile, Review } from '../types';
import { THEME_PALETTES, FONT_STACKS, getContrastText } from './theme';

export const CAFE_PRODUCTS: Product[] = [
  {
    id: 'cafe_prod_1', profile_id: 'preview_cafe', name: 'Cappuccino',
    description: 'Rich & Smooth', price: 120, currency: '₹',
    image_url: '/images/cafe/cappuccino.webp', category: 'Coffee',
    available: true, featured: true, sort_order: 1,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'cafe_prod_2', profile_id: 'preview_cafe', name: 'Classic Burger',
    description: 'Juicy & Delicious', price: 180, currency: '₹',
    image_url: '/images/cafe/burger.webp', category: 'Food',
    available: true, featured: false, sort_order: 2,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'cafe_prod_3', profile_id: 'preview_cafe', name: 'French Fries',
    description: 'Crispy & Tasty', price: 99, currency: '₹', discount_pct: 20,
    image_url: '/images/cafe/fries.webp', category: 'Sides',
    available: true, featured: false, sort_order: 3,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'cafe_prod_4', profile_id: 'preview_cafe', name: 'Iced Latte',
    description: 'Chilled Perfection', price: 140, currency: '₹',
    image_url: '/images/cafe/latte.webp', category: 'Coffee',
    available: true, featured: false, sort_order: 4,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
];

export const GARAGE_PRODUCTS: Product[] = [
  {
    id: 'garage_prod_1', profile_id: 'preview_garage', name: 'Engine Oil Change',
    description: 'Keep your engine healthy', price: 1199, currency: '₹',
    image_url: '/images/garage/svc-oil.webp', category: 'Service',
    available: true, featured: true, sort_order: 1,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'garage_prod_2', profile_id: 'preview_garage', name: 'Brake Service',
    description: 'Safe & smooth drive', price: 999, currency: '₹',
    image_url: '/images/garage/svc-brake.webp', category: 'Service',
    available: true, featured: false, sort_order: 2,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'garage_prod_3', profile_id: 'preview_garage', name: 'Wheel Alignment',
    description: 'Better control', price: 799, currency: '₹',
    image_url: '/images/garage/svc-wheel.webp', category: 'Service',
    available: true, featured: false, sort_order: 3,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'garage_prod_4', profile_id: 'preview_garage', name: 'AC Service',
    description: 'Cooler & fresher rides', price: 1299, currency: '₹',
    image_url: '/images/garage/svc-ac.webp', category: 'Service',
    available: true, featured: false, sort_order: 4,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
];

export const GARAGE_REVIEWS: Review[] = [
  { id: 'garage_rev_1', author_name: 'Rohit Das', rating: 5, date: '2 weeks ago', text: 'Excellent service! Staff are professional and friendly. Highly recommended!' },
  { id: 'garage_rev_2', author_name: 'Suhana Khatun', rating: 5, date: '1 month ago', text: 'Very good experience. Quick service and genuine parts. Best in Berhampore!' },
];

export const GODI_PRODUCTS: Product[] = [
  {
    id: 'godi_prod_1', profile_id: 'preview_godi', name: 'Car Seat Covers',
    description: 'Premium & Custom Fit', price: 2499, currency: '₹',
    image_url: '/images/godi/prod-car.webp', category: 'Seat Covers',
    available: true, featured: true, sort_order: 1,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'godi_prod_2', profile_id: 'preview_godi', name: 'Bike Seat Covers',
    description: 'Stylish & Durable', price: 799, currency: '₹',
    image_url: '/images/godi/prod-bike.webp', category: 'Seat Covers',
    available: true, featured: false, sort_order: 2,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'godi_prod_3', profile_id: 'preview_godi', name: 'Steering Covers',
    description: 'Comfort & Grip', price: 499, currency: '₹',
    image_url: '/images/godi/prod-steering.webp', category: 'Accessories',
    available: true, featured: false, sort_order: 3,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'godi_prod_4', profile_id: 'preview_godi', name: 'Car Accessories',
    description: 'Pillows, Mats & More', price: 999, currency: '₹',
    image_url: '/images/godi/prod-accessories.webp', category: 'Accessories',
    available: true, featured: false, sort_order: 4,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
];

export const GODI_REVIEWS: Review[] = [
  { id: 'godi_rev_1', author_name: 'Sk Imran', rating: 5, date: '1 week ago', text: 'Best seat cover shop in Berhampore! Premium quality material and perfect fitting. Highly recommended!' },
  { id: 'godi_rev_2', author_name: 'Sabbir Hossain', rating: 5, date: '3 weeks ago', text: 'Got my car interior done from here. Excellent finishing and very reasonable price.' },
];

export const SALON_PRODUCTS: Product[] = [
  {
    id: 'salon_prod_1', profile_id: 'preview_salon', name: 'Signature Haircut & Styling',
    description: 'Precision scissor & fade cut with blow-dry finish', price: 399, offer_price: 299, currency: '₹',
    image_url: '/images/salon/haircut.jpg', category: 'Haircut',
    available: true, featured: true, sort_order: 1,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'salon_prod_2', profile_id: 'preview_salon', name: 'Luxury Beard Sculpt & Towel',
    description: 'Hot towel prep, razor lining, and nourishing beard oil', price: 199, currency: '₹',
    image_url: '/images/salon/beard.jpg', category: 'Beard & Grooming',
    available: true, featured: false, sort_order: 2,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'salon_prod_3', profile_id: 'preview_salon', name: 'Haircut + Beard Royal Combo',
    description: 'Complete haircut, beard trim, and scalp wash', price: 549, offer_price: 449, currency: '₹',
    image_url: '/images/salon/haircut.jpg', category: 'Haircut',
    available: true, featured: false, sort_order: 3,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'salon_prod_4', profile_id: 'preview_salon', name: 'Relaxing Hair Wash & Head Spa',
    description: 'Deep scalp massage with botanical serum & steam', price: 399, currency: '₹',
    image_url: '/images/salon/spa.jpg', category: 'Spa & Facial',
    available: true, featured: false, sort_order: 4,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
];

export const SALON_REVIEWS: Review[] = [
  { id: 'salon_rev_1', author_name: 'Aarav Sen', rating: 5, date: '4 days ago', text: 'Booked my haircut online, saw 2 people ahead of me, and walked in right on my turn! Zero waiting.' },
  { id: 'salon_rev_2', author_name: 'Riya Chatterjee', rating: 5, date: '2 weeks ago', text: 'Super clean studio, skilled stylists, and love the live token tracker. Best salon in town!' },
];

export const IOS_CLINIC_PRODUCTS: Product[] = [
  {
    id: 'ios_clinic_1', profile_id: 'preview_ios-clinic-glass', name: 'General Physician Consultation',
    description: 'Comprehensive checkup with digital prescription & care summary', price: 600, currency: '₹',
    image_url: '/images/cards/clinic.webp', category: 'Consultation',
    available: true, featured: true, sort_order: 1,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ios_clinic_2', profile_id: 'preview_ios-clinic-glass', name: 'Ultrasonic Dental Cleaning & Polish',
    description: 'Painless scaling, stain removal, and enamel health scan', price: 1499, offer_price: 1199, currency: '₹',
    image_url: '/images/cards/spa.webp', category: 'Dental',
    available: true, featured: false, sort_order: 2,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ios_clinic_3', profile_id: 'preview_ios-clinic-glass', name: 'Preventive Full-Body Lab Panel',
    description: '68 blood biomarkers, thyroid, lipid profile & same-day PDF report', price: 2499, offer_price: 1899, currency: '₹',
    image_url: '/images/cards/clinic.webp', category: 'Diagnostics',
    available: true, featured: false, sort_order: 3,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ios_clinic_4', profile_id: 'preview_ios-clinic-glass', name: 'Pediatric Wellness & Vaccination',
    description: 'Gentle child growth review & immunization schedule consult', price: 750, currency: '₹',
    image_url: '/images/cards/spa.webp', category: 'Consultation',
    available: true, featured: false, sort_order: 4,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
];

export const IOS_CLINIC_REVIEWS: Review[] = [
  { id: 'ios_clinic_rev_1', author_name: 'Meera Kulkarni', rating: 5, date: '5 days ago', text: 'Booked my 11:30 AM slot online and saw the doctor right on time. Spotless clinic and clear explanations.' },
  { id: 'ios_clinic_rev_2', author_name: 'Siddharth Nair', rating: 5, date: '2 weeks ago', text: 'Received my full lab report on WhatsApp the same evening. Calm, modern care without long queues.' },
];

export const IOS_BOUTIQUE_PRODUCTS: Product[] = [
  {
    id: 'ios_boutique_1', profile_id: 'preview_ios-boutique-glass', name: 'Linen Atelier Trench Coat',
    description: 'Breathable Italian flax weave with hand-finished horn buttons', price: 5490, offer_price: 4590, currency: '₹',
    image_url: '/images/collage/clothing.webp', category: 'Apparel',
    available: true, featured: true, sort_order: 1,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ios_boutique_2', profile_id: 'preview_ios-boutique-glass', name: 'Vermeil Signet Pendant',
    description: '18k gold vermeil over recycled sterling silver, waterproof finish', price: 2890, currency: '₹',
    image_url: '/images/cards/jewel.webp', category: 'Jewelry',
    available: true, featured: false, sort_order: 2,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ios_boutique_3', profile_id: 'preview_ios-boutique-glass', name: 'Structured Calfskin Tote',
    description: 'Fits 14-inch laptop, magnetic clasp, suede interior lining', price: 6200, offer_price: 5290, currency: '₹',
    image_url: '/images/cards/retail.webp', category: 'Accessories',
    available: true, featured: false, sort_order: 3,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ios_boutique_4', profile_id: 'preview_ios-boutique-glass', name: 'Silk Evening Slip Dress',
    description: 'Bias-cut mulberry silk in champagne ivory, tailored drape', price: 4800, currency: '₹',
    image_url: '/images/cards/wedding.webp', category: 'Apparel',
    available: true, featured: false, sort_order: 4,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
];

export const IOS_BOUTIQUE_REVIEWS: Review[] = [
  { id: 'ios_boutique_rev_1', author_name: 'Nandini Bose', rating: 5, date: '1 week ago', text: 'Ordered the linen trench via the bag checkout and received it gift-wrapped the very next afternoon.' },
  { id: 'ios_boutique_rev_2', author_name: 'Kavya Menon', rating: 5, date: '3 weeks ago', text: 'Stunning fabric quality and super responsive styling help on WhatsApp. My favorite boutique.' },
];

export const IOS_ESTATE_PRODUCTS: Product[] = [
  {
    id: 'ios_estate_1', profile_id: 'preview_ios-estate-glass', name: 'Skyline Terrace 4BHK Penthouse',
    description: '3,450 sq.ft · Private plunge deck · Panoramic lake view · Ready to move', price: 24500000, currency: '₹',
    image_url: '/images/cards/estate.webp', category: 'Villas',
    available: true, featured: true, sort_order: 1,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ios_estate_2', profile_id: 'preview_ios-estate-glass', name: 'The Glass Pavilion 3BHK Suite',
    description: '2,180 sq.ft · Floor-to-ceiling glazing · Smart home automation', price: 13800000, currency: '₹',
    image_url: '/images/cards/office.webp', category: 'Apartments',
    available: true, featured: false, sort_order: 2,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ios_estate_3', profile_id: 'preview_ios-estate-glass', name: 'Parkview Grade-A Commercial Loft',
    description: '1,900 sq.ft · Corner frontage · 4 reserved EV bays · High yield', price: 16500000, currency: '₹',
    image_url: '/images/cards/estate.webp', category: 'Commercial',
    available: true, featured: false, sort_order: 3,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
];

export const IOS_ESTATE_REVIEWS: Review[] = [
  { id: 'ios_estate_rev_1', author_name: 'Rajeshwari Iyer', rating: 5, date: '2 weeks ago', text: 'Transparent RERA documentation, zero hidden fees, and our private viewing was arranged within 24 hours.' },
  { id: 'ios_estate_rev_2', author_name: 'Dev Malhotra', rating: 5, date: '1 month ago', text: 'Their advisor matched us with a sunlit 3BHK under budget and handled the entire bank loan coordination.' },
];

export const IOS_STUDIO_PRODUCTS: Product[] = [
  {
    id: 'ios_studio_1', profile_id: 'preview_ios-studio-glass', name: 'Flagship Brand & Web Experience',
    description: 'Custom design system, high-converting marketing site & CMS in 3 weeks', price: 75000, offer_price: 64000, currency: '₹',
    image_url: '/images/cards/office.webp', category: 'Web & Brand',
    available: true, featured: true, sort_order: 1,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ios_studio_2', profile_id: 'preview_ios-studio-glass', name: 'iOS & Web Product MVP Sprint',
    description: 'End-to-end UX prototypes, React/TypeScript build & cloud deployment', price: 145000, currency: '₹',
    image_url: '/images/cards/techmart.webp', category: 'Product',
    available: true, featured: false, sort_order: 2,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ios_studio_3', profile_id: 'preview_ios-studio-glass', name: 'Design System & UI Audit',
    description: 'Component architecture, accessibility pass & conversion teardown', price: 38000, currency: '₹',
    image_url: '/images/cards/portfolio.webp', category: 'Design',
    available: true, featured: false, sort_order: 3,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ios_studio_4', profile_id: 'preview_ios-studio-glass', name: 'Monthly Growth & Engineering Retainer',
    description: 'Dedicated senior designer + engineer shipping weekly iterations', price: 95000, currency: '₹',
    image_url: '/images/cards/office.webp', category: 'Retainer',
    available: true, featured: false, sort_order: 4,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
];

export const IOS_STUDIO_REVIEWS: Review[] = [
  { id: 'ios_studio_rev_1', author_name: 'Arjun Deshmukh', rating: 5, date: '1 week ago', text: 'Apex rebuilt our SaaS onboarding and conversion jumped 42% in the first month. Sharpest design team we have worked with.' },
  { id: 'ios_studio_rev_2', author_name: 'Priya Subramanian', rating: 5, date: '3 weeks ago', text: 'Weekly demos, zero fluff, and rock-solid engineering handoff. Worth every rupee.' },
];

export const IOS_FITNESS_PRODUCTS: Product[] = [
  {
    id: 'ios_fitness_1', profile_id: 'preview_ios-fitness-glass', name: 'All-Access Monthly Club Pass',
    description: 'Unlimited strength floor, 40+ weekly group classes & infrared sauna', price: 3499, offer_price: 2999, currency: '₹',
    image_url: '/images/cards/gym.webp', category: 'Membership',
    available: true, featured: true, sort_order: 1,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ios_fitness_2', profile_id: 'preview_ios-fitness-glass', name: '1-on-1 Personal Coaching (12 Sessions)',
    description: 'Custom hypertrophy/fat-loss program, nutrition guide & InBody scans', price: 11999, currency: '₹',
    image_url: '/images/cards/sprint.webp', category: 'Coaching',
    available: true, featured: false, sort_order: 2,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ios_fitness_3', profile_id: 'preview_ios-fitness-glass', name: 'Yoga & Mobility Unlimited',
    description: 'Daily Vinyasa, Pilates core & guided breathwork recovery sessions', price: 2499, currency: '₹',
    image_url: '/images/cards/yoga.webp', category: 'Wellness',
    available: true, featured: false, sort_order: 3,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'ios_fitness_4', profile_id: 'preview_ios-fitness-glass', name: 'Quarterly Transformation Bundle',
    description: '90-day all-access pass + 6 PT check-ins + monthly body composition', price: 8999, offer_price: 7499, currency: '₹',
    image_url: '/images/collage/gym.webp', category: 'Membership',
    available: true, featured: false, sort_order: 4,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
];

export const IOS_FITNESS_REVIEWS: Review[] = [
  { id: 'ios_fitness_rev_1', author_name: 'Tanvi Rao', rating: 5, date: '5 days ago', text: 'Started with the 3-day free pass and never left. Holding my morning HIIT spot right from my phone is effortless.' },
  { id: 'ios_fitness_rev_2', author_name: 'Rohan Kapoor', rating: 5, date: '2 weeks ago', text: 'Clean equipment, motivating coaches, and the recovery yoga classes completely fixed my lower back stiffness.' },
];

export const CLOTHING_RAIL_PRODUCTS: Product[] = [
  {
    id: 'rail_prod_1', profile_id: 'preview_vastra-rail-apparel', name: 'Relaxed Linen Oxford Shirt',
    description: '100% breathable coastal flax with mother-of-pearl buttons and tailored drape.',
    price: 2290, offer_price: 1890, currency: '₹',
    image_url: '', category: 'Shirts',
    available: true, featured: true, sort_order: 1,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rail_prod_2', profile_id: 'preview_vastra-rail-apparel', name: 'Heavyweight Loopback Hoodie',
    description: '460 GSM combed organic cotton fleece with dropped shoulders and double-lined hood.',
    price: 2890, offer_price: 2490, currency: '₹',
    image_url: '', category: 'Outerwear',
    available: true, featured: true, sort_order: 2,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rail_prod_3', profile_id: 'preview_vastra-rail-apparel', name: 'Merino Crewneck Knit',
    description: 'Fine-gauge brushed merino wool sweater engineered for crisp all-season layering.',
    price: 2790, currency: '₹',
    image_url: '', category: 'Knitwear',
    available: true, featured: false, sort_order: 3,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rail_prod_4', profile_id: 'preview_vastra-rail-apparel', name: 'Selvedge Chore Jacket',
    description: 'Structured 12oz cotton twill work jacket with utility chest pockets and matte hardware.',
    price: 3990, offer_price: 3490, currency: '₹',
    image_url: '', category: 'Outerwear',
    available: true, featured: false, sort_order: 4,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rail_prod_5', profile_id: 'preview_vastra-rail-apparel', name: 'Double-Breasted Atelier Trench Coat',
    description: 'Water-repellent cotton gabardine overcoat tailored with clean storm flaps.',
    price: 4990, currency: '₹',
    image_url: '', category: 'Outerwear',
    available: true, featured: true, sort_order: 5,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rail_prod_6', profile_id: 'preview_vastra-rail-apparel', name: 'Supima Heavyweight Tee',
    description: '260 GSM extra-long-staple Supima jersey with zero-torque neckline.',
    price: 1190, offer_price: 999, currency: '₹',
    image_url: '', category: 'Essentials',
    available: true, featured: false, sort_order: 6,
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
];

export const CLOTHING_RAIL_REVIEWS: Review[] = [
  { id: 'rail_rev_1', author_name: 'Ananya Verma', rating: 5, date: '3 days ago', text: 'Inspecting each piece right on the interactive rail before adding to my bag felt effortless. The linen oxford drape is unbeatable.' },
  { id: 'rail_rev_2', author_name: 'Kabir Sengupta', rating: 5, date: '2 weeks ago', text: 'Ordered the chore jacket and Supima tee—delivered same evening in Mumbai with crisp atelier packaging.' },
];

export interface TemplatePreviewBundle {
  profile: Profile;
  products: Product[];
  links: LinkItem[];
  reviews: Review[];
  siteVars: React.CSSProperties;
}

/**
 * Builds the exact real TemplateSite profile, products, reviews, and CSS variables
 * for any template (merged with live Supabase admin overrides).
 * Uses a `preview_` profile id so live previews never fire production queue writes/reads.
 */
export function buildTemplatePreviewData(
  template: PageTemplate,
  override?: TemplateOverride,
): TemplatePreviewBundle {
  const buildBase = (): Profile => {
    const base: Profile = {
      ...DEMO_PROFILE,
      id: `preview_${template.id}`,
      business_name: template.name || 'Urban Brew Café',
      category: template.category,
      template_id: template.id,
      theme: template.theme,
      accent_color: template.accent_color,
      button_style: template.button_style,
      font_family: template.font_family,
      layout: template.layout,
      whatsapp_message: template.layout === 'cafe' ? DEMO_PROFILE.whatsapp_message : undefined,
    };

    if (template.layout === 'cafe') {
      return {
        ...base,
        business_name: template.name || 'Urban Brew Café',
        avatar_url: '/images/cafe/logo.webp',
        logo_url: '/images/cafe/logo.webp',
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
        logo_url: '/images/garage/logo.webp',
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
        logo_url: '/images/godi/avatar.webp',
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

    if (template.layout === 'ios-clinic') {
      return {
        ...base,
        business_name: 'CarePlus Glass Clinic',
        category: 'Multi-Specialty Health & Dental',
        logo_url: '/images/cards/clinic.webp',
        avatar_url: '/images/cards/clinic.webp',
        cover_url: '/images/cards/clinic.webp',
        bio: 'Modern family medicine, painless dentistry, and same-day diagnostic labs designed around calm, zero-wait appointments.',
        description: 'Same-day consultations, digital prescriptions, and compassionate specialists.',
        stats: { rating: 4.9, customers: '12K+', years: '14+' },
        address: '42 Horizon Medical Plaza, Indiranagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        phone: '+91 98765 41020',
        whatsapp: '+919876541020',
        email: 'care@careplusclinic.in',
        instagram: '@careplusclinic',
        business_hours: [
          { days: 'Mon – Sat', hours: '8:30 AM – 8:30 PM' },
          { days: 'Sunday', hours: '9:30 AM – 2:00 PM' },
        ],
        gallery: ['/images/cards/clinic.webp', '/images/cards/spa.webp'],
        service_tags: ['Board-Certified Doctors', 'Same-Day Lab Reports', 'Painless Dental Suite', 'Digital Prescriptions', 'Pediatric Friendly', 'Cashless & UPI'],
      };
    }

    if (template.layout === 'ios-boutique') {
      return {
        ...base,
        business_name: 'Lumière Glass Boutique',
        category: 'Curated Fashion & Fine Jewelry',
        logo_url: '/images/cards/jewel.webp',
        avatar_url: '/images/cards/jewel.webp',
        cover_url: '/images/cards/retail.webp',
        bio: 'Small-batch linen tailoring, waterproof gold vermeil jewelry, and structured leather goods with express local courier delivery.',
        description: 'Seasonal wardrobe essentials & handcrafted fine accessories.',
        stats: { rating: 4.9, customers: '6.5K+', years: '5+' },
        address: '18 Bandra West Promenade',
        city: 'Mumbai',
        state: 'Maharashtra',
        phone: '+91 98765 42030',
        whatsapp: '+919876542030',
        email: 'concierge@lumiereboutique.in',
        instagram: '@lumiereglass',
        business_hours: [
          { days: 'Tue – Sun', hours: '11:00 AM – 9:00 PM' },
          { days: 'Monday', hours: 'Online Concierge Only' },
        ],
        gallery: ['/images/cards/retail.webp', '/images/collage/clothing.webp', '/images/cards/jewel.webp', '/images/cards/wedding.webp'],
        service_tags: ['Same-Day Local Dispatch', 'Complimentary Gift Wrap', 'Easy 7-Day Exchanges', 'Personal WhatsApp Styling'],
      };
    }

    if (template.layout === 'ios-estate') {
      return {
        ...base,
        business_name: 'Horizon Glass Residences',
        category: 'Luxury Real Estate Advisory',
        logo_url: '/images/cards/estate.webp',
        avatar_url: '/images/cards/estate.webp',
        cover_url: '/images/cards/estate.webp',
        bio: 'Private advisory for RERA-verified penthouses, sunlit villas, and Grade-A commercial spaces with transparent bank-loan coordination.',
        description: 'Architectural homes & verified commercial investments.',
        stats: { rating: 4.9, customers: '380+', years: '11+' },
        address: 'Tower B, Golf Course Extension',
        city: 'Gurugram',
        state: 'Haryana',
        phone: '+91 98765 43040',
        whatsapp: '+919876543040',
        email: 'advisory@horizonresidences.in',
        instagram: '@horizonresidences',
        business_hours: [
          { days: 'Mon – Sun', hours: '10:00 AM – 7:30 PM' },
        ],
        gallery: ['/images/cards/estate.webp', '/images/cards/office.webp'],
        service_tags: ['100% RERA Verified', 'Direct Builder Pricing', 'Home Loan Assistance', 'Private Chauffeur Tours'],
      };
    }

    if (template.layout === 'ios-studio') {
      return {
        ...base,
        business_name: 'Apex Glass Digital Studio',
        category: 'Product Design & Engineering',
        logo_url: '/images/cards/portfolio.webp',
        avatar_url: '/images/cards/portfolio.webp',
        cover_url: '/images/cards/office.webp',
        bio: 'Senior design and engineering partners crafting flagship web apps, Apple-grade interfaces, and high-converting digital brands.',
        description: 'Design systems, web platforms & mobile products built to convert.',
        stats: { rating: 4.9, customers: '64+', years: '7+' },
        address: 'Level 6, CyberHub Innovation Loft',
        city: 'Hyderabad',
        state: 'Telangana',
        phone: '+91 98765 44050',
        whatsapp: '+919876544050',
        email: 'hello@apexglass.studio',
        instagram: '@apexglassstudio',
        business_hours: [
          { days: 'Mon – Fri', hours: '10:00 AM – 7:00 PM' },
          { days: 'Sat – Sun', hours: 'Async Slack & WhatsApp' },
        ],
        gallery: ['/images/cards/office.webp', '/images/cards/techmart.webp', '/images/cards/portfolio.webp'],
        service_tags: ['Fixed-Scope Sprints', 'Senior Designers Only', 'Production TypeScript', 'Conversion Focused'],
      };
    }

    if (template.layout === 'ios-fitness') {
      return {
        ...base,
        business_name: 'Pulse Glass Athletic Club',
        category: 'Strength, HIIT & Recovery Studio',
        logo_url: '/images/cards/gym.webp',
        avatar_url: '/images/cards/gym.webp',
        cover_url: '/images/cards/gym.webp',
        bio: 'Coach-led metabolic conditioning, Olympic lifting bays, sunlit yoga studios, and infrared recovery suites designed for sustainable strength.',
        description: '42 weekly group classes, personal training & recovery lounge.',
        stats: { rating: 4.9, customers: '1.8K+', years: '6+' },
        address: '88 Salt Lake Wellness Square',
        city: 'Kolkata',
        state: 'West Bengal',
        phone: '+91 98765 45060',
        whatsapp: '+919876545060',
        email: 'frontdesk@pulseglassclub.in',
        instagram: '@pulseglassclub',
        business_hours: [
          { days: 'Mon – Sat', hours: '5:30 AM – 10:30 PM' },
          { days: 'Sunday', hours: '7:00 AM – 8:00 PM' },
        ],
        gallery: ['/images/cards/gym.webp', '/images/cards/yoga.webp', '/images/cards/sprint.webp', '/images/collage/gym.webp'],
        service_tags: ['Certified Coaches', 'InBody 3D Scans', 'Infrared Sauna', 'Free 3-Day Trial Pass'],
      };
    }

    if (template.layout === 'clothing-rail') {
      return {
        ...base,
        business_name: 'Vastra Atelier & Clothing Rail',
        category: 'Curated Menswear & Womenswear',
        logo_url: '/images/cards/retail.webp',
        avatar_url: '/images/cards/retail.webp',
        cover_url: '/images/collage/clothing.webp',
        bio: 'Small-batch tailored linen shirts, heavyweight organic fleeces, and all-season outerwear hung on our live atelier rack.',
        description: 'Tap any garment on the rail to spin front & back, inspect fabric details, and order directly.',
        stats: { rating: 4.9, customers: '5.4K+', years: '6+' },
        address: '24 Kala Ghoda Art Precinct, Fort',
        city: 'Mumbai',
        state: 'Maharashtra',
        phone: '+91 98765 46070',
        whatsapp: '+919876546070',
        email: 'studio@vastraatelier.in',
        instagram: '@vastraatelier',
        whatsapp_message: 'Hi Vastra Atelier & Clothing Rail! I saw your clothing rail on LinkOS and would like help with sizes and ordering.',
        business_hours: [
          { days: 'Mon – Sat', hours: '10:30 AM – 9:30 PM' },
          { days: 'Sunday', hours: '11:30 AM – 8:30 PM' },
        ],
        gallery: ['/images/collage/clothing.webp', '/images/cards/retail.webp', '/images/cards/wedding.webp', '/images/cards/jewel.webp'],
        service_tags: ['100% Breathable Natural Fabrics', 'Express Same-Day Local Dispatch', '7-Day Easy Size Exchange', 'Custom Tailoring on Request', 'Cash on Delivery & UPI', 'Complimentary Gift Wrap'],
      };
    }

    return base;
  };

  const built = buildBase();
  const svc = override?.services;

  const profile: Profile = {
    ...built,
    business_name: override?.name || built.business_name,
    category: override?.category || built.category,
    bio: svc?.bio || override?.description || built.bio,
    description: override?.description || built.description,
    logo_url: override?.preview_url || template.preview_url || built.logo_url,
    avatar_url: override?.preview_url || template.preview_url || built.avatar_url,
    cover_url: override?.cover_url || template.cover_url || built.cover_url,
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

  const baseProducts =
    template.layout === 'cafe'
      ? CAFE_PRODUCTS
      : template.layout === 'garage'
        ? GARAGE_PRODUCTS
        : template.layout === 'godi'
          ? GODI_PRODUCTS
          : template.layout === 'salon'
            ? SALON_PRODUCTS
            : template.layout === 'ios-clinic'
              ? IOS_CLINIC_PRODUCTS
              : template.layout === 'ios-boutique'
                ? IOS_BOUTIQUE_PRODUCTS
                : template.layout === 'ios-estate'
                  ? IOS_ESTATE_PRODUCTS
                  : template.layout === 'ios-studio'
                    ? IOS_STUDIO_PRODUCTS
                    : template.layout === 'ios-fitness'
                      ? IOS_FITNESS_PRODUCTS
                      : template.layout === 'clothing-rail'
                        ? CLOTHING_RAIL_PRODUCTS
                        : DEMO_PRODUCTS;

  const products = override?.services?.items?.length ? override.services.items : baseProducts;

  const reviews =
    template.layout === 'garage'
      ? GARAGE_REVIEWS
      : template.layout === 'godi'
        ? GODI_REVIEWS
        : template.layout === 'salon'
          ? SALON_REVIEWS
          : template.layout === 'ios-clinic'
            ? IOS_CLINIC_REVIEWS
            : template.layout === 'ios-boutique'
              ? IOS_BOUTIQUE_REVIEWS
              : template.layout === 'ios-estate'
                ? IOS_ESTATE_REVIEWS
                : template.layout === 'ios-studio'
                  ? IOS_STUDIO_REVIEWS
                  : template.layout === 'ios-fitness'
                    ? IOS_FITNESS_REVIEWS
                    : template.layout === 'clothing-rail'
                      ? CLOTHING_RAIL_REVIEWS
                      : DEMO_REVIEWS;

  const palette = THEME_PALETTES[profile.theme] || THEME_PALETTES.neutral;
  const siteVars = {
    '--lk-bg': profile.text_colors?.bg || palette.bg,
    '--lk-surface': profile.text_colors?.surface || palette.surface,
    '--lk-text': profile.text_colors?.body || palette.text,
    '--lk-heading': profile.text_colors?.heading || profile.text_colors?.body || palette.text,
    '--lk-sub': profile.text_colors?.muted || palette.sub,
    '--lk-border': palette.border,
    '--lk-accent': profile.text_colors?.button_bg || profile.accent_color,
    '--lk-accent-text':
      profile.text_colors?.button_text ||
      getContrastText(profile.text_colors?.button_bg || profile.accent_color),
    fontFamily: FONT_STACKS[profile.font_family] || FONT_STACKS.inter,
  } as React.CSSProperties;

  return {
    profile,
    products,
    links: DEMO_LINKS,
    reviews,
    siteVars,
  };
}
