-- Resolve all safely fixable Supabase Security Advisor findings without
-- weakening RLS or breaking any public/dashboard/admin flow:
--   1. Convert public.public_queue_entries from a SECURITY DEFINER view
--      (ERROR security_definer_view) into a security_invoker = true view backed
--      by a trigger-synced, PII-free public.public_queue_display table (no
--      customer_phone column physically exists in the public table).
--   2. Switch public.linkos_public_feature(text, text) to SECURITY INVOKER
--      (public.plan_catalog already exposes active plans via RLS) and restrict
--      EXECUTE to authenticated (only authenticated RLS policies invoke it).
--   3. Revoke unnecessary EXECUTE privileges on SECURITY DEFINER functions that
--      are trigger-only, unused legacy duplicates, or require auth.uid().

-- 1. PII-free mirror table + security_invoker view for public_queue_entries
create table if not exists public.public_queue_display (
  id text primary key references public.queue_entries(id) on delete cascade,
  profile_id text not null,
  token integer,
  customer_name text,
  customer_photo text,
  service_name text,
  service_minutes integer default 0,
  service_price numeric default 0,
  status text default 'waiting'::text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create index if not exists public_queue_display_profile_created_token_idx
  on public.public_queue_display (profile_id, created_at, token);

alter table public.public_queue_display enable row level security;
alter table public.public_queue_display force row level security;

drop policy if exists public_queue_display_public_select on public.public_queue_display;
create policy public_queue_display_public_select
  on public.public_queue_display
  for select
  to anon, authenticated
  using (
    public.is_public_linkos_profile(profile_id)
    or public.is_public_linkos_website_id(profile_id)
  );

revoke all on table public.public_queue_display from public, anon, authenticated;
grant select on table public.public_queue_display to anon, authenticated;

insert into public.public_queue_display (
  id,
  profile_id,
  token,
  customer_name,
  customer_photo,
  service_name,
  service_minutes,
  service_price,
  status,
  created_at,
  updated_at
)
select
  q.id,
  q.profile_id,
  q.token,
  q.customer_name,
  q.customer_photo,
  q.service_name,
  q.service_minutes,
  q.service_price,
  q.status,
  q.created_at,
  q.updated_at
from public.queue_entries q
on conflict (id) do update set
  profile_id = excluded.profile_id,
  token = excluded.token,
  customer_name = excluded.customer_name,
  customer_photo = excluded.customer_photo,
  service_name = excluded.service_name,
  service_minutes = excluded.service_minutes,
  service_price = excluded.service_price,
  status = excluded.status,
  created_at = excluded.created_at,
  updated_at = excluded.updated_at;

create or replace function public.sync_public_queue_display()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if tg_op = 'DELETE' then
    delete from public.public_queue_display where id = old.id;
    return old;
  end if;

  insert into public.public_queue_display (
    id,
    profile_id,
    token,
    customer_name,
    customer_photo,
    service_name,
    service_minutes,
    service_price,
    status,
    created_at,
    updated_at
  )
  values (
    new.id,
    new.profile_id,
    new.token,
    new.customer_name,
    new.customer_photo,
    new.service_name,
    new.service_minutes,
    new.service_price,
    new.status,
    new.created_at,
    new.updated_at
  )
  on conflict (id) do update set
    profile_id = excluded.profile_id,
    token = excluded.token,
    customer_name = excluded.customer_name,
    customer_photo = excluded.customer_photo,
    service_name = excluded.service_name,
    service_minutes = excluded.service_minutes,
    service_price = excluded.service_price,
    status = excluded.status,
    created_at = excluded.created_at,
    updated_at = excluded.updated_at;

  return new;
end;
$function$;

revoke all on function public.sync_public_queue_display() from public, anon, authenticated;

drop trigger if exists sync_public_queue_display_trg on public.queue_entries;
create trigger sync_public_queue_display_trg
  after insert or update or delete on public.queue_entries
  for each row execute function public.sync_public_queue_display();

drop view if exists public.public_queue_entries;
create view public.public_queue_entries
  with (security_invoker = true)
as
select
  id,
  profile_id,
  token,
  customer_name,
  customer_photo,
  service_name,
  service_minutes,
  service_price,
  status,
  created_at,
  updated_at
from public.public_queue_display;

revoke all on table public.public_queue_entries from public, anon, authenticated;
grant select on table public.public_queue_entries to anon, authenticated;

-- 2. Convert public.linkos_public_feature to SECURITY INVOKER (reads public plan_catalog via RLS)
create or replace function public.linkos_public_feature(p_plan text, p_keyword text)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $function$
  with params as (
    select
      pg_catalog.lower(pg_catalog.btrim(coalesce(p_plan, 'free'))) as plan_slug,
      pg_catalog.lower(pg_catalog.btrim(coalesce(p_keyword, ''))) as kw
  ),
  direct_features as (
    select pc.features
    from public.plan_catalog pc
    join params p on pc.slug = p.plan_slug
    where p.kw <> ''
    limit 1
  ),
  starter_features as (
    select pc.features
    from public.plan_catalog pc
    where pc.slug = 'starter'
    limit 1
  )
  select
    p.kw <> ''
    and (
      exists (
        select 1
        from direct_features df,
             pg_catalog.jsonb_array_elements_text(coalesce(df.features, '[]'::jsonb)) as f(val)
        where pg_catalog.lower(f.val) like '%' || p.kw || '%'
      )
      or (
        exists (
          select 1
          from direct_features df,
               pg_catalog.jsonb_array_elements_text(coalesce(df.features, '[]'::jsonb)) as f(val)
          where pg_catalog.lower(f.val) like '%everything in starter%'
        )
        and exists (
          select 1
          from starter_features sf,
               pg_catalog.jsonb_array_elements_text(coalesce(sf.features, '[]'::jsonb)) as f(val)
          where pg_catalog.lower(f.val) like '%' || p.kw || '%'
        )
      )
    )
  from params p;
$function$;

revoke all on function public.linkos_public_feature(text, text) from public, anon;
grant execute on function public.linkos_public_feature(text, text) to authenticated;

-- 3. Revoke unnecessary SECURITY DEFINER EXECUTE grants
revoke execute on function public.linkos_plan_can_remove_branding(text) from public, anon, authenticated;
revoke execute on function public.is_linkos_account_username_available(text) from public, anon, authenticated;
revoke execute on function public.toggle_feedback_vote(uuid) from anon;
revoke execute on function public.owns_linkos_website(text) from anon;
