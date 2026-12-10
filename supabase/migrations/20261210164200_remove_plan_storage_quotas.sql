update public.plan_catalog
set data_limit_mb = null,
    features = case slug
      when 'free' then '["Linkos branding", "Basic templates", "Up to 5 products/services", "Standard support"]'::jsonb
      when 'starter' then '["Custom domain (linkos.app/yourname)", "Remove Linkos branding", "Contact & location", "Photo gallery", "Basic analytics", "Premium templates"]'::jsonb
      when 'pro' then '["Everything in Starter", "Advanced customization", "Online booking / WhatsApp CTAs", "Discounts & offers", "Customer reviews", "Social media links", "Priority support"]'::jsonb
      else features
    end,
    updated_at = now()
where slug in ('free', 'starter', 'pro');
