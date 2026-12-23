-- =============================================================================
-- LinkOS Security Audit Hardening Migration (F-01 through F-16)
-- Generated: 2026-12-22
-- Additive, idempotent migration. Does NOT rewrite previously applied migrations.
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- F-01 / F-02: Shared Server-Side URL & Attachment Validators
-- -----------------------------------------------------------------------------
create or replace function public.linkos_is_safe_http_url(p_url text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    p_url is null
    or pg_catalog.btrim(p_url) = ''
    or (
      pg_catalog.char_length(p_url) <= 2048
      and p_url !~ E'[\\x00-\\x1F\\x7F]'
      and p_url ~* '^https?://[^[:space:]\\]+$'
    );
$$;

create or replace function public.linkos_is_safe_href_url(p_url text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    p_url is null
    or pg_catalog.btrim(p_url) = ''
    or (
      pg_catalog.char_length(p_url) <= 2048
      and p_url !~ E'[\\x00-\\x1F\\x7F]'
      and (
        p_url ~* '^https?://[^[:space:]\\]+$'
        or p_url ~* '^mailto:[^[:space:]\\]+$'
        or p_url ~* '^tel:[+0-9().[:space:]-]+$'
        or (p_url ~ '^/[^/\\]' or p_url = '/')
      )
    );
$$;

create or replace function public.linkos_is_safe_attachment_url(p_url text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    p_url is null
    or pg_catalog.btrim(p_url) = ''
    or (
      pg_catalog.char_length(p_url) <= 350000
      and p_url !~ E'[\\x00-\\x1F\\x7F]'
      and (
        p_url ~* '^https?://[^[:space:]\\]+$'
        or p_url ~* '^data:image/(webp|jpeg|jpg|png|gif|bmp);base64,[A-Za-z0-9+/=]+$'
      )
    );
$$;

revoke all on function public.linkos_is_safe_http_url(text) from public;
revoke all on function public.linkos_is_safe_href_url(text) from public;
revoke all on function public.linkos_is_safe_attachment_url(text) from public, anon, authenticated;
grant execute on function public.linkos_is_safe_http_url(text) to anon, authenticated;
grant execute on function public.linkos_is_safe_href_url(text) to anon, authenticated;

-- Prerequisite helpers from unapplied repo migrations (20261211180000 / 20261211210000)
create or replace function public.is_linkos_reserved_handle(p_handle text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select pg_catalog.lower(pg_catalog.btrim(coalesce(p_handle, ''))) = any (array[
    'dashboard', 'login', 'signup', 'onboarding', 'reset-password', 'delete-account',
    'api', 'admin', 'auth', 'settings', 'templates', 'pricing', 'site', 'studio',
    'features', 'about', 'contact', 'support', 'help', 'legal', 'privacy', 'terms',
    'feedback', 'resources', 'announcements', 'assets', 'images', 'websites',
    'products', 'orders', 'customers', 'analytics', 'qr', 'profile', 'queue',
    'notifications', 'robots.txt', 'sitemap.xml', 'favicon.ico', 'www', 'app',
    'mail', 'linkos', 'root'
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

create or replace function public.is_valid_linkos_customer_photo(p_photo text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    p_photo is null
    or pg_catalog.btrim(p_photo) = ''
    or (
      pg_catalog.char_length(p_photo) <= 350000
      and p_photo !~ E'[\\x00-\\x1F\\x7F]'
      and (
        p_photo ~* '^https?://[^[:space:]\\]+$'
        or p_photo ~ '^/[^/\\]'
        or p_photo = '/'
        or p_photo ~* '^data:image/(webp|jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$'
      )
    );
$$;

revoke all on function public.is_linkos_reserved_handle(text) from public;
revoke all on function public.linkos_plan_can_remove_branding(text) from public;
revoke all on function public.is_valid_linkos_customer_photo(text) from public, anon, authenticated;
grant execute on function public.is_linkos_reserved_handle(text) to anon, authenticated;
grant execute on function public.linkos_plan_can_remove_branding(text) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- F-05: Admin RBAC Helpers & Invite Redemption Require Verified Email
-- -----------------------------------------------------------------------------
create or replace function public.is_linkos_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and exists (
      select 1
      from auth.users u
      join public.admins a
        on pg_catalog.lower(a.email) = pg_catalog.lower(coalesce(auth.jwt() ->> 'email', ''))
       and pg_catalog.lower(u.email) = pg_catalog.lower(a.email)
      where u.id = auth.uid()
        and u.email_confirmed_at is not null
        and a.is_active is true
        and a.role in ('owner', 'admin', 'support')
    );
$$;

create or replace function public.is_linkos_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and exists (
      select 1
      from auth.users u
      join public.admins a
        on pg_catalog.lower(a.email) = pg_catalog.lower(coalesce(auth.jwt() ->> 'email', ''))
       and pg_catalog.lower(u.email) = pg_catalog.lower(a.email)
      where u.id = auth.uid()
        and u.email_confirmed_at is not null
        and a.is_active is true
        and a.role in ('owner', 'admin')
    );
$$;

create or replace function public.is_linkos_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and exists (
      select 1
      from auth.users u
      join public.admins a
        on pg_catalog.lower(a.email) = pg_catalog.lower(coalesce(auth.jwt() ->> 'email', ''))
       and pg_catalog.lower(u.email) = pg_catalog.lower(a.email)
      where u.id = auth.uid()
        and u.email_confirmed_at is not null
        and a.is_active is true
        and a.role = 'owner'
    );
$$;

create or replace function public.redeem_linkos_admin_invite()
returns setof public.admins
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
  v_confirmed timestamptz;
  v_invite public.admin_invites%rowtype;
  v_admin public.admins%rowtype;
begin
  if auth.uid() is null then
    return;
  end if;

  select pg_catalog.lower(pg_catalog.btrim(coalesce(u.email, ''))), u.email_confirmed_at
    into v_email, v_confirmed
    from auth.users u
   where u.id = auth.uid();

  if v_email is null or v_email = '' or v_confirmed is null then
    return;
  end if;

  if pg_catalog.lower(coalesce(auth.jwt() ->> 'email', '')) <> v_email then
    return;
  end if;

  select * into v_admin from public.admins
   where pg_catalog.lower(email) = v_email
   limit 1;
  if found then
    if v_admin.is_active is true then return next v_admin; end if;
    return;
  end if;

  select * into v_invite
    from public.admin_invites
   where pg_catalog.lower(email) = v_email
     and status = 'pending'
     and role in ('admin', 'support')
   order by created_at desc
   limit 1
   for update;
  if not found then
    return;
  end if;

  insert into public.admins (email, role, is_active, display_name)
  values (v_email, v_invite.role, true, pg_catalog.split_part(v_email, '@', 1))
  returning * into v_admin;

  update public.admin_invites
     set status = 'accepted', updated_at = now()
   where id = v_invite.id;

  return next v_admin;
end;
$$;

revoke all on function public.is_linkos_staff() from public;
revoke all on function public.is_linkos_manager() from public;
revoke all on function public.is_linkos_owner() from public;
revoke all on function public.redeem_linkos_admin_invite() from public;
grant execute on function public.is_linkos_staff() to authenticated;
grant execute on function public.is_linkos_manager() to authenticated;
grant execute on function public.is_linkos_owner() to authenticated;
grant execute on function public.redeem_linkos_admin_invite() to authenticated;

-- -----------------------------------------------------------------------------
-- F-02: Harden Support Ticket Reply Attachment Validation
-- -----------------------------------------------------------------------------
create or replace function public.guard_linkos_ticket_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old_replies jsonb;
  v_new_replies jsonb;
  v_latest jsonb;
  v_att jsonb;
  i integer;
begin
  if public.is_linkos_manager() then return new; end if;

  if tg_op = 'INSERT' then
    if auth.uid() is null then new.user_id := null; else new.user_id := auth.uid(); end if;
    new.status := 'open';
    new.priority := 'normal';
    new.admin_response := null;
    new.metadata := jsonb_build_object(
      'ticket_id', coalesce(new.metadata ->> 'ticket_id', gen_random_uuid()::text),
      'replies', '[]'::jsonb
    );
    new.created_at := now();
    new.updated_at := now();
    return new;
  end if;

  if public.is_linkos_staff() then
    if tg_op = 'DELETE' then raise exception 'Support staff cannot delete tickets'; end if;
    if new.user_id is distinct from old.user_id
       or new.email is distinct from old.email
       or new.name is distinct from old.name
       or new.subject is distinct from old.subject
       or new.message is distinct from old.message
       or new.category is distinct from old.category
       or new.created_at is distinct from old.created_at
       or (new.metadata ->> 'ticket_id') is distinct from (old.metadata ->> 'ticket_id') then
      raise exception 'Support staff cannot alter ticket identity or original content';
    end if;
    return new;
  end if;

  if auth.uid() is null or old.user_id is distinct from auth.uid() then
    raise exception 'Only the ticket owner or support staff may edit this ticket';
  end if;
  if old.status in ('resolved', 'closed') then
    raise exception 'This ticket is locked';
  end if;
  if new.user_id is distinct from old.user_id
     or new.email is distinct from old.email
     or new.name is distinct from old.name
     or new.subject is distinct from old.subject
     or new.message is distinct from old.message
     or new.category is distinct from old.category
     or new.priority is distinct from old.priority
     or new.admin_response is distinct from old.admin_response
     or new.status not in (old.status, 'open')
     or (new.metadata ->> 'ticket_id') is distinct from (old.metadata ->> 'ticket_id') then
    raise exception 'Ticket fields are restricted';
  end if;

  v_old_replies := coalesce(old.metadata -> 'replies', '[]'::jsonb);
  v_new_replies := coalesce(new.metadata -> 'replies', '[]'::jsonb);
  if jsonb_typeof(v_old_replies) is distinct from 'array'
     or jsonb_typeof(v_new_replies) is distinct from 'array'
     or jsonb_array_length(v_new_replies) <> jsonb_array_length(v_old_replies) + 1 then
    raise exception 'A user may append one reply at a time';
  end if;
  for i in 0..jsonb_array_length(v_old_replies) - 1 loop
    if v_old_replies -> i is distinct from v_new_replies -> i then
      raise exception 'Existing ticket replies cannot be changed';
    end if;
  end loop;

  v_latest := v_new_replies -> jsonb_array_length(v_old_replies);
  if v_latest ->> 'by_role' is distinct from 'user' then
    raise exception 'Only the ticket owner may append user replies';
  end if;

  if jsonb_typeof(v_latest -> 'attachments') = 'array' then
    if jsonb_array_length(v_latest -> 'attachments') > 10 then
      raise exception 'Too many attachments on reply (max 10).' using errcode = 'P0001';
    end if;
    for v_att in select value from jsonb_array_elements(v_latest -> 'attachments') loop
      if v_att ? 'dataUrl' and v_att ->> 'dataUrl' is not null then
        if not public.linkos_is_safe_attachment_url(v_att ->> 'dataUrl') then
          raise exception 'Invalid attachment URL or format.' using errcode = 'P0001';
        end if;
      end if;
    end loop;
  end if;

  return new;
end;
$$;

revoke all on function public.guard_linkos_ticket_fields() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- F-03: Install Missing guard_linkos_website_domain() Trigger + Column Grants
-- -----------------------------------------------------------------------------
create or replace function public.guard_linkos_website_domain()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_is_manager boolean := coalesce(public.is_linkos_manager(), false);
  v_owner_id uuid;
  v_plan text := 'free';
  v_clean text := pg_catalog.lower(pg_catalog.btrim(coalesce(new.domain, '')));
  v_old_domain text := '';
begin
  if tg_op = 'UPDATE' then
    v_old_domain := pg_catalog.lower(pg_catalog.btrim(coalesce(old.domain, '')));
    if not v_is_manager then
      new.website_id := old.website_id;
    end if;
  end if;

  if v_clean = '' or pg_catalog.char_length(v_clean) > 253 then
    raise exception 'Please enter a valid domain name.' using errcode = 'P0001';
  end if;
  if v_clean !~ '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$' then
    raise exception 'Invalid domain format. Enter a bare domain like example.com without https:// or paths.'
      using errcode = 'P0001';
  end if;

  if v_clean ~ '^[0-9.]+$'
     or v_clean = 'localhost'
     or v_clean like '%.localhost'
     or v_clean like '%.local'
     or v_clean = 'linkos-app.pages.dev'
     or v_clean like '%.pages.dev'
     or v_clean = 'linkos.app'
     or v_clean like '%.linkos.app'
     or v_clean = 'linkos.in'
     or v_clean like '%.linkos.in' then
    raise exception 'Platform and local domains cannot be connected as custom domains.'
      using errcode = 'P0001';
  end if;

  new.domain := v_clean;

  select w.owner_id into v_owner_id
    from public.websites w
   where w.id = new.website_id
   limit 1;

  if v_owner_id is null then
    raise exception 'Target website not found.' using errcode = 'P0001';
  end if;

  if not v_is_manager and v_owner_id is distinct from auth.uid() then
    raise exception 'You do not have permission to attach a domain to this website.'
      using errcode = '42501';
  end if;

  if not v_is_manager then
    v_plan := public.linkos_resolve_user_plan(v_owner_id::text);
    if not public.linkos_plan_allows_feature(v_plan, 'custom domain') then
      raise exception 'Connecting a custom domain requires an eligible paid plan.'
        using errcode = 'P0001';
    end if;
  end if;

  if exists (
    select 1 from public.website_domains d
     where pg_catalog.lower(pg_catalog.btrim(coalesce(d.domain, ''))) = v_clean
       and d.id is distinct from new.id
  ) then
    raise exception 'This domain is already connected to another website.'
      using errcode = '23505';
  end if;

  if not v_is_manager then
    if tg_op = 'INSERT' or v_clean is distinct from v_old_domain then
      new.status := 'pending';
      new.verified := false;
    else
      new.status := old.status;
      new.verified := old.verified;
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.guard_linkos_website_domain() from public, anon, authenticated;

drop trigger if exists guard_linkos_website_domain_trg on public.website_domains;
create trigger guard_linkos_website_domain_trg
  before insert or update on public.website_domains
  for each row execute function public.guard_linkos_website_domain();

revoke insert, update on public.website_domains from anon, authenticated;
grant insert (website_id, domain) on public.website_domains to authenticated;
grant update (domain) on public.website_domains to authenticated;

-- -----------------------------------------------------------------------------
-- F-04: Harden Queue Token Assignment & Server-Side Order/Queue Pricing Bounds
-- -----------------------------------------------------------------------------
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
  v_today_start timestamptz := pg_catalog.date_trunc('day', now());
  v_max_token integer := 0;
  v_owner_id text;
  v_plan text := 'free';
  v_allow_discount boolean := false;
  v_prod_price numeric;
  v_prod_offer numeric;
  v_prod_pct numeric;
begin
  new.customer_name := pg_catalog.left(pg_catalog.btrim(coalesce(new.customer_name, '')), 100);
  if new.customer_name = '' then
    raise exception 'Customer name is required.' using errcode = 'P0001';
  end if;

  new.customer_phone := pg_catalog.left(pg_catalog.btrim(coalesce(new.customer_phone, '')), 30);
  new.service_name := pg_catalog.left(pg_catalog.btrim(coalesce(new.service_name, 'Service')), 120);
  new.service_minutes := greatest(1, least(coalesce(new.service_minutes, 15), 480));

  -- Reject NaN, Infinity, negative, or absurd service prices (PostgreSQL treats NaN = NaN as true)
  if new.service_price is not null then
    if new.service_price = 'NaN'::numeric
       or new.service_price = 'Infinity'::numeric
       or new.service_price = '-Infinity'::numeric
       or new.service_price < 0
       or new.service_price > 10000000 then
      raise exception 'Invalid service price.' using errcode = 'P0001';
    end if;
  else
    new.service_price := 0;
  end if;

  -- Recalculate service_price from authoritative catalog row when matched
  select p.price, p.offer_price, p.discount_pct
    into v_prod_price, v_prod_offer, v_prod_pct
    from public.products p
   where p.profile_id = new.profile_id
     and pg_catalog.lower(pg_catalog.btrim(p.name)) = pg_catalog.lower(new.service_name)
   limit 1;

  if found and v_prod_price is not null then
    select pr.user_id into v_owner_id from public.profiles pr where pr.id = new.profile_id limit 1;
    if v_owner_id is null then
      select w.owner_id::text into v_owner_id from public.websites w where w.id::text = new.profile_id limit 1;
    end if;
    if v_owner_id is not null then
      v_plan := public.linkos_resolve_user_plan(v_owner_id);
      v_allow_discount :=
        public.linkos_plan_allows_feature(v_plan, 'discount')
        or public.linkos_plan_allows_feature(v_plan, 'offer');
    end if;
    new.service_price := greatest(0, v_prod_price);
    if v_allow_discount then
      if v_prod_offer is not null and v_prod_offer > 0 and v_prod_offer < v_prod_price then
        new.service_price := v_prod_offer;
      elsif v_prod_pct is not null and v_prod_pct > 0 and v_prod_pct < 100 then
        new.service_price := pg_catalog.round(v_prod_price * (1 - v_prod_pct / 100.0), 2);
      end if;
    end if;
  end if;

  if not public.is_valid_linkos_customer_photo(new.customer_photo) then
    raise exception 'Invalid customer photo format or size.' using errcode = 'P0001';
  end if;

  -- Serialize daily token assignment per storefront
  perform pg_advisory_xact_lock(pg_catalog.hashtext('linkos_queue:' || coalesce(new.profile_id, '')));

  select coalesce(max(q.token), 0)
    into v_max_token
    from public.queue_entries q
   where q.profile_id = new.profile_id
     and q.created_at >= v_today_start;

  if not v_is_owner_or_staff then
    -- Always assign sequentially server-side; prevents queue poisoning & integer overflow
    if v_max_token >= 2147483000 then
      raise exception 'Daily queue limit reached.' using errcode = 'P0001';
    end if;
    new.token := v_max_token + 1;
    new.status := 'waiting';
    new.created_at := now();
    new.updated_at := now();
  else
    if new.token is null or new.token <= 0 or new.token > 2147483000 then
      new.token := v_max_token + 1;
    end if;
    if coalesce(new.status, '') not in ('waiting', 'serving', 'done', 'skipped') then
      new.status := 'waiting';
    end if;
    new.updated_at := coalesce(new.updated_at, now());
  end if;

  return new;
end;
$$;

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
  v_owner_id text;
  v_plan text := 'free';
  v_allow_discount boolean := false;
  v_item jsonb;
  v_rebuilt_items jsonb := '[]'::jsonb;
  v_calc_total numeric := 0;
  v_matched_any boolean := false;
  v_qty integer;
  v_pid text;
  v_prod_price numeric;
  v_prod_offer numeric;
  v_prod_pct numeric;
  v_unit_price numeric;
begin
  new.customer_name := pg_catalog.left(pg_catalog.btrim(coalesce(new.customer_name, '')), 100);
  if new.customer_name = '' then
    raise exception 'Customer name is required.' using errcode = 'P0001';
  end if;

  new.customer_phone := pg_catalog.left(pg_catalog.btrim(coalesce(new.customer_phone, '')), 30);
  new.product_name := pg_catalog.left(pg_catalog.btrim(coalesce(new.product_name, 'Order')), 160);

  if new.total_amount is not null then
    if new.total_amount = 'NaN'::numeric
       or new.total_amount = 'Infinity'::numeric
       or new.total_amount = '-Infinity'::numeric
       or new.total_amount < 0
       or new.total_amount > 100000000 then
      raise exception 'Invalid order amount.' using errcode = 'P0001';
    end if;
  else
    new.total_amount := 0;
  end if;

  if new.total is not null then
    if new.total = 'NaN'::numeric
       or new.total = 'Infinity'::numeric
       or new.total = '-Infinity'::numeric
       or new.total < 0
       or new.total > 100000000 then
      raise exception 'Invalid order total.' using errcode = 'P0001';
    end if;
  end if;

  -- Recalculate order total server-side from catalog rows when items reference products
  if new.items is not null and jsonb_typeof(new.items) = 'array' then
    if jsonb_array_length(new.items) > 100 then
      raise exception 'Too many items in order.' using errcode = 'P0001';
    end if;

    select pr.user_id into v_owner_id from public.profiles pr where pr.id = new.profile_id limit 1;
    if v_owner_id is null then
      select w.owner_id::text into v_owner_id from public.websites w where w.id::text = new.profile_id limit 1;
    end if;
    if v_owner_id is not null then
      v_plan := public.linkos_resolve_user_plan(v_owner_id);
      v_allow_discount :=
        public.linkos_plan_allows_feature(v_plan, 'discount')
        or public.linkos_plan_allows_feature(v_plan, 'offer');
    end if;

    for v_item in select value from jsonb_array_elements(new.items) loop
      v_pid := nullif(pg_catalog.btrim(coalesce(v_item ->> 'productId', '')), '');
      v_qty := 1;
      if coalesce(v_item ->> 'quantity', '') ~ '^[0-9]{1,4}$' then
        v_qty := greatest(1, least((v_item ->> 'quantity')::integer, 999));
      end if;

      if v_pid is not null then
        select p.price, p.offer_price, p.discount_pct
          into v_prod_price, v_prod_offer, v_prod_pct
          from public.products p
         where p.id = v_pid
           and p.profile_id = new.profile_id
         limit 1;

        if found and v_prod_price is not null then
          v_matched_any := true;
          v_unit_price := greatest(0, v_prod_price);
          if v_allow_discount then
            if v_prod_offer is not null and v_prod_offer > 0 and v_prod_offer < v_prod_price then
              v_unit_price := v_prod_offer;
            elsif v_prod_pct is not null and v_prod_pct > 0 and v_prod_pct < 100 then
              v_unit_price := pg_catalog.round(v_prod_price * (1 - v_prod_pct / 100.0), 2);
            end if;
          end if;
          v_calc_total := v_calc_total + (v_unit_price * v_qty);
          v_item := jsonb_set(v_item, '{price}', to_jsonb(v_unit_price), true);
          v_item := jsonb_set(v_item, '{quantity}', to_jsonb(v_qty), true);
        end if;
      end if;

      v_rebuilt_items := v_rebuilt_items || jsonb_build_array(v_item);
    end loop;

    if v_matched_any then
      new.items := v_rebuilt_items;
      new.total_amount := pg_catalog.round(v_calc_total, 2);
      if new.total is not null then
        new.total := new.total_amount;
      end if;
    end if;
  end if;

  if not public.is_valid_linkos_customer_photo(new.customer_photo) then
    raise exception 'Invalid customer photo format or size.' using errcode = 'P0001';
  end if;

  if not v_is_owner_or_staff then
    new.status := 'pending';
    new.token := null;
    new.created_at := now();
  else
    if coalesce(new.status, '') not in ('pending', 'confirmed', 'completed', 'cancelled') then
      new.status := 'pending';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.guard_linkos_public_queue_insert() from public, anon, authenticated;
revoke all on function public.guard_linkos_public_order_insert() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- F-14: Scope linkos_resolve_user_plan(text) to Prevent Private User Plan Probing
-- -----------------------------------------------------------------------------
create or replace function public.linkos_resolve_user_plan(p_user_id text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid text := pg_catalog.btrim(coalesce(p_user_id, ''));
  v_raw text;
  v_expires_at timestamptz;
  v_grace_until timestamptz;
  v_effective_grace timestamptz;
  v_allowed boolean := false;
begin
  if v_uid = '' then
    return 'free';
  end if;

  -- Allow internal/service execution, trusted plan-sync context, self-lookup, managers,
  -- or users with published/live storefronts (never use current_user in SECURITY DEFINER).
  if session_user in ('postgres', 'supabase_admin', 'service_role')
     or coalesce(auth.jwt() ->> 'role', '') = 'service_role'
     or pg_catalog.current_setting('app.linkos_plan_sync', true) = 'on'
     or (auth.uid() is not null and auth.uid()::text = v_uid)
     or public.is_linkos_manager()
     or exists (
       select 1 from public.profiles p
        where p.user_id = v_uid
          and p.is_published is true
          and coalesce(p.is_suspended, false) is false
     )
     or exists (
       select 1 from public.websites w
        where w.owner_id::text = v_uid
          and w.status = 'live'
          and coalesce(w.is_suspended, false) is false
          and coalesce(w.plan_paused, false) is false
     ) then
    v_allowed := true;
  end if;

  if not v_allowed then
    return 'free';
  end if;

  select
    pg_catalog.lower(pg_catalog.btrim(coalesce(plan, 'free'))),
    plan_expires_at,
    plan_grace_until
    into v_raw, v_expires_at, v_grace_until
    from public.profiles
   where user_id = v_uid
   order by updated_at desc nulls last
   limit 1;

  if v_raw in ('pro', 'business', 'enterprise') then
    v_raw := 'pro';
  elsif v_raw in ('starter', 'plus') then
    v_raw := 'starter';
  else
    return 'free';
  end if;

  if v_expires_at is not null then
    v_effective_grace := coalesce(v_grace_until, v_expires_at + interval '3 days');
    if now() >= v_effective_grace then
      return 'free';
    end if;
  end if;

  return v_raw;
end;
$$;

-- -----------------------------------------------------------------------------
-- F-08 + F-01: Restore Dropped Hardening Checks in Profiles/Websites Triggers & Views
-- -----------------------------------------------------------------------------
create or replace function public.guard_linkos_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan text;
  v_clean_username text;
  v_old_username text := '';
  v_old_template text := null;
  v_tpl_is_pro boolean := false;
  v_tpl_name text := '';
begin
  if public.is_linkos_manager() or current_setting('app.linkos_plan_sync', true) = 'on' then
    return new;
  end if;
  if auth.uid() is null then
    raise exception 'A signed-in LinkOS account is required';
  end if;

  if tg_op = 'INSERT' then
    new.user_id := auth.uid()::text;
    new.role := 'user';
    new.plan := 'free';
    new.plan_started_at := null;
    new.plan_expires_at := null;
    new.plan_grace_until := null;
    new.plan_status := 'active';
    new.previous_plan := null;
    new.plan_billing_cycle := null;
    new.verified := false;
    new.is_suspended := false;
  else
    new.id := old.id;
    new.user_id := old.user_id;
    new.role := old.role;
    new.plan := old.plan;
    new.plan_started_at := old.plan_started_at;
    new.plan_expires_at := old.plan_expires_at;
    new.plan_grace_until := old.plan_grace_until;
    new.plan_status := old.plan_status;
    new.previous_plan := old.previous_plan;
    new.plan_billing_cycle := old.plan_billing_cycle;
    new.verified := old.verified;
    new.is_suspended := old.is_suspended;
    new.created_at := old.created_at;
    v_old_username := pg_catalog.lower(pg_catalog.btrim(coalesce(old.username, '')));
    v_old_template := nullif(pg_catalog.btrim(coalesce(old.template_id, '')), '');
  end if;

  -- URL safety checks (F-01 defense-in-depth)
  if not public.linkos_is_safe_http_url(new.google_maps_url)
     or not public.linkos_is_safe_http_url(new.website) then
    raise exception 'Links must use http:// or https://.' using errcode = 'P0001';
  end if;
  if new.instagram is not null and new.instagram ~* '^[a-z][a-z0-9+.-]*:'
     and not public.linkos_is_safe_http_url(new.instagram) then
    raise exception 'Instagram link must use http:// or https://.' using errcode = 'P0001';
  end if;
  if new.facebook is not null and new.facebook ~* '^[a-z][a-z0-9+.-]*:'
     and not public.linkos_is_safe_http_url(new.facebook) then
    raise exception 'Facebook link must use http:// or https://.' using errcode = 'P0001';
  end if;
  if new.youtube is not null and new.youtube ~* '^[a-z][a-z0-9+.-]*:'
     and not public.linkos_is_safe_http_url(new.youtube) then
    raise exception 'YouTube link must use http:// or https://.' using errcode = 'P0001';
  end if;

  v_plan := public.linkos_resolve_user_plan(new.user_id);

  -- Restored username format, reserved handle, custom-domain gate & cross-table uniqueness
  v_clean_username := pg_catalog.lower(pg_catalog.btrim(coalesce(new.username, '')));
  if v_clean_username <> '' and (tg_op = 'INSERT' or v_clean_username is distinct from v_old_username) then
    if pg_catalog.char_length(v_clean_username) < 4 or pg_catalog.char_length(v_clean_username) > 30 then
      raise exception 'Page address must be between 4 and 30 characters.' using errcode = 'P0001';
    end if;
    if v_clean_username !~ '^[a-z0-9_-]+$' then
      raise exception 'Page address can only contain lowercase letters, numbers, hyphens, and underscores.' using errcode = 'P0001';
    end if;
    if public.is_linkos_reserved_handle(v_clean_username) then
      raise exception 'This page address is reserved. Please choose another one.' using errcode = 'P0001';
    end if;
    if tg_op = 'UPDATE' and v_old_username <> '' then
      if not public.linkos_plan_allows_feature(v_plan, 'custom domain') then
        raise exception 'Customizing your page address requires the Starter or Pro plan.' using errcode = 'P0001';
      end if;
    end if;
    if exists (
      select 1 from public.profiles p
       where pg_catalog.lower(pg_catalog.btrim(coalesce(p.username, ''))) = v_clean_username
         and p.id is distinct from new.id
    ) or exists (
      select 1 from public.websites w
       where pg_catalog.lower(pg_catalog.btrim(coalesce(w.slug, ''))) = v_clean_username
         and w.owner_id::text is distinct from new.user_id
    ) or exists (
      select 1 from public.user_profiles up
       where pg_catalog.lower(pg_catalog.btrim(coalesce(up.username, ''))) = v_clean_username
         and up.user_id::text is distinct from new.user_id
    ) then
      raise exception 'This page address is already taken. Please choose another one.' using errcode = '23505';
    end if;
    new.username := v_clean_username;
  end if;

  -- Restored Pro template lock & branding removal lock on profiles
  if nullif(pg_catalog.btrim(coalesce(new.template_id, '')), '') is not null and (
    tg_op = 'INSERT'
    or nullif(pg_catalog.btrim(coalesce(new.template_id, '')), '') is distinct from v_old_template
  ) then
    select coalesce(t.is_pro, false), coalesce(t.name, new.template_id)
      into v_tpl_is_pro, v_tpl_name
      from public.templates t
     where t.id = new.template_id
     limit 1;
    if v_tpl_is_pro and not public.linkos_plan_allows_feature(v_plan, 'premium template') then
      raise exception 'The % template requires the Starter or Pro plan.', v_tpl_name using errcode = 'P0001';
    end if;
  end if;

  -- Note: public.profiles has no show_branding column on live DB; website branding
  -- is enforced in enforce_website_plan_limits() and public.public_websites view.

  -- Non-destructive feature gates (preserves saved Pro data across expiry)
  if not public.linkos_public_feature(v_plan, 'gallery') then
    new.gallery := case when tg_op = 'UPDATE' then old.gallery else '[]'::jsonb end;
  end if;
  if not public.linkos_public_feature(v_plan, 'review') then
    new.reviews := case when tg_op = 'UPDATE' then old.reviews else '[]'::jsonb end;
  end if;
  if not public.linkos_public_feature(v_plan, 'social') then
    new.social_links := case when tg_op = 'UPDATE' then old.social_links else '[]'::jsonb end;
    new.instagram := case when tg_op = 'UPDATE' then old.instagram else null end;
    new.facebook := case when tg_op = 'UPDATE' then old.facebook else null end;
    new.youtube := case when tg_op = 'UPDATE' then old.youtube else null end;
    new.twitter := case when tg_op = 'UPDATE' then old.twitter else null end;
    new.custom_links := case when tg_op = 'UPDATE' then old.custom_links else '[]'::jsonb end;
  end if;
  if not public.linkos_public_feature(v_plan, 'whatsapp')
     and not public.linkos_public_feature(v_plan, 'booking') then
    new.whatsapp := case when tg_op = 'UPDATE' then old.whatsapp else null end;
    new.whatsapp_message := case when tg_op = 'UPDATE' then old.whatsapp_message else null end;
    new.whatsapp_enabled := case when tg_op = 'UPDATE' then old.whatsapp_enabled else false end;
    new.queue_enabled := case when tg_op = 'UPDATE' then old.queue_enabled else false end;
    if tg_op = 'INSERT' and jsonb_typeof(new.quick_actions) = 'array' then
      new.quick_actions := (
        select coalesce(jsonb_agg(item), '[]'::jsonb)
          from jsonb_array_elements(new.quick_actions) item
         where pg_catalog.lower(pg_catalog.btrim(item #>> '{}')) not in ('whatsapp', 'booking', 'book now')
      );
    elsif tg_op = 'UPDATE' then
      new.quick_actions := old.quick_actions;
    end if;
  end if;

  return new;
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
  v_live_count integer := 0;
  v_template_is_pro boolean := false;
  v_clean_slug text;
  v_old_slug text := '';
  v_clean_template text;
  v_old_template text := null;
  v_clean_name text;
begin
  if public.is_linkos_manager() or current_setting('app.linkos_plan_sync', true) = 'on' then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    new.owner_id := old.owner_id;
    new.created_at := old.created_at;
    v_old_slug := pg_catalog.lower(pg_catalog.btrim(coalesce(old.slug, '')));
    v_old_template := nullif(pg_catalog.btrim(coalesce(old.template_id, '')), '');
  end if;

  v_clean_name := pg_catalog.btrim(coalesce(new.name, ''));
  if v_clean_name = '' then v_clean_name := 'My Website'; end if;
  new.name := pg_catalog.left(v_clean_name, 120);

  if coalesce(new.status, '') not in ('draft', 'live') then
    new.status := 'draft';
  end if;

  v_clean_slug := pg_catalog.lower(pg_catalog.btrim(coalesce(new.slug, '')));
  if pg_catalog.char_length(v_clean_slug) < 4 or pg_catalog.char_length(v_clean_slug) > 60 then
    raise exception 'Page address must be between 4 and 60 characters.' using errcode = 'P0001';
  end if;
  if v_clean_slug !~ '^[a-z0-9-]+$' then
    raise exception 'Page address can only contain lowercase letters, numbers, and hyphens.' using errcode = 'P0001';
  end if;
  if public.is_linkos_reserved_handle(v_clean_slug) then
    raise exception 'This page address is reserved. Please choose another one.' using errcode = 'P0001';
  end if;
  new.slug := v_clean_slug;

  if tg_op = 'INSERT' or v_clean_slug is distinct from v_old_slug then
    if exists (
      select 1 from public.websites w
       where pg_catalog.lower(pg_catalog.btrim(coalesce(w.slug, ''))) = v_clean_slug
         and w.id is distinct from new.id
    ) or exists (
      select 1 from public.profiles p
       where pg_catalog.lower(pg_catalog.btrim(coalesce(p.username, ''))) = v_clean_slug
         and p.user_id is distinct from new.owner_id::text
    ) or exists (
      select 1 from public.user_profiles up
       where pg_catalog.lower(pg_catalog.btrim(coalesce(up.username, ''))) = v_clean_slug
         and up.user_id::text is distinct from new.owner_id::text
    ) then
      raise exception 'This page address is already taken. Please choose another one.' using errcode = '23505';
    end if;
  end if;

  v_clean_template := nullif(pg_catalog.btrim(coalesce(new.template_id, '')), '');
  if v_clean_template is not null and (tg_op = 'INSERT' or v_clean_template is distinct from v_old_template) then
    if exists (
      select 1 from public.websites w
       where w.owner_id = new.owner_id
         and w.template_id = v_clean_template
         and w.id is distinct from new.id
    ) then
      raise exception 'You already created a website using this template. Please delete that website first before creating a new one.'
        using errcode = 'P0001';
    end if;
  end if;

  v_plan := public.linkos_resolve_user_plan(new.owner_id::text);
  v_website_limit := public.linkos_plan_website_limit(v_plan);

  if tg_op = 'INSERT' and v_website_limit is not null then
    select count(*) into v_existing_count
      from public.websites
     where owner_id = new.owner_id;
    if v_existing_count >= v_website_limit then
      raise exception 'Plan limit reached: your % plan includes up to % website(s). Upgrade to create more.', v_plan, v_website_limit
        using errcode = 'P0001';
    end if;
  end if;

  if tg_op = 'UPDATE' and new.status = 'live' then
    if coalesce(old.plan_paused, false) is true then
      raise exception 'This website is paused because your % plan allows % live website(s). Swap your active site or upgrade to publish it.', v_plan, coalesce(v_website_limit, 0)
        using errcode = 'P0001';
    end if;
    if old.status is distinct from 'live' and v_website_limit is not null then
      select count(*) into v_live_count
        from public.websites
       where owner_id = new.owner_id
         and id <> new.id
         and status = 'live'
         and coalesce(is_suspended, false) is false
         and coalesce(plan_paused, false) is false;
      if v_live_count >= v_website_limit then
        raise exception 'Live website limit reached: your % plan allows % live website(s). Swap your active site or upgrade to publish more.', v_plan, v_website_limit
          using errcode = 'P0001';
      end if;
    end if;
  end if;

  if tg_op = 'INSERT' or (tg_op = 'UPDATE' and new.template_id is distinct from old.template_id) then
    if v_clean_template is not null then
      select coalesce(is_pro, false) into v_template_is_pro
        from public.templates
       where id = v_clean_template
       limit 1;
      if coalesce(v_template_is_pro, false)
         and not public.linkos_plan_allows_feature(v_plan, 'premium template') then
        raise exception 'Premium templates require a Starter or Pro plan.' using errcode = 'P0001';
      end if;
    end if;
  end if;

  if tg_op = 'UPDATE' and new.slug is distinct from old.slug then
    if not public.linkos_plan_allows_feature(v_plan, 'custom domain') then
      raise exception 'Custom page URLs require a Starter or Pro plan.' using errcode = 'P0001';
    end if;
  end if;

  -- URL validation inside website content snapshot (F-01 defense-in-depth)
  if new.content is not null and jsonb_typeof(new.content) = 'object' then
    if new.content ? 'google_maps_url' and not public.linkos_is_safe_http_url(new.content ->> 'google_maps_url') then
      raise exception 'google_maps_url must use http:// or https://.' using errcode = 'P0001';
    end if;
    if new.content ? 'website' and not public.linkos_is_safe_http_url(new.content ->> 'website') then
      raise exception 'website URL must use http:// or https://.' using errcode = 'P0001';
    end if;
    if not public.linkos_plan_can_remove_branding(v_plan) then
      new.content := jsonb_set(new.content, '{show_branding}', 'true'::jsonb, true);
    end if;
    new.content := jsonb_set(new.content, '{plan}', to_jsonb(v_plan), true);
  end if;

  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.guard_linkos_profile_fields() from public, anon, authenticated;
revoke all on function public.enforce_website_plan_limits() from public, anon, authenticated;

-- Restore show_branding forcing inside public_websites view
create or replace view public.public_websites
with (security_invoker = true, security_barrier = true)
as
select
  w.id,
  w.template_id,
  w.name,
  w.slug,
  w.status,
  jsonb_set(
    (
      case
        when public.linkos_public_feature(public.linkos_resolve_user_plan(w.owner_id::text), 'gallery')
          then coalesce(w.content, '{}'::jsonb)
        else coalesce(w.content, '{}'::jsonb) - 'gallery'
      end
      - 'id' - 'user_id' - 'owner_id' - 'owner_email' - 'role' - 'is_suspended' - 'is_published'
      || jsonb_build_object('plan', public.linkos_resolve_user_plan(w.owner_id::text))
    ),
    '{show_branding}',
    case
      when public.linkos_plan_can_remove_branding(public.linkos_resolve_user_plan(w.owner_id::text))
        then coalesce(w.content -> 'show_branding', 'true'::jsonb)
      else 'true'::jsonb
    end,
    true
  ) as content,
  w.created_at,
  w.updated_at
from public.websites w
where w.status = 'live'
  and coalesce(w.is_suspended, false) is false
  and coalesce(w.plan_paused, false) is false
  and not exists (
    select 1 from public.profiles p
    where p.user_id = w.owner_id::text and p.is_suspended is true
  );

grant select on public.public_websites to anon, authenticated;

-- -----------------------------------------------------------------------------
-- F-09: Safe Non-Breaking Column-Level Privileges (defense-in-depth alongside triggers)
-- -----------------------------------------------------------------------------
do $$
declare
  v_cols text;
begin
  -- public.profiles: block direct INSERT/UPDATE on role, plan lifecycle, created_at
  -- (verified & is_suspended remain trigger/RLS guarded because Admin UI toggles them directly)
  select pg_catalog.string_agg(pg_catalog.format('%I', column_name), ', ')
    into v_cols
    from information_schema.columns
   where table_schema = 'public'
     and table_name = 'profiles'
     and column_name not in (
       'role', 'plan', 'plan_started_at', 'plan_expires_at',
       'plan_grace_until', 'plan_status', 'previous_plan',
       'plan_billing_cycle', 'created_at'
     );
  if v_cols is not null then
    execute 'revoke insert, update on public.profiles from anon, authenticated';
    execute pg_catalog.format('grant insert (%s), update (%s) on public.profiles to authenticated', v_cols, v_cols);
  end if;

  -- public.user_profiles: block direct INSERT/UPDATE on role, created_at
  select pg_catalog.string_agg(pg_catalog.format('%I', column_name), ', ')
    into v_cols
    from information_schema.columns
   where table_schema = 'public'
     and table_name = 'user_profiles'
     and column_name not in ('role', 'created_at');
  if v_cols is not null then
    execute 'revoke insert, update on public.user_profiles from anon, authenticated';
    execute pg_catalog.format('grant insert (%s), update (%s) on public.user_profiles to authenticated', v_cols, v_cols);
  end if;

  -- public.websites: block direct INSERT/UPDATE on plan-pause & audit metadata columns
  select pg_catalog.string_agg(pg_catalog.format('%I', column_name), ', ')
    into v_cols
    from information_schema.columns
   where table_schema = 'public'
     and table_name = 'websites'
     and column_name not in (
       'plan_paused', 'plan_paused_at', 'plan_paused_reason',
       'was_live_before_pause', 'suspended_at', 'suspended_by', 'created_at'
     );
  if v_cols is not null then
    execute 'revoke insert, update on public.websites from anon, authenticated';
    execute pg_catalog.format('grant insert (%s), update (%s) on public.websites to authenticated', v_cols, v_cols);
  end if;
end
$$;

-- -----------------------------------------------------------------------------
-- F-10: Enforce Analytics Plan Gate on Website Analytics Reads
-- -----------------------------------------------------------------------------
drop policy if exists analytics_website_owner_read on public.analytics_events;
create policy analytics_website_owner_read on public.analytics_events
for select to authenticated
using (
  exists (
    select 1
    from public.websites w
    where w.id::text = analytics_events.profile_id
      and w.owner_id = auth.uid()
      and public.linkos_public_feature(public.linkos_resolve_user_plan(w.owner_id::text), 'analytics')
  )
);

-- -----------------------------------------------------------------------------
-- F-11: Restore auth.users Deletion Inside purge_expired_account_deletions()
-- -----------------------------------------------------------------------------
create or replace function public.purge_expired_account_deletions()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_req record;
  v_profile_ids text[];
  v_website_ids text[];
  v_owner_ids text[];
  v_purged integer := 0;
begin
  if session_user not in ('postgres', 'supabase_admin', 'service_role')
     and coalesce(auth.jwt() ->> 'role', '') <> 'service_role'
     and not public.is_linkos_manager() then
    raise exception 'Admin or service role required to run permanent data purge.' using errcode = '42501';
  end if;

  for v_req in
    select id, user_id
      from public.account_deletion_requests
     where status = 'pending'
       and scheduled_purge_at <= now()
     for update skip locked
  loop
    select coalesce(pg_catalog.array_agg(id), '{}'::text[])
      into v_profile_ids
      from public.profiles
     where user_id = v_req.user_id;

    select coalesce(pg_catalog.array_agg(id::text), '{}'::text[])
      into v_website_ids
      from public.websites
     where owner_id::text = v_req.user_id;

    v_owner_ids := v_profile_ids || v_website_ids;

    if coalesce(pg_catalog.array_length(v_owner_ids, 1), 0) > 0 then
      delete from public.products where profile_id = any(v_owner_ids);
      delete from public.links where profile_id = any(v_owner_ids);
      delete from public.orders where profile_id = any(v_owner_ids);
      delete from public.customers where profile_id = any(v_owner_ids);
      delete from public.analytics_events where profile_id = any(v_owner_ids);
      delete from public.queue_entries where profile_id = any(v_owner_ids);
    end if;

    delete from public.websites where owner_id::text = v_req.user_id;
    if pg_catalog.to_regclass('public.user_notifications') is not null then
      delete from public.user_notifications where recipient_id::text = v_req.user_id;
    end if;
    if pg_catalog.to_regclass('public.support_tickets') is not null then
      delete from public.support_tickets where user_id::text = v_req.user_id;
    end if;
    if pg_catalog.to_regclass('public.feedback') is not null then
      delete from public.feedback where user_id::text = v_req.user_id;
    end if;
    if pg_catalog.to_regclass('public.saved_templates') is not null then
      delete from public.saved_templates where user_id::text = v_req.user_id;
    end if;
    if pg_catalog.to_regclass('public.needle_chats') is not null then
      delete from public.needle_chats where user_id::text = v_req.user_id;
    end if;
    delete from public.profiles where user_id::text = v_req.user_id;
    delete from public.user_profiles where user_id::text = v_req.user_id;

    update public.account_deletion_requests
       set status = 'completed', completed_at = now(), updated_at = now()
     where id = v_req.id;

    if v_req.user_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      delete from auth.users where id = v_req.user_id::uuid;
    end if;

    v_purged := v_purged + 1;
  end loop;

  return v_purged;
end;
$$;

-- -----------------------------------------------------------------------------
-- F-15: Tighten Unnecessary Client EXECUTE Grants on Trigger/Internal Functions
-- -----------------------------------------------------------------------------
revoke all on function public.purge_expired_account_deletions() from public, anon, authenticated;
grant execute on function public.purge_expired_account_deletions() to service_role;

revoke all on function public.notify_linkos_order_owner() from public, anon, authenticated;
revoke all on function public.notify_linkos_queue_owner() from public, anon, authenticated;
revoke all on function public.enforce_linkos_feedback_private_insert() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- F-16: Pin search_path = '' on Remaining SECURITY DEFINER Functions
-- -----------------------------------------------------------------------------
create or replace function public.guard_linkos_about_team_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.name := pg_catalog.left(pg_catalog.btrim(coalesce(new.name, '')), 80);
  if new.name = '' then
    raise exception 'Team member name is required.';
  end if;

  new.role := pg_catalog.left(pg_catalog.btrim(coalesce(new.role, '')), 80);
  if new.role = '' then
    raise exception 'Team member role is required.';
  end if;

  new.focus := pg_catalog.left(pg_catalog.btrim(coalesce(new.focus, '')), 120);
  new.bio := pg_catalog.left(pg_catalog.btrim(coalesce(new.bio, '')), 400);

  if new.founder_quote is not null then
    new.founder_quote := nullif(pg_catalog.left(pg_catalog.btrim(new.founder_quote), 420), '');
  end if;

  if new.image_url is not null then
    new.image_url := nullif(pg_catalog.btrim(new.image_url), '');
    if new.image_url is not null and new.image_url !~* '^https://[^[:space:]]+$' then
      raise exception 'Team member image_url must be a valid HTTPS URL.';
    end if;
  end if;

  new.is_public := coalesce(new.is_public, true);
  new.is_founder := coalesce(new.is_founder, false);
  new.sort_order := greatest(0, least(9999, coalesce(new.sort_order, 0)));
  new.updated_at := now();

  return new;
end;
$$;

create or replace function public.guard_linkos_new_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_allow_signups boolean := true;
  v_closed_msg text := 'New account registrations are temporarily paused. Existing users can still sign in.';
  v_email text := pg_catalog.lower(pg_catalog.btrim(coalesce(new.email, '')));
  v_is_invited_staff boolean := false;
begin
  select
    coalesce(s.allow_new_signups, true),
    coalesce(nullif(pg_catalog.btrim(s.signups_closed_message), ''), v_closed_msg)
    into v_allow_signups, v_closed_msg
    from public.system_settings s
   where s.id = 'global'
   limit 1;

  if v_allow_signups is false then
    if v_email <> '' then
      select (
        exists (
          select 1 from public.admins a
           where pg_catalog.lower(pg_catalog.btrim(coalesce(a.email, ''))) = v_email
             and coalesce(a.is_active, true) is true
        )
        or exists (
          select 1 from public.admin_invites i
           where pg_catalog.lower(pg_catalog.btrim(coalesce(i.email, ''))) = v_email
             and pg_catalog.lower(coalesce(i.status, 'pending')) = 'pending'
        )
      ) into v_is_invited_staff;
    end if;

    if not v_is_invited_staff then
      raise exception '%', v_closed_msg using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.guard_linkos_about_team_member() from public, anon, authenticated;
revoke all on function public.guard_linkos_new_signup() from public, anon, authenticated;

commit;
