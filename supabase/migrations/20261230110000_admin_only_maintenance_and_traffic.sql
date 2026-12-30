begin;

alter table public.system_settings
  add column if not exists alert_user_threshold integer not null default 100
  check (alert_user_threshold >= 1 and alert_user_threshold <= 100000);

drop policy if exists system_settings_owner_update on public.system_settings;
create policy system_settings_manager_update
  on public.system_settings
  for update
  to authenticated
  using (public.is_linkos_manager())
  with check (public.is_linkos_manager());

create or replace function public.is_maintenance_active()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select coalesce(
    (select s.maintenance_mode from public.system_settings as s where s.id = 'global' limit 1),
    false
  );
$function$;

revoke all on function public.is_maintenance_active() from public;
grant execute on function public.is_maintenance_active() to anon, authenticated;

-- Enforce maintenance mode at the Postgres RLS layer for core user/data tables
drop policy if exists profiles_maintenance_restrictive on public.profiles;
create policy profiles_maintenance_restrictive
  on public.profiles
  as restrictive
  for all
  to anon, authenticated
  using (not public.is_maintenance_active() or public.is_linkos_staff())
  with check (not public.is_maintenance_active() or public.is_linkos_staff());

drop policy if exists websites_maintenance_restrictive on public.websites;
create policy websites_maintenance_restrictive
  on public.websites
  as restrictive
  for all
  to anon, authenticated
  using (not public.is_maintenance_active() or public.is_linkos_staff())
  with check (not public.is_maintenance_active() or public.is_linkos_staff());

drop policy if exists user_profiles_maintenance_restrictive on public.user_profiles;
create policy user_profiles_maintenance_restrictive
  on public.user_profiles
  as restrictive
  for all
  to anon, authenticated
  using (not public.is_maintenance_active() or public.is_linkos_staff())
  with check (not public.is_maintenance_active() or public.is_linkos_staff());

drop policy if exists orders_maintenance_restrictive on public.orders;
create policy orders_maintenance_restrictive
  on public.orders
  as restrictive
  for all
  to anon, authenticated
  using (not public.is_maintenance_active() or public.is_linkos_staff())
  with check (not public.is_maintenance_active() or public.is_linkos_staff());

-- Admin-only RPC to toggle temporary server down (maintenance mode)
create or replace function public.set_maintenance_mode(p_enabled boolean)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
  v_row public.system_settings%rowtype;
begin
  if not public.is_linkos_manager() then
    raise exception 'Permission denied: admin access required.'
      using errcode = '42501';
  end if;

  update public.system_settings
  set maintenance_mode = coalesce(p_enabled, false),
      updated_at = pg_catalog.now(),
      updated_by = auth.uid()
  where id = 'global'
  returning * into v_row;

  return jsonb_build_object(
    'id', v_row.id,
    'maintenance_mode', v_row.maintenance_mode,
    'alert_user_threshold', v_row.alert_user_threshold,
    'updated_at', v_row.updated_at
  );
end;
$function$;

revoke all on function public.set_maintenance_mode(boolean) from public;
grant execute on function public.set_maintenance_mode(boolean) to authenticated;

-- Admin-only RPC to configure red alert threshold
create or replace function public.set_alert_user_threshold(p_threshold integer)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
  v_updated integer;
begin
  if not public.is_linkos_manager() then
    raise exception 'Permission denied: admin access required.'
      using errcode = '42501';
  end if;

  if p_threshold is null or p_threshold < 1 or p_threshold > 100000 then
    raise exception 'Threshold must be between 1 and 100000.'
      using errcode = '22023';
  end if;

  update public.system_settings
  set alert_user_threshold = p_threshold,
      updated_at = pg_catalog.now(),
      updated_by = auth.uid()
  where id = 'global'
  returning alert_user_threshold into v_updated;

  return v_updated;
end;
$function$;

revoke all on function public.set_alert_user_threshold(integer) from public;
grant execute on function public.set_alert_user_threshold(integer) to authenticated;

-- Staff-only RPC for real server request counts & active blocks
create or replace function public.get_server_traffic_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_now timestamptz := pg_catalog.now();
  v_req_60s bigint := 0;
  v_req_10m bigint := 0;
  v_blocked bigint := 0;
begin
  if not public.is_linkos_staff() then
    raise exception 'Permission denied: admin access required.'
      using errcode = '42501';
  end if;

  select
    pg_catalog.count(*) filter (where created_at >= v_now - interval '60 seconds'),
    pg_catalog.count(*) filter (where created_at >= v_now - interval '10 minutes')
  into v_req_60s, v_req_10m
  from public.auth_identifier_check_log;

  select pg_catalog.count(*)
    into v_blocked
  from public.blocked_clients
  where blocked_until is not null
    and blocked_until > v_now;

  return jsonb_build_object(
    'requests_last_60s', coalesce(v_req_60s, 0),
    'requests_last_10m', coalesce(v_req_10m, 0),
    'active_blocked_clients', coalesce(v_blocked, 0),
    'checked_at', v_now
  );
end;
$function$;

revoke all on function public.get_server_traffic_stats() from public;
grant execute on function public.get_server_traffic_stats() to authenticated;

-- Enforce maintenance mode in check_auth_identifier_exists (only active admins allowed during maintenance)
create or replace function public.check_auth_identifier_exists(p_identifier text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
  v_now timestamptz := pg_catalog.now();
  v_headers jsonb;
  v_cf_ip text;
  v_raw_xff text;
  v_xff_parts text[];
  v_xff_last text;
  v_client_key text;
  v_strikes integer := 0;
  v_blocked_until timestamptz;
  v_last_blocked_at timestamptz;
  v_next_strikes integer;
  v_block_interval interval;
  v_recent_count bigint;
  v_cleaned text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_identifier, '')));
  v_exists boolean := false;
  v_is_admin_identifier boolean := false;
begin
  begin
    v_headers := pg_catalog.current_setting('request.headers', true)::jsonb;
  exception when others then
    v_headers := '{}'::jsonb;
  end;

  v_cf_ip := nullif(pg_catalog.btrim(coalesce(v_headers->>'cf-connecting-ip', '')), '');
  v_raw_xff := pg_catalog.btrim(coalesce(v_headers->>'x-forwarded-for', ''));

  if v_raw_xff <> '' then
    v_xff_parts := pg_catalog.string_to_array(v_raw_xff, ',');
    v_xff_last := nullif(
      pg_catalog.btrim(v_xff_parts[pg_catalog.array_upper(v_xff_parts, 1)]),
      ''
    );
  end if;

  v_client_key := coalesce(
    pg_catalog.left(coalesce(v_cf_ip, v_xff_last), 128),
    'unknown'
  );

  select bc.strikes, bc.blocked_until, bc.last_blocked_at
    into v_strikes, v_blocked_until, v_last_blocked_at
  from public.blocked_clients as bc
  where bc.client_key = v_client_key;

  if found then
    if v_blocked_until is not null and v_blocked_until > v_now then
      perform pg_catalog.set_config('response.status', '429', true);
      return null;
    end if;

    if v_strikes > 0
       and coalesce(v_blocked_until, v_last_blocked_at) <= v_now - interval '7 days' then
      update public.blocked_clients
      set strikes = 0,
          blocked_until = null
      where client_key = v_client_key;

      v_strikes := 0;
    end if;
  else
    v_strikes := 0;
  end if;

  select pg_catalog.count(*)
    into v_recent_count
  from public.auth_identifier_check_log
  where client_key = v_client_key
    and created_at >= v_now - interval '60 seconds';

  if v_recent_count >= 60 then
    v_next_strikes := coalesce(v_strikes, 0) + 1;

    v_block_interval := case v_next_strikes
      when 1 then interval '1 hour'
      when 2 then interval '3 hours'
      when 3 then interval '6 hours'
      when 4 then interval '12 hours'
      when 5 then interval '24 hours'
      else interval '7 days'
    end;

    insert into public.blocked_clients (client_key, strikes, blocked_until, last_blocked_at)
    values (v_client_key, v_next_strikes, v_now + v_block_interval, v_now)
    on conflict (client_key) do update
      set strikes = excluded.strikes,
          blocked_until = excluded.blocked_until,
          last_blocked_at = excluded.last_blocked_at;

    perform pg_catalog.set_config('response.status', '429', true);
    return null;
  end if;

  insert into public.auth_identifier_check_log (client_key)
  values (v_client_key);

  if v_cleaned = '' then
    return false;
  end if;

  if public.is_maintenance_active() then
    if pg_catalog.strpos(v_cleaned, '@') > 1 then
      select exists (
        select 1
        from public.admins as a
        where a.is_active is true
          and pg_catalog.lower(a.email) = v_cleaned
      )
      into v_is_admin_identifier;
    else
      select exists (
        select 1
        from public.user_profiles as up
        join public.admins as a
          on pg_catalog.lower(a.email) = pg_catalog.lower(pg_catalog.btrim(coalesce(up.email, '')))
        where pg_catalog.lower(up.username) = pg_catalog.ltrim(v_cleaned, '@')
          and a.is_active is true
      )
      into v_is_admin_identifier;
    end if;

    if not coalesce(v_is_admin_identifier, false) then
      perform pg_catalog.set_config('response.status', '503', true);
      return null;
    end if;

    return true;
  end if;

  if pg_catalog.strpos(v_cleaned, '@') > 1 then
    select exists (
      select 1
      from public.user_profiles as up
      where pg_catalog.lower(pg_catalog.btrim(coalesce(up.email, ''))) = v_cleaned
    )
    into v_exists;
  else
    select exists (
      select 1
      from public.user_profiles as up
      where pg_catalog.lower(up.username) = pg_catalog.ltrim(v_cleaned, '@')
    )
    into v_exists;
  end if;

  return coalesce(v_exists, false);
end;
$function$;

revoke all on function public.check_auth_identifier_exists(text) from public;
grant execute on function public.check_auth_identifier_exists(text) to anon, authenticated;

commit;
