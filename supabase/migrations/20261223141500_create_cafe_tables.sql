-- Persistent per-merchant café/restaurant tables for Table QR ordering.
-- Owners manage their own tables (add, remove, rename, toggle active) in Dashboard -> QR & Share.
-- Customers read active tables for published profiles/websites when scanning ?table=N.

create table if not exists public.cafe_tables (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  profile_id text not null,
  table_number integer not null check (table_number >= 1 and table_number <= 200),
  label text not null,
  is_active boolean not null default true,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  unique (profile_id, table_number)
);

create index if not exists cafe_tables_profile_idx
  on public.cafe_tables (profile_id, is_active, table_number);

create index if not exists cafe_tables_owner_idx
  on public.cafe_tables (owner_id, table_number);

alter table public.cafe_tables enable row level security;
alter table public.cafe_tables force row level security;

revoke all on table public.cafe_tables from public, anon, authenticated;
grant select on table public.cafe_tables to anon, authenticated;
grant insert, update, delete on table public.cafe_tables to authenticated;

drop policy if exists cafe_tables_public_select on public.cafe_tables;
create policy cafe_tables_public_select
  on public.cafe_tables
  for select
  to anon, authenticated
  using (
    is_active = true
    and (
      public.is_public_linkos_profile(profile_id)
      or public.is_public_linkos_website_id(profile_id)
    )
  );

drop policy if exists cafe_tables_owner_select on public.cafe_tables;
create policy cafe_tables_owner_select
  on public.cafe_tables
  for select
  to authenticated
  using (owner_id = (select auth.uid()) or public.is_linkos_manager());

drop policy if exists cafe_tables_owner_insert on public.cafe_tables;
create policy cafe_tables_owner_insert
  on public.cafe_tables
  for insert
  to authenticated
  with check (owner_id = (select auth.uid()));

drop policy if exists cafe_tables_owner_update on public.cafe_tables;
create policy cafe_tables_owner_update
  on public.cafe_tables
  for update
  to authenticated
  using (owner_id = (select auth.uid()) or public.is_linkos_manager())
  with check (owner_id = (select auth.uid()) or public.is_linkos_manager());

drop policy if exists cafe_tables_owner_delete on public.cafe_tables;
create policy cafe_tables_owner_delete
  on public.cafe_tables
  for delete
  to authenticated
  using (owner_id = (select auth.uid()) or public.is_linkos_manager());
