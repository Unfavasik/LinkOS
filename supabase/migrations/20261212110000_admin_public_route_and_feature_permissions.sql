begin;

-- public_profiles/public_websites are security-invoker views. Their plan-gate
-- helper must therefore be executable by the roles that read the views. The
-- helper returns only a boolean and does not expose private rows or mutation.
grant execute on function public.linkos_public_feature(text, text) to anon, authenticated;

-- Resolve suspended slugs to a deliberately minimal status payload. This lets
-- the renderer show a clear suspension message without exposing profile data,
-- owner IDs, drafts, or private website content.
create or replace function public.resolve_linkos_public_slug(p_slug text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_slug text := lower(btrim(coalesce(p_slug, '')));
  v_data jsonb;
begin
  if length(v_slug) < 3 or length(v_slug) > 60 or v_slug !~ '^[a-z0-9][a-z0-9_-]*$' then
    return null;
  end if;
  if v_slug = any(array['dashboard','login','signup','onboarding','api','admin','auth','settings','templates','pricing','site','features','about','contact','support','help','legal','privacy','terms','feedback','assets','images']) then
    return null;
  end if;

  select to_jsonb(w) into v_data
  from public.public_websites w
  where lower(btrim(coalesce(w.slug, ''))) = v_slug
  limit 1;
  if v_data is not null then
    return jsonb_build_object('kind', 'website', 'slug', v_slug, 'data', v_data);
  end if;

  select to_jsonb(p) into v_data
  from public.public_profiles p
  where lower(btrim(coalesce(p.username, ''))) = v_slug
  limit 1;
  if v_data is not null then
    return jsonb_build_object('kind', 'profile', 'slug', v_slug, 'data', v_data);
  end if;

  if exists (
    select 1 from public.websites w
    where lower(btrim(coalesce(w.slug, ''))) = v_slug
      and exists (select 1 from public.profiles p where p.user_id = w.owner_id::text and p.is_suspended is true)
  ) or exists (
    select 1 from public.profiles p
    where lower(btrim(coalesce(p.username, ''))) = v_slug
      and p.is_suspended is true
  ) then
    return jsonb_build_object('kind', 'suspended', 'slug', v_slug);
  end if;

  return null;
end; $$;
revoke all on function public.resolve_linkos_public_slug(text) from public;
grant execute on function public.resolve_linkos_public_slug(text) to anon, authenticated;

commit;
