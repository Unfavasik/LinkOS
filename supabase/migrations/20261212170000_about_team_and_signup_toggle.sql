-- ============================================================
-- About Page Team Members (Supabase-managed, WebP photos, hide/public)
-- + Global New User Signups ON/OFF toggle (UI + auth.users server guard)
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 1. public.about_team_members
-- ------------------------------------------------------------
create table if not exists public.about_team_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null,
  focus text not null default '',
  bio text not null default '',
  image_url text,
  is_public boolean not null default true,
  is_founder boolean not null default false,
  founder_quote text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists about_team_members_public_order_idx
  on public.about_team_members (is_public, sort_order, created_at);

alter table public.about_team_members enable row level security;
alter table public.about_team_members force row level security;

revoke all on table public.about_team_members from public, anon, authenticated;
grant select on table public.about_team_members to anon, authenticated;
grant insert, update, delete on table public.about_team_members to authenticated;

drop policy if exists "about_team_public_read" on public.about_team_members;
create policy "about_team_public_read"
  on public.about_team_members
  for select
  to anon, authenticated
  using (is_public is true);

drop policy if exists "about_team_staff_read" on public.about_team_members;
create policy "about_team_staff_read"
  on public.about_team_members
  for select
  to authenticated
  using (public.is_linkos_staff());

drop policy if exists "about_team_manager_insert" on public.about_team_members;
create policy "about_team_manager_insert"
  on public.about_team_members
  for insert
  to authenticated
  with check (public.is_linkos_manager());

drop policy if exists "about_team_manager_update" on public.about_team_members;
create policy "about_team_manager_update"
  on public.about_team_members
  for update
  to authenticated
  using (public.is_linkos_manager())
  with check (public.is_linkos_manager());

drop policy if exists "about_team_manager_delete" on public.about_team_members;
create policy "about_team_manager_delete"
  on public.about_team_members
  for delete
  to authenticated
  using (public.is_linkos_manager());

-- Server-side input validation & safe HTTPS image URL enforcement
create or replace function public.guard_linkos_about_team_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.name := left(btrim(coalesce(new.name, '')), 80);
  if new.name = '' then
    raise exception 'Team member name is required.';
  end if;

  new.role := left(btrim(coalesce(new.role, '')), 80);
  if new.role = '' then
    raise exception 'Team member role is required.';
  end if;

  new.focus := left(btrim(coalesce(new.focus, '')), 120);
  new.bio := left(btrim(coalesce(new.bio, '')), 400);

  if new.founder_quote is not null then
    new.founder_quote := nullif(left(btrim(new.founder_quote), 420), '');
  end if;

  if new.image_url is not null then
    new.image_url := nullif(btrim(new.image_url), '');
    if new.image_url is not null then
      if new.image_url !~* '^https://[^[:space:]]+$' then
        raise exception 'Team member image_url must be a valid HTTPS URL.';
      end if;
    end if;
  end if;

  new.is_public := coalesce(new.is_public, true);
  new.is_founder := coalesce(new.is_founder, false);
  new.sort_order := greatest(0, least(9999, coalesce(new.sort_order, 0)));
  new.updated_at := now();

  return new;
end;
$$;

revoke all on function public.guard_linkos_about_team_member() from public, anon, authenticated;

drop trigger if exists guard_linkos_about_team_member_trg on public.about_team_members;
create trigger guard_linkos_about_team_member_trg
  before insert or update on public.about_team_members
  for each row execute function public.guard_linkos_about_team_member();

-- Seed initial team rows once (with image_url = null; upload WebP photos via Admin Panel → About Team)
do $$
begin
  if not exists (select 1 from public.about_team_members) then
    insert into public.about_team_members (
      name,
      role,
      focus,
      bio,
      image_url,
      is_public,
      is_founder,
      founder_quote,
      sort_order
    )
    values
      (
        'Asik Ikbal',
        'Founder & CEO',
        'Product vision & merchant partnerships',
        'Spends every week talking with shop owners to make sure Linkos solves real counter-level problems.',
        null,
        true,
        true,
        'Local businesses are the heartbeat of every neighborhood. When we remove the technical barrier between a great shop and its customers, everyone in that community wins.',
        1
      ),
      (
        'Nadia Rahman',
        'Head of Product',
        'Storefront builder & QR workflows',
        'Leads the editing experience, keeping menu updates, pricing changes, and publishing effortless on mobile.',
        null,
        true,
        false,
        null,
        2
      ),
      (
        'Rafid Hasan',
        'Lead Designer',
        'Industry templates & design systems',
        'Crafts every café, salon, auto, and retail template so small shops look crisp from the first visit.',
        null,
        true,
        false,
        null,
        3
      ),
      (
        'Samira Akter',
        'Community & Support',
        'Onboarding & merchant success',
        'Helps local owners set up their catalogs, print QR standees, and get their first WhatsApp orders live.',
        null,
        true,
        false,
        null,
        4
      );
  end if;
end
$$;

-- ------------------------------------------------------------
-- 2. Storage Bucket (`site-assets`) & Manager-only `team/*.webp` Policies
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-assets',
  'site-assets',
  true,
  10485760,
  array['image/webp']
)
on conflict (id) do update
set
  public = true,
  allowed_mime_types = array['image/webp'];

drop policy if exists "linkos_team_media_manager_insert" on storage.objects;
create policy "linkos_team_media_manager_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'site-assets'
    and (storage.foldername(name))[1] = 'team'
    and lower(name) like '%.webp'
    and public.is_linkos_manager()
  );

drop policy if exists "linkos_team_media_manager_update" on storage.objects;
create policy "linkos_team_media_manager_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'site-assets'
    and (storage.foldername(name))[1] = 'team'
    and public.is_linkos_manager()
  )
  with check (
    bucket_id = 'site-assets'
    and (storage.foldername(name))[1] = 'team'
    and lower(name) like '%.webp'
    and public.is_linkos_manager()
  );

drop policy if exists "linkos_team_media_manager_delete" on storage.objects;
create policy "linkos_team_media_manager_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'site-assets'
    and (storage.foldername(name))[1] = 'team'
    and public.is_linkos_manager()
  );

-- ------------------------------------------------------------
-- 3. Global New User Signups Toggle on public.system_settings
--    + Server-Side auth.users BEFORE INSERT Guard
-- ------------------------------------------------------------
create table if not exists public.system_settings (
  id text primary key,
  maintenance_mode boolean not null default false,
  maintenance_message text not null default 'LinkOS is temporarily unavailable while we make improvements. Please check back shortly.',
  allow_new_signups boolean not null default true,
  signups_closed_message text not null default 'New account registrations are temporarily paused. Existing users can still sign in.',
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

alter table public.system_settings
  add column if not exists allow_new_signups boolean not null default true,
  add column if not exists signups_closed_message text not null default 'New account registrations are temporarily paused. Existing users can still sign in.';

alter table public.system_settings enable row level security;
alter table public.system_settings force row level security;

insert into public.system_settings (id, maintenance_mode, allow_new_signups)
values ('global', false, true)
on conflict (id) do nothing;

create or replace function public.guard_linkos_new_signup()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_allow_signups boolean := true;
  v_closed_msg text := 'New account registrations are temporarily paused. Existing users can still sign in.';
  v_email text := lower(btrim(coalesce(new.email, '')));
  v_is_invited_staff boolean := false;
begin
  select
    coalesce(s.allow_new_signups, true),
    coalesce(nullif(btrim(s.signups_closed_message), ''), v_closed_msg)
  into v_allow_signups, v_closed_msg
  from public.system_settings s
  where s.id = 'global'
  limit 1;

  if v_allow_signups is false then
    if v_email <> '' then
      select (
        exists (
          select 1 from public.admins a
          where lower(btrim(coalesce(a.email, ''))) = v_email
            and coalesce(a.is_active, true) is true
        )
        or exists (
          select 1 from public.admin_invites i
          where lower(btrim(coalesce(i.email, ''))) = v_email
            and lower(coalesce(i.status, 'pending')) = 'pending'
        )
      )
      into v_is_invited_staff;
    end if;

    if not v_is_invited_staff then
      raise exception '%', v_closed_msg using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.guard_linkos_new_signup() from public, anon, authenticated;

drop trigger if exists guard_linkos_new_signup_trg on auth.users;
create trigger guard_linkos_new_signup_trg
  before insert on auth.users
  for each row execute function public.guard_linkos_new_signup();

commit;
