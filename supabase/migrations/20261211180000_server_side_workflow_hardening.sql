-- =============================================================================
-- LinkOS Complete Server-Side Workflow Hardening & Anti-Tamper Security
-- Migration: 20261211180000_server_side_workflow_hardening.sql
--
-- Moves EVERY critical LinkOS business rule and security invariant into
-- PostgreSQL triggers, RLS policies, security-barrier views, and hardened RPCs
-- so no client-side tampering (DevTools, modified JS, or direct Supabase REST
-- API calls with the anon/authenticated key) can bypass enforcement:
--
--   1. Missing column sync (profiles.show_branding, text_colors, custom_texts,
--      pin_code; orders.quantity; queue_entries.customer_photo, service_price).
--   2. ENABLE + FORCE ROW LEVEL SECURITY across ALL LinkOS public tables.
--   3. Reserved handle blocking + cross-table global uniqueness across
--      websites.slug, profiles.username, and user_profiles.username.
--   4. Strict one-website-per-template-per-user rule enforced in DB trigger
--      (+ safe unique index when no legacy duplicates exist).
--   5. Plan quotas, Pro template lock, custom slug/username edit lock,
--      Pro branding removal lock (show_branding), and product discount lock
--      enforced server-side against live public.plan_catalog.
--   6. Immutable ownership & privilege fields (owner_id, user_id, role, plan,
--      verified, is_suspended, created_at) locked for non-managers.
--   7. Privacy-safe public views: public_profiles, public_websites, and
--      public_queue_entries (strips customer_phone from anonymous queue reads).
--   8. Website-ID support & server-side input validation on queue_entries,
--      orders, customers, products, links, and feedback (including server-side
--      sequential daily queue token assignment and data-URL size/scheme checks).
--   9. Hardened storage.objects per-user UUID folder isolation across all
--      LinkOS media buckets (logos, products, avatars, covers, site-assets).
--  10. Fixed purge_expired_account_deletions() (queue_entries, recipient_id,
--      text casts, complete child cleanup).
--  11. Least-privilege EXECUTE grants on all functions.
-- =============================================================================

begin;

-- =============================================================================
-- 1. Safe Column Sync (Idempotent)
-- =============================================================================
alter table public.profiles
  add column if not exists show_branding boolean not null default true,
  add column if not exists text_colors jsonb not null default '{}'::jsonb,
  add column if not exists custom_texts jsonb not null default '{}'::jsonb,
  add column if not exists pin_code text;

alter table public.orders
  add column if not exists quantity integer not null default 1,
  add column if not exists customer_photo text,
  add column if not exists token integer;

alter table public.queue_entries
  add column if not exists customer_photo text,
  add column if not exists service_price numeric default 0;

-- =============================================================================
-- 2. ENABLE + FORCE ROW LEVEL SECURITY on ALL LinkOS Public Tables
-- =============================================================================
do $$
declare
  v_table text;
  v_tables text[] := array[
    'profiles',
    'user_profiles',
    'products',
    'links',
    'analytics_events',
    'customers',
    'orders',
    'queue_entries',
    'admins',
    'admin_invites',
    'support_tickets',
    'feedback',
    'templates',
    'guides',
    'announcements',
    'websites',
    'user_notifications',
    'needle_chats',
    'saved_templates',
    'plan_catalog',
    'system_settings',
    'account_deletion_requests',
    'website_revisions',
    'website_products',
    'website_messages',
    'website_bookings',
    'website_reviews',
    'website_domains',
    'website_analytics_events',
    'website_payments'
  ];
begin
  foreach v_table in array v_tables loop
    if to_regclass(format('public.%I', v_table)) is not null then
      execute format('alter table public.%I enable row level security', v_table);
      execute format('alter table public.%I force row level security', v_table);
    end if;
  end loop;
end
$$;

-- =============================================================================
-- 3. Reserved Handles, Branding Helper & Cross-Table Availability RPCs
-- =============================================================================
create or replace function public.is_linkos_reserved_handle(p_handle text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select lower(btrim(coalesce(p_handle, ''))) = any (array[
    'dashboard',
    'login',
    'signup',
    'onboarding',
    'api',
    'admin',
    'auth',
    'settings',
    'templates',
    'pricing',
    'site',
    'features',
    'about',
    'contact',
    'support',
    'help',
    'legal',
    'privacy',
    'terms',
    'feedback'
  ]);
$$;

create or replace function public.linkos_plan_can_remove_branding(p_plan text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    public.linkos_plan_allows_feature(p_plan, 'remove linkos branding')
    or public.linkos_plan_allows_feature(p_plan, 'remove branding');
$$;

-- Safe media URL / data-URL validator (prevents javascript: XSS or huge blobs)
create or replace function public.is_valid_linkos_customer_photo(p_photo text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    p_photo is null
    or btrim(p_photo) = ''
    or (
      length(p_photo) <= 350000
      and (
        p_photo ~ '^https?://'
        or p_photo ~ '^/'
        or p_photo ~ '^data:image/(webp|jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$'
      )
    );
$$;

-- Global website slug availability check across websites, profiles, user_profiles
create or replace function public.is_linkos_slug_available(p_slug text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_clean text := lower(btrim(coalesce(p_slug, '')));
  v_uid uuid := auth.uid();
begin
  if length(v_clean) < 4 or length(v_clean) > 60 then
    return false;
  end if;
  if v_clean !~ '^[a-z0-9-]+$' then
    return false;
  end if;
  if public.is_linkos_reserved_handle(v_clean) then
    return false;
  end if;

  if exists (
    select 1 from public.websites w
    where lower(btrim(coalesce(w.slug, ''))) = v_clean
  ) then
    return false;
  end if;

  if exists (
    select 1 from public.profiles p
    where lower(btrim(coalesce(p.username, ''))) = v_clean
      and (v_uid is null or p.user_id is distinct from v_uid::text)
  ) then
    return false;
  end if;

  if exists (
    select 1 from public.user_profiles up
    where lower(btrim(coalesce(up.username, ''))) = v_clean
      and (v_uid is null or up.user_id is distinct from v_uid)
  ) then
    return false;
  end if;

  return true;
end;
$$;

-- Global page username availability check across profiles, websites, user_profiles
create or replace function public.is_linkos_username_available(
  p_username text,
  p_current_profile_id text default null
)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_clean text := lower(btrim(coalesce(p_username, '')));
  v_uid uuid := auth.uid();
begin
  if length(v_clean) < 4 or length(v_clean) > 30 then
    return false;
  end if;
  if v_clean !~ '^[a-z0-9_-]+$' then
    return false;
  end if;
  if public.is_linkos_reserved_handle(v_clean) then
    return false;
  end if;

  if exists (
    select 1 from public.profiles p
    where lower(btrim(coalesce(p.username, ''))) = v_clean
      and (p_current_profile_id is null or p.id is distinct from p_current_profile_id)
  ) then
    return false;
  end if;

  if exists (
    select 1 from public.websites w
    where lower(btrim(coalesce(w.slug, ''))) = v_clean
      and (v_uid is null or w.owner_id is distinct from v_uid)
  ) then
    return false;
  end if;

  if exists (
    select 1 from public.user_profiles up
    where lower(btrim(coalesce(up.username, ''))) = v_clean
      and (v_uid is null or up.user_id is distinct from v_uid)
  ) then
    return false;
  end if;

  return true;
end;
$$;

-- Global account username availability check during signup & settings
create or replace function public.is_linkos_account_username_available(p_username text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_clean text := lower(btrim(coalesce(p_username, '')));
  v_uid uuid := auth.uid();
begin
  if length(v_clean) < 4 or length(v_clean) > 30 then
    return false;
  end if;
  if v_clean !~ '^[a-z0-9_-]+$' then
    return false;
  end if;
  if public.is_linkos_reserved_handle(v_clean) then
    return false;
  end if;

  if exists (
    select 1 from public.user_profiles up
    where lower(btrim(coalesce(up.username, ''))) = v_clean
      and (v_uid is null or up.user_id is distinct from v_uid)
  ) then
    return false;
  end if;

  if exists (
    select 1 from public.websites w
    where lower(btrim(coalesce(w.slug, ''))) = v_clean
      and (v_uid is null or w.owner_id is distinct from v_uid)
  ) then
    return false;
  end if;

  if exists (
    select 1 from public.profiles p
    where lower(btrim(coalesce(p.username, ''))) = v_clean
      and (v_uid is null or p.user_id is distinct from v_uid::text)
  ) then
    return false;
  end if;

  return true;
end;
$$;

-- =============================================================================
-- 4. Hardened Websites Trigger: One Website Per Template, Global Unique Slug,
--    Plan Quotas, Pro Template Lock, Custom Slug Lock, Branding Lock, Owner Lock
-- =============================================================================
create or replace function public.enforce_website_plan_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_is_manager boolean := coalesce(public.is_linkos_manager(), false);
  v_plan text := 'free';
  v_website_limit integer;
  v_existing_count integer := 0;
  v_tpl_is_pro boolean := false;
  v_tpl_name text := '';
  v_clean_slug text;
  v_old_slug text := '';
  v_clean_template text;
  v_old_template text := null;
  v_clean_name text;
begin
  -- 1. Lock immutable ownership & timestamps on UPDATE for non-managers
  if tg_op = 'UPDATE' then
    if not v_is_manager then
      new.owner_id := old.owner_id;
      new.created_at := old.created_at;
    end if;
    v_old_slug := lower(btrim(coalesce(old.slug, '')));
    v_old_template := nullif(btrim(coalesce(old.template_id, '')), '');
  end if;

  -- 2. Normalize & validate website name and status
  v_clean_name := btrim(coalesce(new.name, ''));
  if v_clean_name = '' then
    v_clean_name := 'My Website';
  end if;
  new.name := left(v_clean_name, 120);

  if coalesce(new.status, '') not in ('draft', 'live') then
    new.status := 'draft';
  end if;

  -- 3. Normalize & validate slug format + reserved handle block
  v_clean_slug := lower(btrim(coalesce(new.slug, '')));
  if length(v_clean_slug) < 4 or length(v_clean_slug) > 60 then
    raise exception 'Page address must be between 4 and 60 characters.'
      using errcode = 'P0001';
  end if;
  if v_clean_slug !~ '^[a-z0-9-]+$' then
    raise exception 'Page address can only contain lowercase letters, numbers, and hyphens.'
      using errcode = 'P0001';
  end if;
  if public.is_linkos_reserved_handle(v_clean_slug) then
    raise exception 'This page address is reserved. Please choose another one.'
      using errcode = 'P0001';
  end if;
  new.slug := v_clean_slug;

  -- 4. Global cross-table uniqueness for slug (websites, other users' profiles & accounts)
  if tg_op = 'INSERT' or v_clean_slug is distinct from v_old_slug then
    if exists (
      select 1 from public.websites w
      where lower(btrim(coalesce(w.slug, ''))) = v_clean_slug
        and w.id is distinct from new.id
    ) then
      raise exception 'This page address is already taken. Please choose another one.'
        using errcode = '23505';
    end if;

    if exists (
      select 1 from public.profiles p
      where lower(btrim(coalesce(p.username, ''))) = v_clean_slug
        and p.user_id is distinct from new.owner_id::text
    ) then
      raise exception 'This page address is already taken. Please choose another one.'
        using errcode = '23505';
    end if;

    if exists (
      select 1 from public.user_profiles up
      where lower(btrim(coalesce(up.username, ''))) = v_clean_slug
        and up.user_id is distinct from new.owner_id
    ) then
      raise exception 'This page address is already taken. Please choose another one.'
        using errcode = '23505';
    end if;
  end if;

  -- 5. Enforce ONE website per template per user (must delete existing before creating another)
  v_clean_template := nullif(btrim(coalesce(new.template_id, '')), '');
  if v_clean_template is not null and (
    tg_op = 'INSERT'
    or v_clean_template is distinct from v_old_template
  ) then
    if exists (
      select 1
      from public.websites w
      where w.owner_id = new.owner_id
        and w.template_id = v_clean_template
        and w.id is distinct from new.id
    ) then
      raise exception 'You already created a website using this template. Please delete that website first before creating a new one.'
        using errcode = 'P0001';
    end if;
  end if;

  -- 6. Resolve authoritative plan from owner's profile
  v_plan := public.get_linkos_user_plan(new.owner_id::text);

  -- 7. Enforce plan quotas, Pro template gate, custom slug edit gate & branding lock for non-managers
  if not v_is_manager then
    select pc.website_limit
      into v_website_limit
    from public.plan_catalog pc
    where pc.id = v_plan
    limit 1;

    if tg_op = 'INSERT' and v_website_limit is not null then
      select count(*)::integer
        into v_existing_count
      from public.websites w
      where w.owner_id = new.owner_id;

      if v_existing_count >= v_website_limit then
        raise exception 'Your % plan allows up to % website(s). Upgrade your plan to create more.',
          initcap(v_plan), v_website_limit
          using errcode = 'P0001';
      end if;
    end if;

    if v_clean_template is not null and (
      tg_op = 'INSERT'
      or v_clean_template is distinct from v_old_template
    ) then
      select coalesce(t.is_pro, false), coalesce(t.name, v_clean_template)
        into v_tpl_is_pro, v_tpl_name
      from public.templates t
      where t.id = v_clean_template
      limit 1;

      if v_tpl_is_pro and not public.linkos_plan_allows_feature(v_plan, 'premium template') then
        raise exception 'The % template requires the Starter or Pro plan.', v_tpl_name
          using errcode = 'P0001';
      end if;
    end if;

    if tg_op = 'UPDATE' and v_clean_slug is distinct from v_old_slug then
      if not public.linkos_plan_allows_feature(v_plan, 'custom domain') then
        raise exception 'Customizing your website URL requires the Starter or Pro plan.'
          using errcode = 'P0001';
      end if;
    end if;

    -- Prevent non-eligible plans from hiding "Powered by Linkos" branding
    if not public.linkos_plan_can_remove_branding(v_plan) then
      new.content := jsonb_set(coalesce(new.content, '{}'::jsonb), '{show_branding}', 'true'::jsonb, true);
    end if;
  end if;

  -- 8. Stamp authoritative plan inside website snapshot
  if new.content is not null and jsonb_typeof(new.content) = 'object' then
    new.content := jsonb_set(new.content, '{plan}', to_jsonb(v_plan), true);
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists enforce_website_plan_limits_trg on public.websites;
create trigger enforce_website_plan_limits_trg
before insert or update on public.websites
for each row execute function public.enforce_website_plan_limits();

-- Case-insensitive unique slug index
create unique index if not exists websites_slug_lower_uidx
  on public.websites (lower(btrim(slug)));

-- Safe partial unique index for one-website-per-template-per-user (created if no legacy duplicates exist)
do $$
begin
  if not exists (
    select 1
    from public.websites
    where template_id is not null and btrim(template_id) <> ''
    group by owner_id, template_id
    having count(*) > 1
  ) then
    execute 'create unique index if not exists websites_owner_template_uidx
             on public.websites (owner_id, template_id)
             where template_id is not null and btrim(template_id) <> ''''';
  end if;
end
$$;

-- =============================================================================
-- 5. Hardened Profiles Trigger: Role/Plan Lock, Global Unique Username,
--    Custom Username Gate, Pro Template Gate & Branding Lock
-- =============================================================================
create or replace function public.guard_linkos_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_is_manager boolean := coalesce(public.is_linkos_manager(), false);
  v_plan text := 'free';
  v_clean_username text;
  v_old_username text := '';
  v_old_template text := null;
  v_tpl_is_pro boolean := false;
  v_tpl_name text := '';
begin
  -- Lock privileged columns for non-managers
  if not v_is_manager then
    if tg_op = 'INSERT' then
      new.user_id := auth.uid()::text;
      new.role := 'user';
      new.plan := 'free';
      new.verified := false;
      new.is_suspended := false;
    else
      new.id := old.id;
      new.user_id := old.user_id;
      new.role := old.role;
      new.plan := old.plan;
      new.verified := old.verified;
      new.is_suspended := old.is_suspended;
      new.created_at := old.created_at;
    end if;
  end if;

  v_plan := public.normalize_linkos_plan(new.plan);
  new.plan := v_plan;

  -- Enforce username format, reserved block & global uniqueness when set/changed
  v_clean_username := lower(btrim(coalesce(new.username, '')));
  if tg_op = 'UPDATE' then
    v_old_username := lower(btrim(coalesce(old.username, '')));
    v_old_template := nullif(btrim(coalesce(old.template_id, '')), '');
  end if;

  if v_clean_username <> '' and (tg_op = 'INSERT' or v_clean_username is distinct from v_old_username) then
    if length(v_clean_username) < 4 or length(v_clean_username) > 30 then
      raise exception 'Page address must be between 4 and 30 characters.'
        using errcode = 'P0001';
    end if;
    if v_clean_username !~ '^[a-z0-9_-]+$' then
      raise exception 'Page address can only contain lowercase letters, numbers, hyphens, and underscores.'
        using errcode = 'P0001';
    end if;
    if public.is_linkos_reserved_handle(v_clean_username) then
      raise exception 'This page address is reserved. Please choose another one.'
        using errcode = 'P0001';
    end if;

    -- Updating an existing page address requires custom domain entitlement for non-managers
    if tg_op = 'UPDATE' and v_old_username <> '' and not v_is_manager then
      if not public.linkos_plan_allows_feature(v_plan, 'custom domain') then
        raise exception 'Customizing your page address requires the Starter or Pro plan.'
          using errcode = 'P0001';
      end if;
    end if;

    -- Cross-table uniqueness check
    if exists (
      select 1 from public.profiles p
      where lower(btrim(coalesce(p.username, ''))) = v_clean_username
        and p.id is distinct from new.id
    ) then
      raise exception 'This page address is already taken. Please choose another one.'
        using errcode = '23505';
    end if;

    if exists (
      select 1 from public.websites w
      where lower(btrim(coalesce(w.slug, ''))) = v_clean_username
        and w.owner_id::text is distinct from new.user_id
    ) then
      raise exception 'This page address is already taken. Please choose another one.'
        using errcode = '23505';
    end if;

    if exists (
      select 1 from public.user_profiles up
      where lower(btrim(coalesce(up.username, ''))) = v_clean_username
        and up.user_id::text is distinct from new.user_id
    ) then
      raise exception 'This page address is already taken. Please choose another one.'
        using errcode = '23505';
    end if;

    new.username := v_clean_username;
  end if;

  -- Enforce Pro template lock and branding removal lock for non-managers
  if not v_is_manager then
    if nullif(btrim(coalesce(new.template_id, '')), '') is not null and (
      tg_op = 'INSERT'
      or nullif(btrim(coalesce(new.template_id, '')), '') is distinct from v_old_template
    ) then
      select coalesce(t.is_pro, false), coalesce(t.name, new.template_id)
        into v_tpl_is_pro, v_tpl_name
      from public.templates t
      where t.id = new.template_id
      limit 1;

      if v_tpl_is_pro and not public.linkos_plan_allows_feature(v_plan, 'premium template') then
        raise exception 'The % template requires the Starter or Pro plan.', v_tpl_name
          using errcode = 'P0001';
      end if;
    end if;

    if not public.linkos_plan_can_remove_branding(v_plan) then
      new.show_branding := true;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists guard_linkos_profile_fields_trg on public.profiles;
create trigger guard_linkos_profile_fields_trg
before insert or update on public.profiles
for each row execute function public.guard_linkos_profile_fields();

-- =============================================================================
-- 6. Hardened Products Trigger: Plan Quota + Discount Lock + Website Ownership
-- =============================================================================
create or replace function public.enforce_product_plan_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id text;
  v_plan text := 'free';
  v_product_limit integer;
  v_existing_count integer := 0;
begin
  if public.is_linkos_manager() then
    return new;
  end if;

  -- Resolve owner from either profiles or websites
  select p.user_id into v_owner_id
  from public.profiles p
  where p.id = new.profile_id
  limit 1;

  if v_owner_id is null then
    select w.owner_id::text into v_owner_id
    from public.websites w
    where w.id::text = new.profile_id
    limit 1;
  end if;

  if v_owner_id is null then
    v_owner_id := auth.uid()::text;
  end if;

  v_plan := public.get_linkos_user_plan(v_owner_id);

  -- Enforce product quota on INSERT
  if tg_op = 'INSERT' then
    select pc.product_limit
      into v_product_limit
    from public.plan_catalog pc
    where pc.id = v_plan
    limit 1;

    if v_product_limit is not null then
      select count(*)::integer
        into v_existing_count
      from public.products pr
      where pr.profile_id = new.profile_id;

      if v_existing_count >= v_product_limit then
        raise exception 'Your % plan allows up to % products. Upgrade to Starter for unlimited products.',
          initcap(v_plan), v_product_limit
          using errcode = 'P0001';
      end if;
    end if;
  end if;

  -- Reject negative prices
  if coalesce(new.price, 0) < 0 then
    new.price := 0;
  end if;

  -- Strip discount/offer fields if plan does not allow discounts & offers
  if not (
    public.linkos_plan_allows_feature(v_plan, 'discount')
    or public.linkos_plan_allows_feature(v_plan, 'offer')
  ) then
    new.discount_pct := null;
    new.offer_price := null;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists enforce_product_plan_limits_trg on public.products;
create trigger enforce_product_plan_limits_trg
before insert or update on public.products
for each row execute function public.enforce_product_plan_limits();

-- =============================================================================
-- 7. Privacy-Safe Public Views (public_profiles, public_websites, public_queue_entries)
-- =============================================================================
create or replace view public.public_profiles
with (security_invoker = false, security_barrier = true)
as
select
  id,
  null::text as user_id,
  business_name,
  username,
  category,
  description,
  logo_url,
  cover_url,
  avatar_url,
  bio,
  business_hours,
  gallery,
  stats,
  service_tags,
  phone,
  whatsapp,
  whatsapp_message,
  email,
  website,
  address,
  city,
  state,
  country,
  theme,
  accent_color,
  button_style,
  font_family,
  theme_mode,
  template_id,
  layout,
  whatsapp_enabled,
  public.normalize_linkos_plan(plan) as plan,
  verified,
  instagram,
  facebook,
  youtube,
  google_maps_url,
  custom_links,
  queue_enabled,
  services,
  service_details,
  reviews,
  social_links,
  quick_actions,
  created_at,
  updated_at,
  case
    when public.linkos_plan_can_remove_branding(plan) then coalesce(show_branding, true)
    else true
  end as show_branding,
  text_colors,
  custom_texts,
  pin_code
from public.profiles
where is_published is true
  and coalesce(is_suspended, false) is false;

grant select on public.public_profiles to anon, authenticated;

create or replace view public.public_websites
with (security_invoker = false, security_barrier = true)
as
select
  w.id,
  w.template_id,
  w.name,
  w.slug,
  w.status,
  jsonb_set(
    jsonb_set(
      (coalesce(w.content, '{}'::jsonb)
        - 'id' - 'user_id' - 'owner_id' - 'owner_email'
        - 'role' - 'is_suspended' - 'is_published'),
      '{plan}',
      to_jsonb(public.get_linkos_user_plan(w.owner_id::text)),
      true
    ),
    '{show_branding}',
    case
      when public.linkos_plan_can_remove_branding(public.get_linkos_user_plan(w.owner_id::text))
        then coalesce(w.content -> 'show_branding', 'true'::jsonb)
      else 'true'::jsonb
    end,
    true
  ) as content,
  w.created_at,
  w.updated_at
from public.websites w
where w.status = 'live'
  and not exists (
    select 1 from public.profiles p
    where p.user_id = w.owner_id::text
      and p.is_suspended is true
  );

grant select on public.public_websites to anon, authenticated;

-- Privacy-safe public queue view: exposes live turn board WITHOUT customer_phone
create or replace view public.public_queue_entries
with (security_invoker = false, security_barrier = true)
as
select
  q.id,
  q.profile_id,
  q.token,
  q.customer_name,
  q.customer_photo,
  q.service_name,
  q.service_minutes,
  q.service_price,
  q.status,
  q.created_at,
  q.updated_at
from public.queue_entries q
where public.is_public_linkos_profile(q.profile_id)
   or public.is_public_linkos_website_id(q.profile_id);

grant select on public.public_queue_entries to anon, authenticated;

-- =============================================================================
-- 8. Salon Queue, Orders, Customers, Products & Links:
--    Website-ID RLS Support + Anti-Tamper Input Validation Triggers
-- =============================================================================

-- Queue entries: owners & staff read full rows (including phone); public uses public_queue_entries view
drop policy if exists queue_public_read on public.queue_entries;
drop policy if exists queue_entries_public_read on public.queue_entries;
drop policy if exists queue_entries_owner_all on public.queue_entries;
drop policy if exists queue_entries_public_insert on public.queue_entries;

create policy queue_entries_owner_all on public.queue_entries
for all to authenticated
using (
  public.owns_linkos_profile(profile_id)
  or public.owns_linkos_website(profile_id)
  or public.is_linkos_staff()
)
with check (
  public.owns_linkos_profile(profile_id)
  or public.owns_linkos_website(profile_id)
  or public.is_linkos_manager()
);

create policy queue_entries_public_insert on public.queue_entries
for insert to anon, authenticated
with check (
  public.is_public_linkos_profile(profile_id)
  or public.is_public_linkos_website_id(profile_id)
);

-- Orders: support both profile_id and published website id
drop policy if exists orders_owner_all on public.orders;
drop policy if exists orders_public_insert on public.orders;

create policy orders_owner_all on public.orders
for all to authenticated
using (
  public.owns_linkos_profile(profile_id)
  or public.owns_linkos_website(profile_id)
  or public.is_linkos_staff()
)
with check (
  public.owns_linkos_profile(profile_id)
  or public.owns_linkos_website(profile_id)
  or public.is_linkos_manager()
);

create policy orders_public_insert on public.orders
for insert to anon, authenticated
with check (
  public.is_public_linkos_profile(profile_id)
  or public.is_public_linkos_website_id(profile_id)
);

-- Customers: owner-only for both profiles and websites
drop policy if exists customers_owner_all on public.customers;
create policy customers_owner_all on public.customers
for all to authenticated
using (
  public.owns_linkos_profile(profile_id)
  or public.owns_linkos_website(profile_id)
  or public.is_linkos_staff()
)
with check (
  public.owns_linkos_profile(profile_id)
  or public.owns_linkos_website(profile_id)
  or public.is_linkos_manager()
);

-- Products & Links: support both profiles and websites
drop policy if exists products_owner_all on public.products;
drop policy if exists products_public_read on public.products;

create policy products_owner_all on public.products
for all to authenticated
using (
  public.owns_linkos_profile(profile_id)
  or public.owns_linkos_website(profile_id)
  or public.is_linkos_manager()
)
with check (
  public.owns_linkos_profile(profile_id)
  or public.owns_linkos_website(profile_id)
  or public.is_linkos_manager()
);

create policy products_public_read on public.products
for select to anon, authenticated
using (
  public.is_public_linkos_profile(profile_id)
  or public.is_public_linkos_website_id(profile_id)
);

drop policy if exists links_owner_all on public.links;
drop policy if exists links_public_read on public.links;

create policy links_owner_all on public.links
for all to authenticated
using (
  public.owns_linkos_profile(profile_id)
  or public.owns_linkos_website(profile_id)
  or public.is_linkos_manager()
)
with check (
  public.owns_linkos_profile(profile_id)
  or public.owns_linkos_website(profile_id)
  or public.is_linkos_manager()
);

create policy links_public_read on public.links
for select to anon, authenticated
using (
  public.is_public_linkos_profile(profile_id)
  or public.is_public_linkos_website_id(profile_id)
);

-- Hardened queue insert trigger: validates fields, forces 'waiting', prevents token collisions
create or replace function public.guard_linkos_public_queue_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_is_owner_or_staff boolean :=
    public.owns_linkos_profile(new.profile_id)
    or public.owns_linkos_website(new.profile_id)
    or public.is_linkos_manager();
  v_today_start timestamptz := date_trunc('day', now());
  v_max_token integer := 0;
begin
  new.customer_name := left(btrim(coalesce(new.customer_name, '')), 100);
  if new.customer_name = '' then
    raise exception 'Customer name is required.' using errcode = 'P0001';
  end if;

  new.customer_phone := left(btrim(coalesce(new.customer_phone, '')), 30);
  new.service_name := left(btrim(coalesce(new.service_name, 'Service')), 120);
  new.service_minutes := greatest(1, least(coalesce(new.service_minutes, 15), 480));
  new.service_price := greatest(0, coalesce(new.service_price, 0));

  if not public.is_valid_linkos_customer_photo(new.customer_photo) then
    raise exception 'Invalid customer photo format or size.' using errcode = 'P0001';
  end if;

  -- Serialize daily token assignment per storefront to prevent race collisions
  perform pg_advisory_xact_lock(hashtext('linkos_queue:' || coalesce(new.profile_id, '')));

  select coalesce(max(q.token), 0)
    into v_max_token
  from public.queue_entries q
  where q.profile_id = new.profile_id
    and q.created_at >= v_today_start;

  if new.token is null or new.token <= v_max_token then
    new.token := v_max_token + 1;
  end if;

  if not v_is_owner_or_staff then
    new.status := 'waiting';
    new.created_at := now();
    new.updated_at := now();
  else
    if coalesce(new.status, '') not in ('waiting', 'serving', 'done', 'skipped') then
      new.status := 'waiting';
    end if;
    new.updated_at := coalesce(new.updated_at, now());
  end if;

  return new;
end;
$$;

drop trigger if exists guard_linkos_public_queue_insert_trg on public.queue_entries;
create trigger guard_linkos_public_queue_insert_trg
before insert on public.queue_entries
for each row execute function public.guard_linkos_public_queue_insert();

-- Hardened order insert trigger: validates amounts, forces 'pending' for public bookings
create or replace function public.guard_linkos_public_order_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_is_owner_or_staff boolean :=
    public.owns_linkos_profile(new.profile_id)
    or public.owns_linkos_website(new.profile_id)
    or public.is_linkos_manager();
begin
  new.customer_name := left(btrim(coalesce(new.customer_name, '')), 100);
  if new.customer_name = '' then
    raise exception 'Customer name is required.' using errcode = 'P0001';
  end if;

  new.customer_phone := left(btrim(coalesce(new.customer_phone, '')), 30);
  new.product_name := left(btrim(coalesce(new.product_name, 'Order')), 160);
  new.quantity := greatest(1, least(coalesce(new.quantity, 1), 999));
  new.total_amount := greatest(0, coalesce(new.total_amount, 0));

  if not public.is_valid_linkos_customer_photo(new.customer_photo) then
    raise exception 'Invalid customer photo format or size.' using errcode = 'P0001';
  end if;

  if not v_is_owner_or_staff then
    new.status := 'pending';
    new.created_at := now();
  else
    if coalesce(new.status, '') not in ('pending', 'confirmed', 'completed', 'cancelled') then
      new.status := 'pending';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists guard_linkos_public_order_insert_trg on public.orders;
create trigger guard_linkos_public_order_insert_trg
before insert on public.orders
for each row execute function public.guard_linkos_public_order_insert();

-- =============================================================================
-- 9. Hardened Feedback Trigger: Server-Side Bounds & Anti-Spoofing
-- =============================================================================
create or replace function public.guard_linkos_feedback_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.message := left(btrim(coalesce(new.message, '')), 4000);
  if new.message = '' then
    raise exception 'Feedback message cannot be empty.' using errcode = 'P0001';
  end if;

  if new.rating is not null and (new.rating < 1 or new.rating > 5) then
    raise exception 'Feedback rating must be between 1 and 5.' using errcode = 'P0001';
  end if;

  if coalesce(new.feedback_type, '') not in ('general', 'bug', 'feature_request', 'testimonial', 'complaint') then
    new.feedback_type := 'general';
  end if;

  if not public.is_linkos_staff() then
    if tg_op = 'INSERT' then
      new.user_id := auth.uid();
      new.status := 'new';
      new.admin_response := null;
    else
      new.user_id := old.user_id;
      new.status := old.status;
      new.admin_response := old.admin_response;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists guard_linkos_feedback_fields_trg on public.feedback;
create trigger guard_linkos_feedback_fields_trg
before insert or update on public.feedback
for each row execute function public.guard_linkos_feedback_fields();

-- =============================================================================
-- 10. Hardened Storage Policies (Per-User UUID Folder Isolation)
-- =============================================================================
do $$
begin
  if to_regclass('storage.objects') is not null then
    drop policy if exists linkos_media_public_read on storage.objects;
    drop policy if exists linkos_media_owner_insert on storage.objects;
    drop policy if exists linkos_media_owner_update on storage.objects;
    drop policy if exists linkos_media_owner_delete on storage.objects;

    create policy linkos_media_public_read on storage.objects
    for select to anon, authenticated
    using (bucket_id in ('logos', 'products', 'avatars', 'covers', 'site-assets'));

    create policy linkos_media_owner_insert on storage.objects
    for insert to authenticated
    with check (
      bucket_id in ('logos', 'products', 'avatars', 'covers', 'site-assets')
      and (
        (storage.foldername(name))[1] = auth.uid()::text
        or public.is_linkos_manager()
      )
    );

    create policy linkos_media_owner_update on storage.objects
    for update to authenticated
    using (
      bucket_id in ('logos', 'products', 'avatars', 'covers', 'site-assets')
      and (
        (storage.foldername(name))[1] = auth.uid()::text
        or public.is_linkos_manager()
      )
    )
    with check (
      bucket_id in ('logos', 'products', 'avatars', 'covers', 'site-assets')
      and (
        (storage.foldername(name))[1] = auth.uid()::text
        or public.is_linkos_manager()
      )
    );

    create policy linkos_media_owner_delete on storage.objects
    for delete to authenticated
    using (
      bucket_id in ('logos', 'products', 'avatars', 'covers', 'site-assets')
      and (
        (storage.foldername(name))[1] = auth.uid()::text
        or public.is_linkos_manager()
      )
    );
  end if;
end
$$;

-- =============================================================================
-- 11. Fix purge_expired_account_deletions() (Correct Table & Column Names)
-- =============================================================================
create or replace function public.purge_expired_account_deletions()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_req record;
  v_purged integer := 0;
  v_profile_ids text[];
begin
  for v_req in
    select id, user_id
    from public.account_deletion_requests
    where status = 'pending'
      and scheduled_for <= now()
  loop
    -- Collect all profile IDs and website IDs belonging to this user
    select array_cat(
      coalesce(array(select p.id from public.profiles p where p.user_id = v_req.user_id::text), array[]::text[]),
      coalesce(array(select w.id::text from public.websites w where w.owner_id = v_req.user_id), array[]::text[])
    ) into v_profile_ids;

    if coalesce(array_length(v_profile_ids, 1), 0) > 0 then
      delete from public.queue_entries where profile_id = any(v_profile_ids);
      delete from public.orders where profile_id = any(v_profile_ids);
      delete from public.customers where profile_id = any(v_profile_ids);
      delete from public.analytics_events where profile_id = any(v_profile_ids);
      delete from public.products where profile_id = any(v_profile_ids);
      delete from public.links where profile_id = any(v_profile_ids);
    end if;

    delete from public.websites where owner_id = v_req.user_id;
    delete from public.profiles where user_id = v_req.user_id::text;
    delete from public.user_profiles where user_id = v_req.user_id;
    if to_regclass('public.saved_templates') is not null then
      delete from public.saved_templates where user_id::text = v_req.user_id::text;
    end if;
    if to_regclass('public.user_notifications') is not null then
      delete from public.user_notifications where recipient_id::text = v_req.user_id::text;
    end if;
    if to_regclass('public.support_tickets') is not null then
      delete from public.support_tickets where user_id::text = v_req.user_id::text;
    end if;
    if to_regclass('public.needle_chats') is not null then
      delete from public.needle_chats where user_id::text = v_req.user_id::text;
    end if;

    update public.account_deletion_requests
    set status = 'completed', completed_at = now(), updated_at = now()
    where id = v_req.id;

    -- Remove auth account so credentials cannot be reused
    delete from auth.users where id = v_req.user_id;

    v_purged := v_purged + 1;
  end loop;

  return v_purged;
end;
$$;

-- =============================================================================
-- 12. Least-Privilege Function EXECUTE Grants
-- =============================================================================
revoke all on function public.is_linkos_reserved_handle(text) from public;
revoke all on function public.linkos_plan_can_remove_branding(text) from public;
revoke all on function public.is_valid_linkos_customer_photo(text) from public;
revoke all on function public.is_linkos_slug_available(text) from public;
revoke all on function public.is_linkos_username_available(text, text) from public;
revoke all on function public.is_linkos_account_username_available(text) from public;

-- Trigger & internal cron functions must never be directly callable by clients
revoke all on function public.enforce_website_plan_limits() from public, anon, authenticated;
revoke all on function public.guard_linkos_profile_fields() from public, anon, authenticated;
revoke all on function public.enforce_product_plan_limits() from public, anon, authenticated;
revoke all on function public.guard_linkos_public_queue_insert() from public, anon, authenticated;
revoke all on function public.guard_linkos_public_order_insert() from public, anon, authenticated;
revoke all on function public.guard_linkos_feedback_fields() from public, anon, authenticated;
revoke all on function public.purge_expired_account_deletions() from public, anon, authenticated;

-- Grant only the public/client-safe boolean helpers & availability RPCs
grant execute on function public.is_linkos_reserved_handle(text) to anon, authenticated;
grant execute on function public.linkos_plan_can_remove_branding(text) to anon, authenticated;
grant execute on function public.is_linkos_slug_available(text) to anon, authenticated;
grant execute on function public.is_linkos_username_available(text, text) to anon, authenticated;
grant execute on function public.is_linkos_account_username_available(text) to anon, authenticated;

commit;
