update public.plan_catalog
set website_limit = 3,
    updated_at = now()
where slug = 'starter';
