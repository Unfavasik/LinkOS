-- Harden cafe_tables RLS (require profile/website ownership on INSERT/UPDATE),
-- hide owner_id from anon SELECT via column-level grant + security_invoker view,
-- and enforce linkos_is_safe_href_url CHECK constraint on public.links.url.

begin;

-- 1. Require profile/website ownership on cafe_tables INSERT and UPDATE
drop policy if exists cafe_tables_owner_insert on public.cafe_tables;
create policy cafe_tables_owner_insert
  on public.cafe_tables
  for insert
  to authenticated
  with check (
    (
      owner_id = (select auth.uid())
      and (
        public.owns_linkos_profile(profile_id)
        or public.owns_linkos_website(profile_id)
      )
    )
    or public.is_linkos_manager()
  );

drop policy if exists cafe_tables_owner_update on public.cafe_tables;
create policy cafe_tables_owner_update
  on public.cafe_tables
  for update
  to authenticated
  using (owner_id = (select auth.uid()) or public.is_linkos_manager())
  with check (
    (
      owner_id = (select auth.uid())
      and (
        public.owns_linkos_profile(profile_id)
        or public.owns_linkos_website(profile_id)
      )
    )
    or public.is_linkos_manager()
  );

-- 2. Restrict anon SELECT on cafe_tables so owner_id (auth.users.id) is never exposed
revoke select on table public.cafe_tables from anon;
grant select (id, profile_id, table_number, label, is_active, created_at, updated_at)
  on table public.cafe_tables to anon;

create or replace view public.public_cafe_tables
with (security_invoker = true, security_barrier = true) as
  select
    id,
    profile_id,
    table_number,
    label,
    is_active,
    created_at,
    updated_at
  from public.cafe_tables
  where is_active = true
    and (
      public.is_public_linkos_profile(profile_id)
      or public.is_public_linkos_website_id(profile_id)
    );

revoke all on public.public_cafe_tables from public;
grant select on public.public_cafe_tables to anon, authenticated;

-- 3. Enforce safe href URLs at the database layer on public.links
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'links_url_safe_href_check'
      and conrelid = 'public.links'::regclass
  ) then
    alter table public.links
      add constraint links_url_safe_href_check
      check (public.linkos_is_safe_href_url(url)) not valid;
  end if;
end $$;

alter table public.links validate constraint links_url_safe_href_check;

commit;
