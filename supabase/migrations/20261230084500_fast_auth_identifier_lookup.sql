begin;

-- Case-insensitive index on user_profiles.email for instant login identifier checks
create index if not exists user_profiles_email_lower_idx
  on public.user_profiles (pg_catalog.lower(pg_catalog.btrim(email)))
  where email is not null and pg_catalog.btrim(email) <> '';

-- Lightweight read-only RPC to check whether an email or username exists
-- without exposing user_profiles rows or incurring Edge Function cold starts.
create or replace function public.check_auth_identifier_exists(p_identifier text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  with cleaned as (
    select pg_catalog.lower(pg_catalog.btrim(coalesce(p_identifier, ''))) as val
  )
  select
    case
      when cleaned.val = '' then false
      when pg_catalog.strpos(cleaned.val, '@') > 1 then exists (
        select 1
        from public.user_profiles as up
        where pg_catalog.lower(pg_catalog.btrim(coalesce(up.email, ''))) = cleaned.val
      )
      else exists (
        select 1
        from public.user_profiles as up
        where pg_catalog.lower(up.username) = pg_catalog.ltrim(cleaned.val, '@')
      )
    end
  from cleaned;
$function$;

revoke all on function public.check_auth_identifier_exists(text) from public;
grant execute on function public.check_auth_identifier_exists(text) to anon, authenticated;

commit;
