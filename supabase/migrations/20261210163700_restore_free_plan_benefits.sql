update public.plan_catalog
set features = '["1 website", "Linkos branding", "Basic templates", "Up to 5 products/services", "Standard support"]'::jsonb,
    updated_at = now()
where slug = 'free';
