-- LinkOS server-side account deletion workflow and public slug resolution.
-- Compatible with the deployed schema; intentionally avoids optional tables.
begin;

create table if not exists public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  email text,
  username text,
  business_name text,
  reason text,
  details text,
  status text not null default 'pending' check (status in ('pending', 'cancelled', 'completed')),
  requested_at timestamptz not null default now(),
  scheduled_purge_at timestamptz not null default (now() + interval '7 days'),
  cancelled_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists account_deletion_one_pending_per_user
  on public.account_deletion_requests (user_id)
  where status = 'pending';

create index if not exists account_deletion_pending_purge_idx
  on public.account_deletion_requests (scheduled_purge_at)
  where status = 'pending';

alter table public.account_deletion_requests enable row level security;
drop policy if exists account_deletion_select_own on public.account_deletion_requests;
create policy account_deletion_select_own
  on public.account_deletion_requests
  for select to authenticated
  using (user_id = (select auth.uid())::text or public.is_linkos_manager());
grant select on public.account_deletion_requests to authenticated;

create or replace function public.request_account_deletion(p_reason text default null, p_details text default null)
returns public.account_deletion_requests
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid text := (select auth.uid())::text;
  v_existing public.account_deletion_requests;
  v_result public.account_deletion_requests;
  v_email text;
  v_username text;
  v_business text;
begin
  if v_uid is null or v_uid = '' then
    raise exception 'Authentication is required to request account deletion.' using errcode = '28000';
  end if;

  select * into v_existing from public.account_deletion_requests
   where user_id = v_uid and status = 'pending' limit 1;
  if found then return v_existing; end if;

  select email, username, business_name into v_email, v_username, v_business
    from public.profiles where user_id = v_uid order by updated_at desc nulls last limit 1;
  if v_email is null then select email into v_email from auth.users where id = (select auth.uid()); end if;

  insert into public.account_deletion_requests(user_id, email, username, business_name, reason, details)
  values (v_uid, v_email, v_username, v_business,
    left(nullif(trim(coalesce(p_reason, '')), ''), 160),
    left(nullif(trim(coalesce(p_details, '')), ''), 1000))
  returning * into v_result;

  update public.profiles set is_published = false, updated_at = now() where user_id = v_uid;
  update public.websites set status = 'draft', updated_at = now() where owner_id::text = v_uid and status = 'live';
  return v_result;
end;
$$;

create or replace function public.cancel_account_deletion()
returns public.account_deletion_requests
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid text := (select auth.uid())::text;
  v_result public.account_deletion_requests;
begin
  if v_uid is null or v_uid = '' then raise exception 'Authentication is required.' using errcode = '28000'; end if;
  update public.account_deletion_requests
     set status = 'cancelled', cancelled_at = now(), updated_at = now()
   where user_id = v_uid and status = 'pending' and scheduled_purge_at > now()
   returning * into v_result;
  if not found then raise exception 'No active account deletion request found within the cancellation window.' using errcode = 'P0001'; end if;
  update public.profiles set is_published = true, updated_at = now() where user_id = v_uid;
  return v_result;
end;
$$;

create or replace function public.purge_expired_account_deletions()
returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  v_req record;
  v_profile_ids text[];
  v_website_ids text[];
  v_owner_ids text[];
  v_purged integer := 0;
begin
  if auth.role() not in ('service_role', 'postgres') and not public.is_linkos_manager() then
    raise exception 'Admin or service role required to run permanent data purge.' using errcode = '42501';
  end if;

  for v_req in select id, user_id from public.account_deletion_requests
    where status = 'pending' and scheduled_purge_at <= now() for update skip locked loop
    select coalesce(array_agg(id), '{}'::text[]) into v_profile_ids from public.profiles where user_id = v_req.user_id;
    select coalesce(array_agg(id::text), '{}'::text[]) into v_website_ids from public.websites where owner_id::text = v_req.user_id;
    v_owner_ids := v_profile_ids || v_website_ids;

    if coalesce(array_length(v_owner_ids, 1), 0) > 0 then
      delete from public.products where profile_id = any(v_owner_ids);
      delete from public.links where profile_id = any(v_owner_ids);
      delete from public.orders where profile_id = any(v_owner_ids);
      delete from public.customers where profile_id = any(v_owner_ids);
      delete from public.analytics_events where profile_id = any(v_owner_ids);
      delete from public.queue_entries where profile_id = any(v_owner_ids);
    end if;

    delete from public.websites where owner_id::text = v_req.user_id;
    delete from public.user_notifications where recipient_id = v_req.user_id;
    delete from public.support_tickets where user_id::text = v_req.user_id;
    delete from public.feedback where user_id::text = v_req.user_id;
    delete from public.saved_templates where user_id = v_req.user_id;
    delete from public.needle_chats where user_id = v_req.user_id;
    delete from public.profiles where user_id = v_req.user_id;
    delete from public.user_profiles where user_id = v_req.user_id;
    update public.account_deletion_requests set status = 'completed', completed_at = now(), updated_at = now() where id = v_req.id;
    v_purged := v_purged + 1;
  end loop;
  return v_purged;
end;
$$;

revoke all on function public.request_account_deletion(text, text) from public, anon;
grant execute on function public.request_account_deletion(text, text) to authenticated;
revoke all on function public.cancel_account_deletion() from public, anon;
grant execute on function public.cancel_account_deletion() to authenticated;
revoke all on function public.purge_expired_account_deletions() from public, anon;
grant execute on function public.purge_expired_account_deletions() to authenticated, service_role;

create or replace function public.resolve_linkos_public_slug(p_slug text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  v_slug text := lower(btrim(coalesce(p_slug, '')));
  v_data jsonb;
begin
  if length(v_slug) < 3 or length(v_slug) > 60 or v_slug !~ '^[a-z0-9][a-z0-9_-]*$' then return null; end if;
  if v_slug = any(array['dashboard','login','signup','onboarding','api','admin','auth','settings','templates','pricing','site','features','about','contact','support','help','legal','privacy','terms','feedback','assets','images']) then return null; end if;

  select to_jsonb(w) into v_data from public.public_websites w
    where lower(btrim(coalesce(w.slug, ''))) = v_slug limit 1;
  if v_data is not null then return jsonb_build_object('kind','website','slug',v_slug,'data',v_data); end if;

  select to_jsonb(p) into v_data from public.public_profiles p
    where lower(btrim(coalesce(p.username, ''))) = v_slug limit 1;
  if v_data is not null then return jsonb_build_object('kind','profile','slug',v_slug,'data',v_data); end if;
  return null;
end;
$$;
revoke all on function public.resolve_linkos_public_slug(text) from public, anon, authenticated;
grant execute on function public.resolve_linkos_public_slug(text) to anon, authenticated;

commit;
