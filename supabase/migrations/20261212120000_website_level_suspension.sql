begin;

alter table public.websites add column if not exists is_suspended boolean not null default false;
alter table public.websites add column if not exists suspended_at timestamptz;
alter table public.websites add column if not exists suspended_by text;

create index if not exists websites_suspended_idx on public.websites (is_suspended) where is_suspended is true;

-- Only managers/admins can change the website moderation fields. Owners retain
-- normal website editing but cannot self-suspend/unsuspend or forge audit data.
create or replace function public.guard_linkos_website_moderation_fields()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_linkos_manager() then
    new.is_suspended := old.is_suspended;
    new.suspended_at := old.suspended_at;
    new.suspended_by := old.suspended_by;
  elsif new.is_suspended is true and old.is_suspended is not true then
    new.suspended_at := coalesce(new.suspended_at, now());
    new.suspended_by := coalesce(new.suspended_by, (select auth.uid())::text);
  elsif new.is_suspended is not true and old.is_suspended is true then
    new.suspended_at := null;
    new.suspended_by := null;
  end if;
  return new;
end; $$;
drop trigger if exists guard_linkos_website_moderation_fields_trg on public.websites;
create trigger guard_linkos_website_moderation_fields_trg before update on public.websites for each row execute function public.guard_linkos_website_moderation_fields();
revoke all on function public.guard_linkos_website_moderation_fields() from public, anon, authenticated;

-- Public website projection must hide individually suspended websites.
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
  and coalesce(w.is_suspended, false) is false
  and not exists (
    select 1 from public.profiles p
    where p.user_id = w.owner_id::text and p.is_suspended is true
  );

grant select on public.public_websites to anon, authenticated;

-- Include website-level suspension in the minimal public route status.
create or replace function public.resolve_linkos_public_slug(p_slug text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_slug text := lower(btrim(coalesce(p_slug, ''))); v_data jsonb;
begin
  if length(v_slug) < 3 or length(v_slug) > 60 or v_slug !~ '^[a-z0-9][a-z0-9_-]*$' then return null; end if;
  if v_slug = any(array['dashboard','login','signup','onboarding','api','admin','auth','settings','templates','pricing','site','features','about','contact','support','help','legal','privacy','terms','feedback','assets','images']) then return null; end if;
  select to_jsonb(w) into v_data from public.public_websites w where lower(btrim(coalesce(w.slug, ''))) = v_slug limit 1;
  if v_data is not null then return jsonb_build_object('kind','website','slug',v_slug,'data',v_data); end if;
  select to_jsonb(p) into v_data from public.public_profiles p where lower(btrim(coalesce(p.username, ''))) = v_slug limit 1;
  if v_data is not null then return jsonb_build_object('kind','profile','slug',v_slug,'data',v_data); end if;
  if exists (select 1 from public.websites w where lower(btrim(coalesce(w.slug, ''))) = v_slug and (w.is_suspended is true or exists (select 1 from public.profiles p where p.user_id = w.owner_id::text and p.is_suspended is true))) or exists (select 1 from public.profiles p where lower(btrim(coalesce(p.username, ''))) = v_slug and p.is_suspended is true) then
    return jsonb_build_object('kind','suspended','slug',v_slug);
  end if;
  return null;
end; $$;
revoke all on function public.resolve_linkos_public_slug(text) from public;
grant execute on function public.resolve_linkos_public_slug(text) to anon, authenticated;

commit;
