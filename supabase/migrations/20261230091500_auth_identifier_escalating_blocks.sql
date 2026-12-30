begin;

create table if not exists public.blocked_clients (
  client_key text primary key,
  strikes integer not null default 0,
  blocked_until timestamptz,
  last_blocked_at timestamptz not null default pg_catalog.now()
);

alter table public.blocked_clients
  add column if not exists strikes integer not null default 0;

alter table public.blocked_clients enable row level security;
revoke all on table public.blocked_clients from public, anon, authenticated;

create or replace function public.check_auth_identifier_exists(p_identifier text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
  v_now timestamptz := pg_catalog.now();
  v_raw_xff text;
  v_client_key text;
  v_strikes integer := 0;
  v_blocked_until timestamptz;
  v_last_blocked_at timestamptz;
  v_next_strikes integer;
  v_block_interval interval;
  v_recent_count bigint;
  v_cleaned text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_identifier, '')));
  v_exists boolean := false;
begin
  begin
    v_raw_xff := pg_catalog.btrim(
      coalesce(pg_catalog.current_setting('request.headers', true)::json->>'x-forwarded-for', '')
    );
  exception when others then
    v_raw_xff := '';
  end;

  v_client_key := coalesce(
    nullif(pg_catalog.left(pg_catalog.btrim(pg_catalog.split_part(v_raw_xff, ',', 1)), 128), ''),
    'unknown'
  );

  select bc.strikes, bc.blocked_until, bc.last_blocked_at
    into v_strikes, v_blocked_until, v_last_blocked_at
  from public.blocked_clients as bc
  where bc.client_key = v_client_key;

  if found then
    if v_blocked_until is not null and v_blocked_until > v_now then
      raise exception 'Too many attempts. Please try again later.'
        using errcode = 'P0001';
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

  if v_recent_count >= 30 then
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

    raise exception 'Too many attempts. Please try again later.'
      using errcode = 'P0001';
  end if;

  insert into public.auth_identifier_check_log (client_key)
  values (v_client_key);

  if v_cleaned = '' then
    return false;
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
