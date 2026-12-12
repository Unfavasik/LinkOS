-- LinkOS: Persist signup onboarding personalization answers on public.user_profiles
-- so verified Admin staff can inspect them in Admin Panel -> Users -> View.
--
-- Safe & idempotent:
-- 1. Adds signup_persona, signup_interests, referral_source, onboarding_completed_at
--    to public.user_profiles.
-- 2. Keeps FORCE ROW LEVEL SECURITY and least-privilege policies intact
--    (users can only read/update their own row; verified staff can read all rows).
-- 3. Sanitizes & bounds onboarding inputs server-side inside
--    public.guard_linkos_user_profile_fields() while keeping user_id/role locked.
-- 4. Mirrors auth.users.raw_user_meta_data (persona, interests, heard_from) into
--    public.user_profiles on both account creation and metadata updates, and
--    backfills existing users who already answered onboarding during signup.

begin;

-- 1. Add onboarding columns to public.user_profiles
alter table public.user_profiles
  add column if not exists signup_persona text,
  add column if not exists signup_interests text[] not null default '{}'::text[],
  add column if not exists referral_source text,
  add column if not exists onboarding_completed_at timestamptz;

alter table public.user_profiles enable row level security;
alter table public.user_profiles force row level security;

-- Ensure verified staff read policy exists (idempotent)
do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'user_profiles'
      and policyname = 'user_profiles_staff_read'
  ) then
    execute 'create policy user_profiles_staff_read on public.user_profiles for select to authenticated using (public.is_linkos_staff())';
  end if;
end $$;

-- 2. Helper to sanitize & bound signup_interests arrays (max 16 unique trimmed items, <= 64 chars each)
create or replace function public.sanitize_linkos_signup_interests(p_raw text[])
returns text[]
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    array(
      select item
      from (
        select distinct on (lower(trimmed)) trimmed as item, ord
        from (
          select left(btrim(val), 64) as trimmed, ord
          from unnest(coalesce(p_raw, '{}'::text[])) with ordinality as t(val, ord)
          where val is not null and btrim(val) <> ''
        ) s
        order by lower(trimmed), ord
      ) dedup
      order by ord
      limit 16
    ),
    '{}'::text[]
  );
$$;

revoke all on function public.sanitize_linkos_signup_interests(text[]) from public, anon, authenticated;

-- 3. Helper to extract text[] from auth.users.raw_user_meta_data -> 'interests'
create or replace function public.extract_linkos_meta_interests(p_meta jsonb)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select case
    when p_meta is not null and jsonb_typeof(p_meta -> 'interests') = 'array' then
      public.sanitize_linkos_signup_interests(
        array(
          select jsonb_array_elements_text(p_meta -> 'interests')
        )
      )
    else '{}'::text[]
  end;
$$;

revoke all on function public.extract_linkos_meta_interests(jsonb) from public, anon, authenticated;

-- 4. Upgrade guard_linkos_user_profile_fields() to also sanitize onboarding fields
--    while keeping privilege-bearing columns locked for non-managers.
create or replace function public.guard_linkos_user_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Normalize and bound onboarding fields for every write
  new.signup_persona := nullif(left(btrim(coalesce(new.signup_persona, '')), 64), '');
  new.referral_source := nullif(left(btrim(coalesce(new.referral_source, '')), 120), '');
  new.signup_interests := public.sanitize_linkos_signup_interests(new.signup_interests);

  if new.onboarding_completed_at is null
     and (
       new.signup_persona is not null
       or cardinality(new.signup_interests) > 0
       or new.referral_source is not null
     ) then
    new.onboarding_completed_at := now();
  end if;

  if public.is_linkos_manager() then
    return new;
  end if;

  if auth.uid() is null then
    raise exception 'A signed-in LinkOS account is required';
  end if;

  if tg_op = 'INSERT' then
    new.user_id := auth.uid()::text;
    new.role := 'user'::public.user_role;
  else
    new.user_id := old.user_id;
    new.role := old.role;
    new.created_at := old.created_at;
    -- Never let a subsequent profile save accidentally wipe already-captured onboarding data
    if new.signup_persona is null and old.signup_persona is not null then
      new.signup_persona := old.signup_persona;
    end if;
    if cardinality(new.signup_interests) = 0 and cardinality(old.signup_interests) > 0 then
      new.signup_interests := old.signup_interests;
    end if;
    if new.referral_source is null and old.referral_source is not null then
      new.referral_source := old.referral_source;
    end if;
    if new.onboarding_completed_at is null and old.onboarding_completed_at is not null then
      new.onboarding_completed_at := old.onboarding_completed_at;
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.guard_linkos_user_profile_fields() from public, anon, authenticated;

drop trigger if exists guard_linkos_user_profile_fields on public.user_profiles;
create trigger guard_linkos_user_profile_fields
before insert or update on public.user_profiles
for each row execute function public.guard_linkos_user_profile_fields();

-- 5. Update auth.users INSERT trigger so initial signup metadata populates user_profiles
create or replace function public.handle_linkos_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_persona text;
  v_interests text[];
  v_referral text;
  v_completed_at timestamptz;
begin
  perform set_config('request.jwt.claim.sub', new.id::text, true);

  v_persona := nullif(left(btrim(coalesce(new.raw_user_meta_data ->> 'persona', '')), 64), '');
  v_interests := public.extract_linkos_meta_interests(new.raw_user_meta_data);
  v_referral := nullif(left(btrim(coalesce(new.raw_user_meta_data ->> 'heard_from', '')), 120), '');
  if v_persona is not null or cardinality(v_interests) > 0 or v_referral is not null then
    v_completed_at := now();
  end if;

  insert into public.user_profiles (
    user_id,
    username,
    email,
    display_name,
    role,
    signup_persona,
    signup_interests,
    referral_source,
    onboarding_completed_at
  )
  values (
    new.id::text,
    nullif(new.raw_user_meta_data ->> 'username', ''),
    new.email,
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    'user'::public.user_role,
    v_persona,
    coalesce(v_interests, '{}'::text[]),
    v_referral,
    v_completed_at
  )
  on conflict (user_id) do update
    set username = coalesce(public.user_profiles.username, excluded.username),
        email = coalesce(public.user_profiles.email, excluded.email),
        display_name = coalesce(public.user_profiles.display_name, excluded.display_name),
        signup_persona = coalesce(excluded.signup_persona, public.user_profiles.signup_persona),
        signup_interests = case
          when cardinality(excluded.signup_interests) > 0 then excluded.signup_interests
          else public.user_profiles.signup_interests
        end,
        referral_source = coalesce(excluded.referral_source, public.user_profiles.referral_source),
        onboarding_completed_at = coalesce(public.user_profiles.onboarding_completed_at, excluded.onboarding_completed_at);

  return new;
end;
$$;

revoke all on function public.handle_linkos_new_auth_user() from public, anon, authenticated;

-- 6. Mirror auth.users raw_user_meta_data updates (Step 2 of signup) into public.user_profiles
create or replace function public.handle_linkos_auth_user_metadata_sync()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_persona text;
  v_interests text[];
  v_referral text;
  v_completed_at timestamptz;
begin
  if new.raw_user_meta_data is not distinct from old.raw_user_meta_data then
    return new;
  end if;

  v_persona := nullif(left(btrim(coalesce(new.raw_user_meta_data ->> 'persona', '')), 64), '');
  v_interests := public.extract_linkos_meta_interests(new.raw_user_meta_data);
  v_referral := nullif(left(btrim(coalesce(new.raw_user_meta_data ->> 'heard_from', '')), 120), '');

  if v_persona is null and cardinality(v_interests) = 0 and v_referral is null then
    return new;
  end if;

  v_completed_at := now();
  perform set_config('request.jwt.claim.sub', new.id::text, true);

  insert into public.user_profiles (
    user_id,
    username,
    email,
    display_name,
    role,
    signup_persona,
    signup_interests,
    referral_source,
    onboarding_completed_at
  )
  values (
    new.id::text,
    nullif(new.raw_user_meta_data ->> 'username', ''),
    new.email,
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    'user'::public.user_role,
    v_persona,
    coalesce(v_interests, '{}'::text[]),
    v_referral,
    v_completed_at
  )
  on conflict (user_id) do update
    set signup_persona = coalesce(excluded.signup_persona, public.user_profiles.signup_persona),
        signup_interests = case
          when cardinality(excluded.signup_interests) > 0 then excluded.signup_interests
          else public.user_profiles.signup_interests
        end,
        referral_source = coalesce(excluded.referral_source, public.user_profiles.referral_source),
        onboarding_completed_at = coalesce(public.user_profiles.onboarding_completed_at, excluded.onboarding_completed_at),
        updated_at = now();

  return new;
end;
$$;

revoke all on function public.handle_linkos_auth_user_metadata_sync() from public, anon, authenticated;

drop trigger if exists on_linkos_auth_user_metadata_updated on auth.users;
create trigger on_linkos_auth_user_metadata_updated
after update of raw_user_meta_data on auth.users
for each row execute function public.handle_linkos_auth_user_metadata_sync();

-- 7. Backfill any existing users who already saved onboarding answers in auth.users metadata
do $$
declare
  r record;
  v_persona text;
  v_interests text[];
  v_referral text;
begin
  for r in
    select
      u.id::text as uid,
      u.email,
      u.created_at,
      u.raw_user_meta_data
    from auth.users u
    where u.raw_user_meta_data is not null
      and (
        nullif(btrim(coalesce(u.raw_user_meta_data ->> 'persona', '')), '') is not null
        or nullif(btrim(coalesce(u.raw_user_meta_data ->> 'heard_from', '')), '') is not null
        or jsonb_typeof(u.raw_user_meta_data -> 'interests') = 'array'
      )
  loop
    v_persona := nullif(left(btrim(coalesce(r.raw_user_meta_data ->> 'persona', '')), 64), '');
    v_interests := public.extract_linkos_meta_interests(r.raw_user_meta_data);
    v_referral := nullif(left(btrim(coalesce(r.raw_user_meta_data ->> 'heard_from', '')), 120), '');

    if v_persona is not null or cardinality(v_interests) > 0 or v_referral is not null then
      perform set_config('request.jwt.claim.sub', r.uid, true);

      update public.user_profiles
      set signup_persona = coalesce(signup_persona, v_persona),
          signup_interests = case
            when cardinality(signup_interests) > 0 then signup_interests
            else coalesce(v_interests, '{}'::text[])
          end,
          referral_source = coalesce(referral_source, v_referral),
          onboarding_completed_at = coalesce(onboarding_completed_at, r.created_at, now())
      where user_id = r.uid;
    end if;
  end loop;
end $$;

commit;
