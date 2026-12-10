update public.plan_catalog
set features = '["Linkos branding", "Basic templates", "Up to 5 products/services", "Standard support"]'::jsonb,
    updated_at = now()
where slug = 'free';
