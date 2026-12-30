begin;

create table if not exists public.auth_identifier_check_log (
  id bigint generated always as identity primary key,
  client_key text not null,
  created_at timestamptz not null default pg_catalog.now()
);

create index if not exists auth_identifier_check_log_key_time_idx
  on public.auth_identifier_check_log (client_key, created_at desc);

alter table public.auth_identifier_check_log enable row level security;
revoke all on table public.auth_identifier_check_log from public, anon, authenticated;

create or replace function public.check_auth_identifier_exists(p_identifier text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
  v_raw_xff text;
  v_client_key text;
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

  select pg_catalog.count(*)
    into v_recent_count
  from public.auth_identifier_check_log
  where client_key = v_client_key
    and created_at >= pg_catalog.now() - interval '60 seconds';

  if v_recent_count >= 30 then
    raise exception 'Too many attempts, try again in a minute.'
      using errcode = 'P0001';
  end if;

  insert into public.auth_identifier_check_log (client_key)
  values (v_client_key);

  if pg_catalog.random() < 0.02 then
    delete from public.auth_identifier_check_log
    where created_at < pg_catalog.now() - interval '10 minutes';
  end if;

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
