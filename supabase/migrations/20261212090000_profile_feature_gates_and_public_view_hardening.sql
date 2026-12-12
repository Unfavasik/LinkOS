-- LinkOS profile feature gates and public-view hardening
-- Compatible with the currently deployed LinkOS schema.
-- This migration intentionally does not reference optional website_* tables.

begin;

-- Keep plan feature matching server-side and never expose internal helpers as RPCs.
create or replace function public.linkos_public_feature(p_plan text, p_keyword text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.linkos_plan_allows_feature(p_plan, p_keyword)
$$;
revoke all on function public.linkos_public_feature(text, text) from public, anon, authenticated;

-- Sanitize profile fields before they are stored. The client may send any JSON,
-- but non-entitled data is removed at the database boundary.
create or replace function public.guard_linkos_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan text;
begin
  if public.is_linkos_manager() then
    return new;
  end if;
  if auth.uid() is null then
    raise exception 'A signed-in LinkOS account is required';
  end if;

  if tg_op = 'INSERT' then
    new.user_id := auth.uid()::text;
    new.role := 'user';
    new.plan := 'free';
    new.verified := false;
    new.is_suspended := false;
  else
    new.id := old.id;
    new.user_id := old.user_id;
    new.role := old.role;
    new.plan := old.plan;
    new.verified := old.verified;
    new.is_suspended := old.is_suspended;
    new.created_at := old.created_at;
  end if;

  v_plan := public.linkos_resolve_user_plan(new.user_id);

  if not public.linkos_public_feature(v_plan, 'gallery') then
    new.gallery := '[]'::jsonb;
  end if;
  if not public.linkos_public_feature(v_plan, 'review') then
    new.reviews := '[]'::jsonb;
  end if;
  if not public.linkos_public_feature(v_plan, 'social') then
    new.social_links := '[]'::jsonb;
    new.instagram := null;
    new.facebook := null;
    new.youtube := null;
    new.twitter := null;
    new.custom_links := '[]'::jsonb;
  end if;
  if not public.linkos_public_feature(v_plan, 'whatsapp')
     and not public.linkos_public_feature(v_plan, 'booking') then
    new.whatsapp := null;
    new.whatsapp_message := null;
    new.whatsapp_enabled := false;
    new.queue_enabled := false;
    if jsonb_typeof(new.quick_actions) = 'array' then
      new.quick_actions := (
        select coalesce(jsonb_agg(item), '[]'::jsonb)
        from jsonb_array_elements(new.quick_actions) item
        where lower(trim(item #>> '{}')) not in ('whatsapp', 'booking', 'book now')
      );
    end if;
  end if;

  return new;
end;
$$;

-- Replace the existing trigger definition in-place.
drop trigger if exists guard_linkos_profile_fields_trg on public.profiles;
create trigger guard_linkos_profile_fields_trg
before insert or update on public.profiles
for each row execute function public.guard_linkos_profile_fields();

-- Analytics are a paid feature: owners can only read analytics when their
-- authoritative plan catalog grants an analytics feature. Public event inserts
-- remain available for published pages.
drop policy if exists analytics_owner_read on public.analytics_events;
create policy analytics_owner_read on public.analytics_events
for select to authenticated
using (
  exists (
    select 1
    from public.profiles p
    where p.id = analytics_events.profile_id
      and p.user_id = auth.uid()::text
      and public.linkos_public_feature(public.linkos_resolve_user_plan(p.user_id), 'analytics')
  )
);

-- Public profile projection: use invoker security so RLS is evaluated as the
-- requesting role, and strip plan-gated values at the view boundary as well.
create or replace view public.public_profiles
with (security_invoker = true, security_barrier = true)
as
select
  id,
  null::text as user_id,
  business_name,
  username,
  category,
  description,
  logo_url,
  cover_url,
  avatar_url,
  bio,
  case when public.linkos_public_feature(plan, 'contact') then business_hours else '[]'::jsonb end as business_hours,
  case when public.linkos_public_feature(plan, 'gallery') then gallery else '[]'::jsonb end as gallery,
  stats,
  service_tags,
  phone,
  case when public.linkos_public_feature(plan, 'whatsapp') or public.linkos_public_feature(plan, 'booking') then whatsapp else null end as whatsapp,
  case when public.linkos_public_feature(plan, 'whatsapp') or public.linkos_public_feature(plan, 'booking') then whatsapp_message else null end as whatsapp_message,
  email,
  website,
  address,
  city,
  state,
  country,
  theme,
  accent_color,
  button_style,
  font_family,
  theme_mode,
  template_id,
  layout,
  case when public.linkos_public_feature(plan, 'whatsapp') or public.linkos_public_feature(plan, 'booking') then whatsapp_enabled else false end as whatsapp_enabled,
  plan,
  verified,
  case when public.linkos_public_feature(plan, 'social') then instagram else null end as instagram,
  case when public.linkos_public_feature(plan, 'social') then facebook else null end as facebook,
  case when public.linkos_public_feature(plan, 'social') then youtube else null end as youtube,
  case when public.linkos_public_feature(plan, 'contact') then google_maps_url else null end as google_maps_url,
  case when public.linkos_public_feature(plan, 'social') then custom_links else '[]'::jsonb end as custom_links,
  case when public.linkos_public_feature(plan, 'booking') then queue_enabled else false end as queue_enabled,
  services,
  service_details,
  case when public.linkos_public_feature(plan, 'review') then reviews else '[]'::jsonb end as reviews,
  case when public.linkos_public_feature(plan, 'social') then social_links else '[]'::jsonb end as social_links,
  case when public.linkos_public_feature(plan, 'booking') or public.linkos_public_feature(plan, 'whatsapp') then quick_actions else '[]'::jsonb end as quick_actions,
  created_at,
  updated_at
from public.profiles
where is_published is true
  and coalesce(is_suspended, false) is false;

grant select on public.public_profiles to anon, authenticated;

-- Public websites must not leak private identity or gated profile payloads.
-- The content object is deliberately reduced by key; unknown future keys remain
-- available, while known sensitive feature keys are stripped when unavailable.
create or replace view public.public_websites
with (security_invoker = true, security_barrier = true)
as
select
  w.id,
  w.template_id,
  w.name,
  w.slug,
  w.status,
  (
    case
      when public.linkos_public_feature(public.linkos_resolve_user_plan(w.owner_id::text), 'gallery')
        then coalesce(w.content, '{}'::jsonb)
      else coalesce(w.content, '{}'::jsonb) - 'gallery'
    end
    - 'id' - 'user_id' - 'owner_id' - 'owner_email' - 'role' - 'is_suspended' - 'is_published'
    || jsonb_build_object('plan', public.linkos_resolve_user_plan(w.owner_id::text))
  ) as content,
  w.created_at,
  w.updated_at
from public.websites w
where w.status = 'live'
  and not exists (
    select 1 from public.profiles p
    where p.user_id = w.owner_id::text and p.is_suspended is true
  );

grant select on public.public_websites to anon, authenticated;

commit;
