-- Keep the existing plan_catalog table contract (slug/description/data_limit_mb)
-- while replacing its catalog with editable Free, Starter, and Pro plans.
begin;

create table if not exists public.plan_catalog (
  slug text primary key,
  name text not null,
  description text,
  monthly_price numeric not null default 0,
  yearly_price numeric not null default 0,
  discount_percent numeric not null default 0 check (discount_percent between 0 and 100),
  website_limit integer,
  product_limit integer,
  data_limit_mb integer,
  features jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.plan_catalog enable row level security;
drop policy if exists plan_catalog_manager_all on public.plan_catalog;
create policy plan_catalog_manager_all on public.plan_catalog
  for all to authenticated using (public.is_linkos_manager())
  with check (public.is_linkos_manager());
drop policy if exists plan_catalog_public_read on public.plan_catalog;
create policy plan_catalog_public_read on public.plan_catalog
  for select to anon, authenticated using (is_active = true);
grant select on public.plan_catalog to anon, authenticated;
grant insert, update, delete on public.plan_catalog to authenticated;

insert into public.plan_catalog
  (slug, name, description, monthly_price, yearly_price, discount_percent, website_limit, product_limit, data_limit_mb, features, is_active, sort_order)
values
  ('free', 'Free', 'Get started with the basics', 0, 0, 0, 1, 5, 100,
   '["1 business page", "Linkos branding", "Basic templates", "Up to 5 products/services", "Standard support"]'::jsonb, true, 0),
  ('starter', 'Starter', 'For small businesses', 299, 2870, 20, 1, null, 2048,
   '["Custom domain (linkos.app/yourname)", "Remove Linkos branding", "Unlimited products & services", "Contact & location", "Gallery & reviews", "Basic analytics"]'::jsonb, true, 1),
  ('pro', 'Pro', 'For growing businesses', 599, 5750, 20, 5, null, 10240,
   '["Everything in Starter", "Premium templates", "Advanced customization", "Online booking / WhatsApp CTAs", "Discounts & offers", "Customer reviews", "Social media links", "Priority support"]'::jsonb, true, 2)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  monthly_price = excluded.monthly_price,
  yearly_price = excluded.yearly_price,
  discount_percent = excluded.discount_percent,
  website_limit = excluded.website_limit,
  product_limit = excluded.product_limit,
  data_limit_mb = excluded.data_limit_mb,
  features = excluded.features,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order,
  updated_at = now();

-- Retire the old Business assignment without taking away paid-level access.
update public.profiles set plan = 'pro', updated_at = now() where lower(coalesce(plan, '')) = 'business';

create or replace function public.admin_assign_user_plan(
  p_user_id text,
  p_plan text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan text := lower(trim(coalesce(p_plan, '')));
  v_updated integer := 0;
begin
  if not public.is_linkos_manager() then
    raise exception 'Owner or admin access is required';
  end if;
  if nullif(trim(coalesce(p_user_id, '')), '') is null then
    raise exception 'A user ID is required';
  end if;
  if v_plan not in ('free', 'starter', 'pro') then
    raise exception 'Plan must be free, starter, or pro';
  end if;

  update public.profiles
     set plan = v_plan,
         updated_at = now()
   where user_id = trim(p_user_id);
  get diagnostics v_updated = row_count;

  if v_updated = 0 then
    raise exception 'No LinkOS profile exists for this user';
  end if;
  return v_updated;
end;
$$;

revoke all on function public.admin_assign_user_plan(text, text) from public, anon;
grant execute on function public.admin_assign_user_plan(text, text) to authenticated;

commit;
