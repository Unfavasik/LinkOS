-- =============================================================================
-- LinkOS Canonical Domain (https://linkos-app.pages.dev), Unified Slug Routing
-- & Anti-Bypass / Anti-Hijack Security
-- Migration: 20261211190000_slug_routing_and_domain_security.sql
--
-- Hardens public slug routing and domain binding across the entire database:
--   1. Expanded reserved handle blocklist covering every app/system route.
--   2. Safe case-insensitive unique indexes across websites.slug,
--      profiles.username, and user_profiles.username.
--   3. Server-side atomic public slug resolver RPC:
--      public.resolve_linkos_public_slug(p_slug text)
--      Resolves published websites and profiles ONLY through security-barrier
--      views (public_websites & public_profiles), blocking drafts, suspended
--      accounts, reserved routes, path traversal, and owner_id/user_id leaks.
--   4. Hardened user_profiles username guard preventing cross-table handle
--      hijacking when editing account handles.
--   5. Anti-spoofing & anti-hijack guard on public.website_domains (blocks
--      platform domains like linkos-app.pages.dev / *.pages.dev / localhost,
--      enforces ownership + plan check, prevents duplicate domain takeover,
--      and locks verification status for non-managers).
--   6. Strict owner-only RLS reinforcement on websites & website_domains.
--   7. Least-privilege EXECUTE grants on all functions.
-- =============================================================================

begin;

-- =============================================================================
-- 1. Expanded Reserved Handles (Matches Frontend src/lib/siteConfig.ts)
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
    'robots.txt',
    'sitemap.xml',
    'favicon.ico',
    'www',
    'app',
    'mail'
  ]);
$$;

-- =============================================================================
-- 2. Case-Insensitive Unique Indexes (Safe with Legacy Duplicate Check)
-- =============================================================================
create unique index if not exists websites_slug_lower_uidx
  on public.websites (lower(btrim(slug)));

do $$
begin
  if to_regclass('public.profiles') is not null then
    if not exists (
      select 1
      from public.profiles
      where username is not null and btrim(username) <> ''
      group by lower(btrim(username))
      having count(*) > 1
    ) then
      execute 'create unique index if not exists profiles_username_lower_uidx
               on public.profiles (lower(btrim(username)))
               where username is not null and btrim(username) <> ''''';
    end if;
  end if;

  if to_regclass('public.user_profiles') is not null then
    if not exists (
      select 1
      from public.user_profiles
      where username is not null and btrim(username) <> ''
      group by lower(btrim(username))
      having count(*) > 1
    ) then
      execute 'create unique index if not exists user_profiles_username_lower_uidx
               on public.user_profiles (lower(btrim(username)))
               where username is not null and btrim(username) <> ''''';
    end if;
  end if;
end
$$;

-- =============================================================================
-- 3. Unified Atomic Public Slug Resolver RPC
--    Resolves https://linkos-app.pages.dev/<slug> securely on the server.
--    Never exposes drafts, unpublished pages, suspended accounts, or user_ids.
-- =============================================================================
create or replace function public.resolve_linkos_public_slug(p_slug text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_slug text := lower(btrim(coalesce(p_slug, '')));
  v_website jsonb;
  v_profile jsonb;
begin
  -- Strict slug format & length gate (blocks path traversal, URL injection, reserved routes)
  if length(v_slug) < 3 or length(v_slug) > 60 then
    return null;
  end if;
  if v_slug !~ '^[a-z0-9][a-z0-9_-]*$' then
    return null;
  end if;
  if public.is_linkos_reserved_handle(v_slug) then
    return null;
  end if;

  -- 1. Check live websites first via security-barrier view public_websites
  select to_jsonb(w)
    into v_website
  from public.public_websites w
  where lower(btrim(coalesce(w.slug, ''))) = v_slug
  limit 1;

  if v_website is not null then
    return jsonb_build_object(
      'kind', 'website',
      'slug', v_slug,
      'data', v_website
    );
  end if;

  -- 2. Fallback to published profiles via security-barrier view public_profiles
  select to_jsonb(p)
    into v_profile
  from public.public_profiles p
  where lower(btrim(coalesce(p.username, ''))) = v_slug
  limit 1;

  if v_profile is not null then
    return jsonb_build_object(
      'kind', 'profile',
      'slug', v_slug,
      'data', v_profile
    );
  end if;

  return null;
end;
$$;

-- =============================================================================
-- 4. Guard user_profiles Account Handle Against Cross-Table Hijacking
-- =============================================================================
do $$
begin
  if to_regclass('public.user_profiles') is not null then
    create or replace function public.guard_linkos_user_profile_username()
    returns trigger
    language plpgsql
    security definer
    set search_path = ''
    as $fn$
    declare
      v_is_manager boolean := coalesce(public.is_linkos_manager(), false);
      v_clean text := lower(btrim(coalesce(new.username, '')));
      v_old text := '';
    begin
      if tg_op = 'UPDATE' and not v_is_manager then
        new.user_id := old.user_id;
        v_old := lower(btrim(coalesce(old.username, '')));
      elsif tg_op = 'INSERT' and not v_is_manager and auth.uid() is not null then
        new.user_id := auth.uid();
      end if;

      if v_clean <> '' and (tg_op = 'INSERT' or v_clean is distinct from v_old) then
        if length(v_clean) < 4 or length(v_clean) > 30 then
          raise exception 'Username must be between 4 and 30 characters.'
            using errcode = 'P0001';
        end if;
        if v_clean !~ '^[a-z0-9_-]+$' then
          raise exception 'Username can only contain lowercase letters, numbers, hyphens, and underscores.'
            using errcode = 'P0001';
        end if;
        if public.is_linkos_reserved_handle(v_clean) then
          raise exception 'This username is reserved. Please choose another one.'
            using errcode = 'P0001';
        end if;

        if exists (
          select 1 from public.user_profiles up
          where lower(btrim(coalesce(up.username, ''))) = v_clean
            and up.user_id is distinct from new.user_id
        ) then
          raise exception 'This username is already taken. Please choose another one.'
            using errcode = '23505';
        end if;

        if exists (
          select 1 from public.websites w
          where lower(btrim(coalesce(w.slug, ''))) = v_clean
            and w.owner_id is distinct from new.user_id
        ) then
          raise exception 'This username is already taken. Please choose another one.'
            using errcode = '23505';
        end if;

        if exists (
          select 1 from public.profiles p
          where lower(btrim(coalesce(p.username, ''))) = v_clean
            and p.user_id is distinct from new.user_id::text
        ) then
          raise exception 'This username is already taken. Please choose another one.'
            using errcode = '23505';
        end if;

        new.username := v_clean;
      end if;

      return new;
    end;
    $fn$;

    drop trigger if exists guard_linkos_user_profile_username_trg on public.user_profiles;
    create trigger guard_linkos_user_profile_username_trg
    before insert or update on public.user_profiles
    for each row execute function public.guard_linkos_user_profile_username();

    revoke all on function public.guard_linkos_user_profile_username() from public, anon, authenticated;
  end if;
end
$$;

-- =============================================================================
-- 5. Anti-Spoofing & Anti-Hijack Guard on public.website_domains
--    Blocks domain spoofing (linkos-app.pages.dev, *.pages.dev, localhost, IPs),
--    prevents attaching a domain to another user's website, prevents duplicate
--    domain takeover, enforces plan entitlements, and locks verification status.
-- =============================================================================
do $$
declare
  v_has_domain boolean := false;
  v_has_status boolean := false;
  v_has_verified boolean := false;
  v_status_clause text := '';
  v_verified_clause text := '';
begin
  if to_regclass('public.website_domains') is not null then
    select exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'website_domains' and column_name = 'domain'
    ) into v_has_domain;

    if v_has_domain then
      select exists (
        select 1 from information_schema.columns
        where table_schema = 'public' and table_name = 'website_domains' and column_name = 'status'
      ) into v_has_status;

      select exists (
        select 1 from information_schema.columns
        where table_schema = 'public' and table_name = 'website_domains' and column_name = 'verified'
      ) into v_has_verified;

      if v_has_status then
        v_status_clause := E'if not v_is_manager then\n'
          || E'  if tg_op = ''INSERT'' or v_clean is distinct from v_old_domain then\n'
          || E'    new.status := ''pending'';\n'
          || E'  else\n'
          || E'    new.status := old.status;\n'
          || E'  end if;\n'
          || E'end if;';
      end if;

      if v_has_verified then
        v_verified_clause := E'if not v_is_manager then\n'
          || E'  if tg_op = ''INSERT'' or v_clean is distinct from v_old_domain then\n'
          || E'    new.verified := false;\n'
          || E'  else\n'
          || E'    new.verified := old.verified;\n'
          || E'  end if;\n'
          || E'end if;';
      end if;

      execute format($sql$
        create or replace function public.guard_linkos_website_domain()
        returns trigger
        language plpgsql
        security definer
        set search_path = ''
        as $trg$
        declare
          v_is_manager boolean := coalesce(public.is_linkos_manager(), false);
          v_owner_id uuid;
          v_plan text := 'free';
          v_clean text := lower(btrim(coalesce(new.domain, '')));
          v_old_domain text := '';
        begin
          if tg_op = 'UPDATE' then
            v_old_domain := lower(btrim(coalesce(old.domain, '')));
            if not v_is_manager then
              new.website_id := old.website_id;
            end if;
          end if;

          -- Reject protocol, path, port, query, wildcard, whitespace, or malformed hostnames
          if v_clean = '' or length(v_clean) > 253 then
            raise exception 'Please enter a valid domain name.' using errcode = 'P0001';
          end if;
          if v_clean !~ '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$' then
            raise exception 'Invalid domain format. Enter a bare domain like example.com without https:// or paths.'
              using errcode = 'P0001';
          end if;

          -- Block raw IP addresses and reserved/platform domains
          if v_clean ~ '^[0-9.]+$'
            or v_clean = 'localhost'
            or v_clean like '%%.localhost'
            or v_clean like '%%.local'
            or v_clean = 'linkos-app.pages.dev'
            or v_clean like '%%.pages.dev'
            or v_clean = 'linkos.app'
            or v_clean like '%%.linkos.app'
            or v_clean = 'linkos.in'
            or v_clean like '%%.linkos.in'
          then
            raise exception 'Platform and local domains cannot be connected as custom domains.'
              using errcode = 'P0001';
          end if;

          new.domain := v_clean;

          -- Verify website exists and caller owns it
          select w.owner_id
            into v_owner_id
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

          -- Enforce custom-domain plan entitlement for non-managers
          if not v_is_manager then
            v_plan := public.get_linkos_user_plan(v_owner_id::text);
            if not public.linkos_plan_allows_feature(v_plan, 'custom domain') then
              raise exception 'Connecting a custom domain requires an eligible paid plan.'
                using errcode = 'P0001';
            end if;
          end if;

          -- Prevent duplicate domain takeover across any website
          if exists (
            select 1 from public.website_domains d
            where lower(btrim(coalesce(d.domain, ''))) = v_clean
              and d.id is distinct from new.id
          ) then
            raise exception 'This domain is already connected to another website.'
              using errcode = '23505';
          end if;

          %s
          %s

          return new;
        end;
        $trg$;
      $sql$, v_status_clause, v_verified_clause);

      drop trigger if exists guard_linkos_website_domain_trg on public.website_domains;
      create trigger guard_linkos_website_domain_trg
      before insert or update on public.website_domains
      for each row execute function public.guard_linkos_website_domain();

      revoke all on function public.guard_linkos_website_domain() from public, anon, authenticated;

      -- Case-insensitive unique index on website_domains.domain when no legacy dupes exist
      if not exists (
        select 1
        from public.website_domains
        where domain is not null and btrim(domain) <> ''
        group by lower(btrim(domain))
        having count(*) > 1
      ) then
        execute 'create unique index if not exists website_domains_domain_lower_uidx
                 on public.website_domains (lower(btrim(domain)))
                 where domain is not null and btrim(domain) <> ''''';
      end if;
    end if;
  end if;
end
$$;

-- =============================================================================
-- 6. Strict Owner-Only RLS Reinforcement on websites & website_domains
--    Prevents direct table reads/edits of another user's websites or drafts.
-- =============================================================================
drop policy if exists websites_public_read on public.websites;
drop policy if exists websites_owner_all on public.websites;

create policy websites_owner_all on public.websites
for all to authenticated
using (
  owner_id = (select auth.uid())
  or public.is_linkos_staff()
)
with check (
  owner_id = (select auth.uid())
  or public.is_linkos_manager()
);

do $$
begin
  if to_regclass('public.website_domains') is not null then
    drop policy if exists website_domains_public_read on public.website_domains;
    drop policy if exists website_domains_owner_all on public.website_domains;

    create policy website_domains_owner_all on public.website_domains
    for all to authenticated
    using (
      exists (
        select 1 from public.websites w
        where w.id = website_id
          and (w.owner_id = (select auth.uid()) or public.is_linkos_staff())
      )
    )
    with check (
      exists (
        select 1 from public.websites w
        where w.id = website_id
          and (w.owner_id = (select auth.uid()) or public.is_linkos_manager())
      )
    );
  end if;
end
$$;

-- =============================================================================
-- 7. Least-Privilege Function EXECUTE Grants
-- =============================================================================
revoke all on function public.is_linkos_reserved_handle(text) from public;
revoke all on function public.resolve_linkos_public_slug(text) from public;

grant execute on function public.is_linkos_reserved_handle(text) to anon, authenticated;
grant execute on function public.resolve_linkos_public_slug(text) to anon, authenticated;

commit;
