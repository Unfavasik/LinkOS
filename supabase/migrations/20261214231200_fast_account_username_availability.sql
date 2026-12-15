begin;

-- Account usernames are stored in user_profiles.username. This is intentionally
-- idempotent: production already has this exact case-insensitive unique index.
create unique index if not exists user_profiles_username_lower_uidx
  on public.user_profiles (lower(username))
  where username is not null;

-- Account handles share a URL namespace with website slugs. The existing exact
-- slug index does not support lower(slug), so add a non-unique expression index
-- for the case-insensitive RPC lookup without changing legacy slug semantics.
create index if not exists websites_slug_lower_idx
  on public.websites (lower(slug))
  where slug is not null;

create or replace function public.check_username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  with candidate as (
    select pg_catalog.lower(pg_catalog.btrim(coalesce(p_username, ''))) as username
  )
  select
    candidate.username ~ '^[a-z0-9][a-z0-9-]{2,28}[a-z0-9]$'
    and candidate.username <> all (array[
      'dashboard', 'login', 'signup', 'onboarding', 'api', 'admin', 'auth',
      'settings', 'templates', 'pricing', 'site', 'features', 'about', 'contact',
      'support', 'help', 'legal', 'privacy', 'terms', 'feedback', 'announcements',
      'resources', 'studio', 'delete-account', 'linkos', 'root', 'www'
    ]::text[])
    and not exists (
      select 1
      from public.user_profiles as up
      where pg_catalog.lower(up.username) = candidate.username
    )
    and not exists (
      select 1
      from public.websites as w
      where pg_catalog.lower(w.slug) = candidate.username
    )
  from candidate;
$function$;

revoke all on function public.check_username_available(text) from public;
grant execute on function public.check_username_available(text) to anon, authenticated;

commit;
