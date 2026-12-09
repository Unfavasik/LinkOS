begin;

-- Account identity is separate from the public business/profile username.
alter table public.user_profiles
  add column if not exists username text;

create unique index if not exists user_profiles_username_lower_uidx
  on public.user_profiles (lower(username))
  where username is not null;

alter table public.user_profiles
  drop constraint if exists user_profiles_username_format;
alter table public.user_profiles
  add constraint user_profiles_username_format
  check (username is null or username ~ '^[a-z0-9-]{4,30}$');

-- Do not add a new page-username constraint or unique index here. Existing
-- installations contain legacy short and duplicate page usernames; changing
-- those public URLs during account migration would be data-destructive. Page
-- username availability continues to be checked by its existing RPC.

-- Persist the chosen username even when email confirmation means the client
-- does not receive a session immediately after sign-up.
create or replace function public.handle_linkos_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- The auth trigger runs without a JWT, while the existing user_profiles
  -- guard intentionally requires auth.uid(). Set the new user's subject only
  -- for this transaction so the guard can validate the insert normally.
  perform set_config('request.jwt.claim.sub', new.id::text, true);

  insert into public.user_profiles (user_id, username, email, display_name, role)
  values (
    new.id::text,
    nullif(new.raw_user_meta_data ->> 'username', ''),
    new.email,
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    'user'
  )
  on conflict (user_id) do update
    set username = coalesce(public.user_profiles.username, excluded.username),
        email = coalesce(public.user_profiles.email, excluded.email),
        display_name = coalesce(public.user_profiles.display_name, excluded.display_name);
  return new;
end;
$$;

drop trigger if exists on_linkos_auth_user_created on auth.users;
create trigger on_linkos_auth_user_created
after insert on auth.users
for each row execute function public.handle_linkos_new_auth_user();

revoke execute on function public.handle_linkos_new_auth_user() from public, anon, authenticated;

-- Account usernames are checked against the account namespace. Public page
-- usernames remain in profiles.username and are intentionally a separate field.
create or replace function public.is_linkos_account_username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select trim(p_username) ~ '^[a-z0-9-]{4,30}$'
    and not exists (
      select 1 from public.user_profiles up
      where lower(up.username) = lower(trim(p_username))
    );
$$;

-- A business website slug is a third, separate identity. It cannot collide
-- with another website, a public profile page, or an account username.
create or replace function public.is_linkos_slug_available(p_slug text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select trim(p_slug) ~ '^[a-z0-9-]{4,60}$'
    and not exists (
      select 1 from public.websites w
      where lower(w.slug) = lower(trim(p_slug))
    )
    and not exists (
      select 1 from public.profiles p
      where lower(p.username) = lower(trim(p_slug))
    )
    and not exists (
      select 1 from public.user_profiles up
      where lower(up.username) = lower(trim(p_slug))
    );
$$;

revoke all on function public.is_linkos_account_username_available(text) from public;
grant execute on function public.is_linkos_account_username_available(text) to anon, authenticated;
grant execute on function public.is_linkos_slug_available(text) to authenticated;

commit;
