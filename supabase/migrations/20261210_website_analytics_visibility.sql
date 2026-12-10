-- Website analytics use websites.id in analytics_events.profile_id.
-- Keep legacy profile analytics working while allowing website-level tracking.
begin;

create or replace function public.owns_linkos_website(p_website_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.websites w
    where w.id::text = p_website_id
      and w.owner_id = auth.uid()
  );
$$;

create or replace function public.is_public_linkos_website_id(p_website_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.websites w
    where w.id::text = p_website_id
      and w.status = 'live'
      and not exists (
        select 1
        from public.profiles p
        where p.user_id = w.owner_id::text
          and p.is_suspended is true
      )
  );
$$;

revoke all on function public.owns_linkos_website(text) from public;
revoke all on function public.is_public_linkos_website_id(text) from public;
grant execute on function public.owns_linkos_website(text) to authenticated;
grant execute on function public.is_public_linkos_website_id(text) to anon, authenticated;

create policy analytics_website_public_insert on public.analytics_events
for insert to anon, authenticated
with check (public.is_public_linkos_website_id(profile_id));

create policy analytics_website_owner_read on public.analytics_events
for select to authenticated
using (public.owns_linkos_website(profile_id));

commit;
