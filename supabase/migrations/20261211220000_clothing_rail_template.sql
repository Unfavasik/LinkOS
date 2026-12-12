-- Seed Vastra Atelier & Clothing Rail (interactive 3D hanging garment rail store)
insert into public.templates (
  id,
  name,
  description,
  category,
  theme,
  accent_color,
  button_style,
  font_family,
  cover_url,
  preview_url,
  tags,
  popularity,
  is_pro,
  is_active
)
values (
  'vastra-rail-apparel',
  'Vastra Atelier & Clothing Rail',
  'Interactive 3D hanging garment rail website — spin garments front-to-back on wood hangers, filter seasonal collections, shop with an Apple-style bag & instant checkout.',
  'Retail',
  'neutral',
  '#007AFF',
  'rounded',
  'inter',
  '/images/collage/clothing.webp',
  '/images/cards/retail.webp',
  '["clothing", "apparel", "fashion", "clothing rail", "store", "New"]'::jsonb,
  100,
  false,
  true
)
on conflict (id) do update
set
  name = excluded.name,
  description = excluded.description,
  category = excluded.category,
  theme = excluded.theme,
  accent_color = excluded.accent_color,
  button_style = excluded.button_style,
  font_family = excluded.font_family,
  cover_url = excluded.cover_url,
  preview_url = excluded.preview_url,
  tags = excluded.tags,
  popularity = excluded.popularity,
  is_pro = excluded.is_pro,
  is_active = excluded.is_active;
