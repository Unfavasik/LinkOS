-- Seed 5 distinct Apple iOS Classic Glass / Translucent Glassmorphism templates
-- into public.templates (idempotent upsert; preserves any admin edits to sort_order).
begin;

insert into public.templates (
  id,
  name,
  description,
  category,
  theme,
  accent_color,
  button_style,
  font_family,
  layout,
  cover_url,
  preview_url,
  popularity,
  is_pro,
  is_active,
  tags,
  services,
  created_at,
  updated_at
)
values
  (
    'ios-clinic-glass',
    'CarePlus Glass Clinic',
    'Apple iOS Classic Glass medical & dental clinic website — translucent care portal, segmented department filters, grouped treatment pricing, instant appointment slot booking, and patient reviews.',
    'Health',
    'neutral',
    '#007AFF',
    'rounded',
    'inter',
    'ios-clinic',
    '/images/cards/clinic.webp',
    '/images/cards/clinic.webp',
    99,
    false,
    true,
    '["clinic", "medical", "dental", "ios glass", "appointment", "New"]'::jsonb,
    '{
      "tags": ["Board-Certified Doctors", "Same-Day Lab Reports", "Painless Dental Suite", "Digital Prescriptions", "Pediatric Friendly", "Cashless & UPI"],
      "gallery": ["/images/cards/clinic.webp", "/images/cards/spa.png"],
      "business_hours": [
        { "days": "Mon – Sat", "hours": "8:30 AM – 8:30 PM" },
        { "days": "Sunday", "hours": "9:30 AM – 2:00 PM" }
      ]
    }'::jsonb,
    timezone('utc', now()),
    timezone('utc', now())
  ),
  (
    'ios-boutique-glass',
    'Lumière Glass Boutique',
    'Apple iOS Classic Glass luxury boutique & retail storefront — dark translucent lookbook hero, segmented category browser, 2-column frosted product grid, live shopping bag, and 1-tap WhatsApp checkout.',
    'Retail',
    'neutral',
    '#007AFF',
    'rounded',
    'inter',
    'ios-boutique',
    '/images/cards/retail.webp',
    '/images/cards/jewel.png',
    98,
    true,
    true,
    '["boutique", "fashion", "store", "ios glass", "shopping bag", "Bestseller"]'::jsonb,
    '{
      "tags": ["Same-Day Local Dispatch", "Complimentary Gift Wrap", "Easy 7-Day Exchanges", "Personal WhatsApp Styling"],
      "gallery": ["/images/cards/retail.webp", "/images/collage/clothing.webp", "/images/cards/jewel.png", "/images/cards/wedding.png"],
      "business_hours": [
        { "days": "Tue – Sun", "hours": "11:00 AM – 9:00 PM" },
        { "days": "Monday", "hours": "Online Concierge Only" }
      ]
    }'::jsonb,
    timezone('utc', now()),
    timezone('utc', now())
  ),
  (
    'ios-estate-glass',
    'Horizon Glass Residences',
    'Apple iOS Classic Glass luxury real estate & residences showcase — architectural cover with floating glass agency card, property type filters, live EMI mortgage calculator, and private site visit booking.',
    'Real Estate',
    'neutral',
    '#007AFF',
    'rounded',
    'inter',
    'ios-estate',
    '/images/cards/estate.png',
    '/images/cards/estate.png',
    97,
    true,
    true,
    '["real estate", "property", "villas", "ios glass", "emi calculator", "Hot"]'::jsonb,
    '{
      "tags": ["100% RERA Verified", "Direct Builder Pricing", "Home Loan Assistance", "Private Chauffeur Tours"],
      "gallery": ["/images/cards/estate.png", "/images/cards/office.png"],
      "business_hours": [
        { "days": "Mon – Sun", "hours": "10:00 AM – 7:30 PM" }
      ]
    }'::jsonb,
    timezone('utc', now()),
    timezone('utc', now())
  ),
  (
    'ios-studio-glass',
    'Apex Glass Digital Studio',
    'Apple iOS Classic Glass agency & tech studio site — high-contrast dark frosted Keynote showcase hero, Services vs Case Studies segmented toggle, 3-step delivery process, and interactive project brief form.',
    'Tech',
    'neutral',
    '#007AFF',
    'rounded',
    'inter',
    'ios-studio',
    '/images/cards/office.png',
    '/images/cards/portfolio.png',
    96,
    true,
    true,
    '["agency", "studio", "tech", "portfolio", "ios glass", "New"]'::jsonb,
    '{
      "tags": ["Fixed-Scope Sprints", "Senior Designers Only", "Production TypeScript", "Conversion Focused"],
      "gallery": ["/images/cards/office.png", "/images/cards/techmart.png", "/images/cards/portfolio.png"],
      "business_hours": [
        { "days": "Mon – Fri", "hours": "10:00 AM – 7:00 PM" },
        { "days": "Sat – Sun", "hours": "Async Slack & WhatsApp" }
      ]
    }'::jsonb,
    timezone('utc', now()),
    timezone('utc', now())
  ),
  (
    'ios-fitness-glass',
    'Pulse Glass Athletic Club',
    'Apple iOS Classic Glass fitness & wellness club website — concentric activity rings hero, interactive 7-day class schedule with live spot hold, membership plans, and instant 3-day free trial pass generator.',
    'Fitness',
    'neutral',
    '#34C759',
    'rounded',
    'inter',
    'ios-fitness',
    '/images/cards/gym.webp',
    '/images/cards/gym.webp',
    95,
    false,
    true,
    '["fitness", "gym", "wellness", "ios glass", "class schedule", "Hot"]'::jsonb,
    '{
      "tags": ["Certified Coaches", "InBody 3D Scans", "Infrared Sauna", "Free 3-Day Trial Pass"],
      "gallery": ["/images/cards/gym.webp", "/images/cards/yoga.png", "/images/cards/sprint.png", "/images/collage/gym.webp"],
      "business_hours": [
        { "days": "Mon – Sat", "hours": "5:30 AM – 10:30 PM" },
        { "days": "Sunday", "hours": "7:00 AM – 8:00 PM" }
      ]
    }'::jsonb,
    timezone('utc', now()),
    timezone('utc', now())
  )
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  category = excluded.category,
  theme = excluded.theme,
  accent_color = excluded.accent_color,
  button_style = excluded.button_style,
  font_family = excluded.font_family,
  layout = excluded.layout,
  cover_url = excluded.cover_url,
  preview_url = excluded.preview_url,
  popularity = excluded.popularity,
  is_pro = excluded.is_pro,
  is_active = excluded.is_active,
  tags = excluded.tags,
  services = excluded.services,
  updated_at = timezone('utc', now());

commit;
