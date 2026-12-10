-- Server-side enforcement of LinkOS plan quotas and feature boundaries.
-- Reads live limits and feature lists from public.plan_catalog so admin
-- changes immediately take effect across websites, products, and public pages.
begin;

create or replace function public.linkos_resolve_user_plan(p_user_id text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_raw text;
begin
  if nullif(trim(coalesce(p_user_id, '')), '') is null then
    return 'free';
  end if;

  select lower(trim(coalesce(plan, 'free')))
    into v_raw
    from public.profiles
   where user_id = trim(p_user_id)
   order by updated_at desc nulls last
   limit 1;

  if v_raw in ('pro', 'business', 'enterprise') then
    return 'pro';
  elsif v_raw in ('starter', 'plus') then
    return 'starter';
  end if;
  return 'free';
end;
$$;

create or replace function public.linkos_plan_allows_feature(p_plan text, p_keyword text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan text := lower(trim(coalesce(p_plan, 'free')));
  v_kw text := lower(trim(coalesce(p_keyword, '')));
  v_features jsonb := '[]'::jsonb;
  v_starter_features jsonb := '[]'::jsonb;
begin
  if v_kw = '' then
    return false;
  end if;

  select coalesce(features, '[]'::jsonb)
    into v_features
    from public.plan_catalog
   where slug = v_plan
   limit 1;

  if exists (
    select 1
      from jsonb_array_elements_text(coalesce(v_features, '[]'::jsonb)) as f(val)
     where lower(f.val) like '%' || v_kw || '%'
  ) then
    return true;
  end if;

  if exists (
    select 1
      from jsonb_array_elements_text(coalesce(v_features, '[]'::jsonb)) as f(val)
     where lower(f.val) like '%everything in starter%'
  ) then
    select coalesce(features, '[]'::jsonb)
      into v_starter_features
      from public.plan_catalog
     where slug = 'starter'
     limit 1;

    if exists (
      select 1
        from jsonb_array_elements_text(coalesce(v_starter_features, '[]'::jsonb)) as sf(val)
       where lower(sf.val) like '%' || v_kw || '%'
    ) then
      return true;
    end if;
  end if;

  return false;
end;
$$;

create or replace function public.enforce_website_plan_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan text;
  v_website_limit integer;
  v_existing_count integer := 0;
  v_template_is_pro boolean := false;
begin
  -- Admins/owners managing templates or accounts are exempt.
  if public.is_linkos_manager() then
    return new;
  end if;

  v_plan := public.linkos_resolve_user_plan(new.owner_id::text);

  select website_limit
    into v_website_limit
    from public.plan_catalog
   where slug = v_plan
   limit 1;

  if not found then
    v_website_limit := case v_plan
      when 'free' then 1
      when 'starter' then 3
      else 5
    end;
  end if;

  if tg_op = 'INSERT' then
    if v_website_limit is not null then
      select count(*)
        into v_existing_count
        from public.websites
       where owner_id = new.owner_id;

      if v_existing_count >= v_website_limit then
        raise exception 'Plan limit reached: your % plan includes up to % website(s). Upgrade to create more.', v_plan, v_website_limit
          using errcode = 'P0001';
      end if;
    end if;
  end if;

  if tg_op = 'INSERT' or (tg_op = 'UPDATE' and new.template_id is distinct from old.template_id) then
    if nullif(trim(coalesce(new.template_id, '')), '') is not null then
      select coalesce(is_pro, false)
        into v_template_is_pro
        from public.templates
       where id = new.template_id
       limit 1;

      if coalesce(v_template_is_pro, false)
         and v_plan = 'free'
         and not public.linkos_plan_allows_feature(v_plan, 'premium template') then
        raise exception 'Premium templates require a Starter or Pro plan.'
          using errcode = 'P0001';
      end if;
    end if;
  end if;

  if tg_op = 'UPDATE' and new.slug is distinct from old.slug then
    if not public.linkos_plan_allows_feature(v_plan, 'custom domain') then
      raise exception 'Custom page URLs require a Starter or Pro plan.'
        using errcode = 'P0001';
    end if;
  end if;

  -- Stamp the authoritative plan tier into the website snapshot so public
  -- rendering cannot be spoofed by client-edited JSON.
  if new.content is not null then
    new.content := jsonb_set(new.content, '{plan}', to_jsonb(v_plan), true);
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_website_plan_limits on public.websites;
create trigger trg_enforce_website_plan_limits
  before insert or update on public.websites
  for each row
  execute function public.enforce_website_plan_limits();

create or replace function public.enforce_product_plan_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_uid text;
  v_plan text := 'free';
  v_product_limit integer;
  v_existing_count integer := 0;
begin
  if public.is_linkos_manager() then
    return new;
  end if;

  -- Product may belong either to a profile (profiles.id) or a website (websites.id).
  select user_id
    into v_owner_uid
    from public.profiles
   where id = new.profile_id
   limit 1;

  if v_owner_uid is null then
    select owner_id::text
      into v_owner_uid
      from public.websites
     where id::text = new.profile_id
     limit 1;
  end if;

  v_plan := public.linkos_resolve_user_plan(v_owner_uid);

  select product_limit
    into v_product_limit
    from public.plan_catalog
   where slug = v_plan
   limit 1;

  if not found then
    v_product_limit := case when v_plan = 'free' then 5 else null end;
  end if;

  if tg_op = 'INSERT' and v_product_limit is not null then
    select count(*)
      into v_existing_count
      from public.products
     where profile_id = new.profile_id;

    if v_existing_count >= v_product_limit then
      raise exception 'Plan limit reached: your % plan allows up to % products/services. Upgrade for unlimited items.', v_plan, v_product_limit
        using errcode = 'P0001';
    end if;
  end if;

  -- Discounts & offers are restricted to plans that include them (Pro).
  if not public.linkos_plan_allows_feature(v_plan, 'discount') then
    new.discount_pct := null;
    new.offer_price := null;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_product_plan_limits on public.products;
create trigger trg_enforce_product_plan_limits
  before insert or update on public.products
  for each row
  execute function public.enforce_product_plan_limits();

-- Ensure public_websites always exposes the owner's live plan tier so
-- plan upgrades/downgrades immediately take effect on published storefronts.
create or replace view public.public_websites
with (security_invoker = false, security_barrier = true)
as select
  w.id,
  w.template_id,
  w.name,
  w.slug,
  w.status,
  jsonb_set(
    coalesce(w.content, '{}'::jsonb)
      - 'id' - 'user_id' - 'owner_id' - 'owner_email' - 'role'
      - 'is_suspended' - 'is_published',
    '{plan}',
    to_jsonb(
      coalesce(
        (
          select case
            when lower(trim(coalesce(p.plan, 'free'))) in ('pro', 'business', 'enterprise') then 'pro'
            when lower(trim(coalesce(p.plan, 'free'))) in ('starter', 'plus') then 'starter'
            else 'free'
          end
          from public.profiles p
          where p.user_id = w.owner_id::text
          order by p.updated_at desc nulls last
          limit 1
        ),
        'free'
      )
    ),
    true
  ) as content,
  w.created_at,
  w.updated_at
from public.websites w
where w.status = 'live'
  and not exists (
    select 1 from public.profiles p
    where p.user_id = w.owner_id::text and p.is_suspended is true
  );
grant select on public.public_websites to anon, authenticated;

revoke all on function public.linkos_resolve_user_plan(text) from public, anon, authenticated;
revoke all on function public.linkos_plan_allows_feature(text, text) from public, anon, authenticated;
revoke all on function public.enforce_website_plan_limits() from public, anon, authenticated;
revoke all on function public.enforce_product_plan_limits() from public, anon, authenticated;

commit;
