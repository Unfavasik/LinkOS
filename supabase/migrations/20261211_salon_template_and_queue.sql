-- Add the Royal Cuts Salon & Studio full-website template to Supabase `templates`
-- and add customer photo + booking token columns for salon live queue & orders.
begin;

alter table public.queue_entries
  add column if not exists customer_photo text,
  add column if not exists service_price numeric default 0;

alter table public.orders
  add column if not exists customer_photo text,
  add column if not exists token integer;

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
values (
  'salon-pro',
  'Royal Cuts Salon & Studio',
  'Full-featured hair salon & barber studio website — interactive service booking with name, phone & photo, live queue token tracker, stylist gallery, hours, reviews and Linkos branding.',
  'Beauty & Spa',
  'charcoal',
  '#C8A165',
  'rounded',
  'playfair',
  'salon',
  '/images/salon/cover.jpg',
  '/images/salon/logo.jpg',
  100,
  true,
  true,
  '["salon", "haircut", "barber", "booking", "live queue", "New"]'::jsonb,
  '{
    "tags": ["Master Stylists", "Sanitized Tools", "Live Queue Tokens", "Premium Products", "AC Lounge", "Zero Wait Booking"],
    "queue_services": [
      { "name": "Classic Haircut & Styling", "price": 199, "minutes": 25 },
      { "name": "Beard Trim & Shape", "price": 120, "minutes": 15 },
      { "name": "Haircut + Beard Combo", "price": 299, "minutes": 35 },
      { "name": "Hair Wash & Blowdry", "price": 150, "minutes": 20 },
      { "name": "Deep Nourishing Hair Spa", "price": 499, "minutes": 40 },
      { "name": "De-Tan Facial & Grooming", "price": 599, "minutes": 45 }
    ],
    "gallery": [
      "/images/salon/cover.jpg",
      "/images/salon/haircut.jpg",
      "/images/salon/beard.jpg",
      "/images/salon/spa.jpg"
    ],
    "business_hours": [
      { "days": "Mon - Sat", "hours": "9:30 AM – 9:30 PM" },
      { "days": "Sunday", "hours": "10:00 AM – 8:30 PM" }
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
  services = coalesce(public.templates.services, excluded.services),
  updated_at = timezone('utc', now());

commit;
