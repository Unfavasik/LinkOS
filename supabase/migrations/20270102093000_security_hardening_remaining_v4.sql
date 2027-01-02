-- Remaining Security Hardening v4 migration:
-- 1. Strict server-side order pricing & quantity validation in guard_linkos_public_order_insert().
-- 2. Add webhook_events table for replay-proof webhook idempotency (RLS enabled, no public policies).
-- 3. Record storage bucket file_size_limit & allowed_mime_types idempotently in SQL migrations.
--
-- Rollback:
--   DROP TABLE IF EXISTS public.webhook_events;
--   (Restore prior guard_linkos_public_order_insert from 20261222120000_security_audit_hardening_f01_f16.sql if needed.)

begin;

-- 1. Strict server-side order pricing & quantity validation
create or replace function public.guard_linkos_public_order_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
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
  v_qty_raw text;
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
      v_qty_raw := nullif(pg_catalog.btrim(coalesce(v_item ->> 'quantity', '')), '');

      if v_qty_raw is null then
        v_qty := 1;
      elsif v_qty_raw ~ '^[0-9]{1,3}$' and v_qty_raw::integer >= 1 then
        v_qty := v_qty_raw::integer;
      elsif not v_is_owner_or_staff then
        raise exception 'Invalid item quantity.' using errcode = 'P0001';
      else
        v_qty := 1;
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
        elsif not v_is_owner_or_staff then
          raise exception 'Invalid product in order.' using errcode = 'P0001';
        end if;
      elsif not v_is_owner_or_staff then
        -- Strip client-supplied price on unmatched public items
        v_item := jsonb_set(v_item, '{price}', to_jsonb(0), true);
        v_item := jsonb_set(v_item, '{quantity}', to_jsonb(v_qty), true);
      end if;

      v_rebuilt_items := v_rebuilt_items || jsonb_build_array(v_item);
    end loop;

    if v_matched_any then
      new.items := v_rebuilt_items;
      new.total_amount := pg_catalog.round(v_calc_total, 2);
      if new.total is not null then
        new.total := new.total_amount;
      end if;
    elsif not v_is_owner_or_staff then
      -- Public orders with zero matched catalog items cannot set arbitrary totals
      new.items := v_rebuilt_items;
      new.total_amount := 0;
      if new.total is not null then
        new.total := 0;
      end if;
    end if;
  elsif not v_is_owner_or_staff then
    -- Public orders with no items array cannot set arbitrary client totals
    new.total_amount := 0;
    if new.total is not null then
      new.total := 0;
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
$function$;

-- 2. Webhook idempotency table (private, service_role only)
create table if not exists public.webhook_events (
  event_id text primary key check (pg_catalog.char_length(pg_catalog.btrim(event_id)) between 1 and 200),
  provider text not null check (pg_catalog.char_length(pg_catalog.btrim(provider)) between 1 and 60),
  event_type text check (event_type is null or pg_catalog.char_length(event_type) <= 120),
  received_at timestamptz not null default pg_catalog.now()
);

alter table public.webhook_events enable row level security;
revoke all on table public.webhook_events from public, anon, authenticated;

-- 3. Idempotently record storage bucket limits & MIME allowlists in migrations
update storage.buckets
set file_size_limit = 5242880, allowed_mime_types = array['image/webp']
where id in ('avatars', 'logos');

update storage.buckets
set file_size_limit = 10485760, allowed_mime_types = array['image/webp']
where id in ('covers', 'site-assets');

update storage.buckets
set file_size_limit = 52428800, allowed_mime_types = array['image/webp', 'video/webm']
where id = 'products';

commit;
