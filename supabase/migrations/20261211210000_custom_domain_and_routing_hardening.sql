-- =============================================================================
-- LinkOS Custom Domain Isolation, Reserved Route Sync & Public Domain Resolver
-- Migration: 20261211210000_custom_domain_and_routing_hardening.sql
--
-- Hardens custom domain & root slug isolation:
--   1. Syncs public.is_linkos_reserved_handle() with every static app route
--      and dashboard sub-route in src/App.tsx & src/lib/siteConfig.ts.
--   2. Adds public.resolve_linkos_custom_domain(p_domain text) RPC so external
--      custom domains resolve ONLY verified/active websites published with
--      status = 'live' through the security-barrier view public_websites.
--   3. Locks down EXECUTE permissions strictly to anon and authenticated.
-- =============================================================================

begin;

-- =============================================================================
-- 1. Sync Reserved Handles with All Static Routes & Dashboard Subpaths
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
    'reset-password',
    'delete-account',
    'api',
    'admin',
    'auth',
    'settings',
    'templates',
    'pricing',
    'site',
    'studio',
    'features',
    'about',
    'contact',
    'support',
    'help',
    'legal',
    'privacy',
    'terms',
    'feedback',
    'resources',
    'announcements',
    'assets',
    'images',
    'websites',
    'products',
    'orders',
    'customers',
    'analytics',
    'qr',
    'profile',
    'queue',
    'notifications',
    'robots.txt',
    'sitemap.xml',
    'favicon.ico',
    'www',
    'app',
    'mail'
  ]);
$$;

-- =============================================================================
-- 2. Custom Domain Public Website Resolver RPC
--    Resolves external custom domains (e.g. myshop.in) strictly to verified/
--    active websites whose status is 'live' in public.public_websites.
--    Adapts safely whether website_domains tracks `verified`, `status`, or both.
-- =============================================================================
do $$
declare
  v_has_table boolean := to_regclass('public.website_domains') is not null;
  v_has_domain boolean := false;
  v_has_verified boolean := false;
  v_has_status boolean := false;
  v_predicates text := '';
begin
  if v_has_table then
    select exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'website_domains' and column_name = 'domain'
    ) into v_has_domain;

    select exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'website_domains' and column_name = 'verified'
    ) into v_has_verified;

    select exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'website_domains' and column_name = 'status'
    ) into v_has_status;
  end if;

  if v_has_table and v_has_domain then
    if v_has_verified then
      v_predicates := v_predicates || ' and coalesce(d.verified, false) = true';
    end if;
    if v_has_status then
      v_predicates := v_predicates || ' and lower(btrim(coalesce(d.status, ''''))) in (''active'', ''verified'', ''live'')';
    end if;

    execute format($fn$
      create or replace function public.resolve_linkos_custom_domain(p_domain text)
      returns jsonb
      language plpgsql
      stable
      security definer
      set search_path = ''
      as $body$
      declare
        v_domain text := regexp_replace(lower(btrim(coalesce(p_domain, ''))), ':\d+$', '');
        v_website jsonb;
        v_slug text;
      begin
        if v_domain = '' or length(v_domain) > 253 then
          return null;
        end if;
        if v_domain !~ '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$' then
          return null;
        end if;
        if v_domain = 'localhost'
          or v_domain like '%%.localhost'
          or v_domain like '%%.local'
          or v_domain = 'linkos-app.pages.dev'
          or v_domain like '%%.pages.dev'
          or v_domain = 'linkos.app'
          or v_domain like '%%.linkos.app'
          or v_domain = 'linkos.in'
          or v_domain like '%%.linkos.in'
        then
          return null;
        end if;

        select to_jsonb(w), w.slug
          into v_website, v_slug
        from public.website_domains d
        join public.public_websites w on w.id = d.website_id
        where lower(btrim(coalesce(d.domain, ''))) = v_domain
          and w.status = 'live'
          %s
        limit 1;

        if v_website is null then
          return null;
        end if;

        return jsonb_build_object(
          'kind', 'website',
          'domain', v_domain,
          'slug', v_slug,
          'data', v_website
        );
      end;
      $body$;
    $fn$, v_predicates);
  else
    create or replace function public.resolve_linkos_custom_domain(p_domain text)
    returns jsonb
    language sql
    stable
    security definer
    set search_path = ''
    as $body$
      select null::jsonb;
    $body$;
  end if;
end
$$;

-- =============================================================================
-- 3. Least-Privilege Function EXECUTE Grants
-- =============================================================================
revoke all on function public.is_linkos_reserved_handle(text) from public;
revoke all on function public.resolve_linkos_custom_domain(text) from public;

grant execute on function public.is_linkos_reserved_handle(text) to anon, authenticated;
grant execute on function public.resolve_linkos_custom_domain(text) to anon, authenticated;

commit;
