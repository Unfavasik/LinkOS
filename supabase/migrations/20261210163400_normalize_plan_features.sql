update public.plan_catalog
set features = '["Linkos branding", "Basic templates", "Standard support"]'::jsonb,
    updated_at = now()
where slug = 'free';

update public.plan_catalog
set features = '["Custom domain (linkos.app/yourname)", "Remove Linkos branding", "Contact & location", "Photo gallery", "Basic analytics", "Premium templates"]'::jsonb,
    updated_at = now()
where slug = 'starter';

update public.plan_catalog
set features = '["Everything in Starter", "Advanced customization", "Online booking / WhatsApp CTAs", "Discounts & offers", "Customer reviews", "Social media links", "Priority support"]'::jsonb,
    updated_at = now()
where slug = 'pro';
