begin;

-- The auth trigger runs without a JWT, while the existing user_profiles
-- guard intentionally requires auth.uid(). Set the new user's subject only
-- for this transaction so the guard can validate the insert normally.
create or replace function public.handle_linkos_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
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

commit;
