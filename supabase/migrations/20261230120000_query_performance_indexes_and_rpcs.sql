begin;

-- Targeted indexes for hot filters & joins
create index if not exists idx_orders_profile_created_at
  on public.orders (profile_id, created_at desc);

create index if not exists idx_analytics_events_profile_type_created
  on public.analytics_events (profile_id, event_type, created_at desc);

create index if not exists idx_websites_owner_updated_at
  on public.websites (owner_id, updated_at desc);

create index if not exists idx_guides_published_updated_at
  on public.guides (is_published, updated_at desc);

-- Aggregated admin dashboard summary RPC (replaces 5,000-row + unbounded orders scans)
create or replace function public.get_admin_dashboard_summary()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_total_users bigint := 0;
  v_total_businesses bigint := 0;
  v_total_pages bigint := 0;
  v_total_revenue numeric := 0;
  v_free bigint := 0;
  v_pro bigint := 0;
  v_starter bigint := 0;
  v_other bigint := 0;
begin
  if not public.is_linkos_staff() then
    raise exception 'Permission denied: staff access required.'
      using errcode = '42501';
  end if;

  select pg_catalog.count(*) into v_total_users from public.user_profiles;
  select pg_catalog.count(*) into v_total_pages from public.websites;
  select coalesce(pg_catalog.sum(total_amount), 0) into v_total_revenue from public.orders;

  select
    pg_catalog.count(*),
    pg_catalog.count(*) filter (where pg_catalog.lower(coalesce(plan, 'free')) = 'free'),
    pg_catalog.count(*) filter (where pg_catalog.lower(coalesce(plan, 'free')) = 'pro'),
    pg_catalog.count(*) filter (where pg_catalog.lower(coalesce(plan, 'free')) = 'starter'),
    pg_catalog.count(*) filter (where pg_catalog.lower(coalesce(plan, 'free')) not in ('free', 'pro', 'starter'))
  into v_total_businesses, v_free, v_pro, v_starter, v_other
  from public.profiles;

  return jsonb_build_object(
    'total_users', coalesce(v_total_users, 0),
    'total_businesses', coalesce(v_total_businesses, 0),
    'total_pages', coalesce(v_total_pages, 0),
    'total_revenue', coalesce(v_total_revenue, 0),
    'plan_counts', jsonb_build_object(
      'free', coalesce(v_free, 0),
      'pro', coalesce(v_pro, 0),
      'starter', coalesce(v_starter, 0),
      'other', coalesce(v_other, 0)
    )
  );
end;
$function$;

revoke all on function public.get_admin_dashboard_summary() from public;
grant execute on function public.get_admin_dashboard_summary() to authenticated;

-- Aggregated website view counts RPC (replaces 10,000-row analytics_events scan)
create or replace function public.get_website_view_counts(p_profile_ids text[])
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_counts jsonb := '{}'::jsonb;
  v_latest timestamptz;
begin
  if not public.is_linkos_staff() then
    raise exception 'Permission denied: staff access required.'
      using errcode = '42501';
  end if;

  if p_profile_ids is null or pg_catalog.array_length(p_profile_ids, 1) is null then
    return jsonb_build_object('counts', '{}'::jsonb, 'latest_event_at', null);
  end if;

  select coalesce(pg_catalog.jsonb_object_agg(profile_id, view_count), '{}'::jsonb)
    into v_counts
  from (
    select ae.profile_id::text as profile_id, pg_catalog.count(*)::bigint as view_count
    from public.analytics_events as ae
    where ae.profile_id::text = any(p_profile_ids)
      and ae.event_type = 'page_view'
    group by ae.profile_id
  ) as grouped;

  select pg_catalog.max(ae.created_at)
    into v_latest
  from public.analytics_events as ae
  where ae.profile_id::text = any(p_profile_ids);

  return jsonb_build_object(
    'counts', coalesce(v_counts, '{}'::jsonb),
    'latest_event_at', v_latest
  );
end;
$function$;

revoke all on function public.get_website_view_counts(text[]) from public;
grant execute on function public.get_website_view_counts(text[]) to authenticated;

commit;
