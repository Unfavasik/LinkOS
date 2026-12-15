-- LinkOS Subscription Lifecycle, Expiry, Grace Period & Zero-Data-Loss Downgrade Enforcement
-- Works uniformly across ALL plan transitions:
--   Pro -> Free (5 -> 1 live website), Pro -> Starter (5 -> 3), Starter -> Free (3 -> 1),
--   and automatic restoration on renewal/upgrade (Free -> Starter/Pro, Starter -> Pro).
-- Never deletes user websites, products, custom domains, or Pro content on expiry:
--   excess websites are softly paused (`plan_paused = true`) and automatically restored on renewal.

begin;

-- 1. Subscription lifecycle columns on public.profiles
alter table public.profiles
  add column if not exists plan_started_at timestamptz,
  add column if not exists plan_expires_at timestamptz,
  add column if not exists plan_grace_until timestamptz,
  add column if not exists plan_status text not null default 'active',
  add column if not exists previous_plan text,
  add column if not exists plan_billing_cycle text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'profiles_plan_status_check'
  ) then
    alter table public.profiles
      add constraint profiles_plan_status_check
      check (plan_status in ('active', 'grace', 'expired', 'downgraded'));
  end if;
end $$;

create index if not exists profiles_plan_expires_idx
  on public.profiles (plan_expires_at)
  where plan_expires_at is not null;

-- 2. Zero-data-loss plan pause columns on public.websites
alter table public.websites
  add column if not exists plan_paused boolean not null default false,
  add column if not exists plan_paused_at timestamptz,
  add column if not exists plan_paused_reason text,
  add column if not exists was_live_before_pause boolean not null default false;

create index if not exists websites_owner_plan_paused_idx
  on public.websites (owner_id, plan_paused)
  where plan_paused is true;

-- 3. Expiry-aware authoritative plan resolver (enforces expiry in real time even before cron runs)
create or replace function public.linkos_resolve_user_plan(p_user_id text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_raw text;
  v_expires_at timestamptz;
  v_grace_until timestamptz;
  v_effective_grace timestamptz;
begin
  if nullif(trim(coalesce(p_user_id, '')), '') is null then
    return 'free';
  end if;

  select
    lower(trim(coalesce(plan, 'free'))),
    plan_expires_at,
    plan_grace_until
    into v_raw, v_expires_at, v_grace_until
    from public.profiles
   where user_id = trim(p_user_id)
   order by updated_at desc nulls last
   limit 1;

  if v_raw in ('pro', 'business', 'enterprise') then
    v_raw := 'pro';
  elsif v_raw in ('starter', 'plus') then
    v_raw := 'starter';
  else
    return 'free';
  end if;

  -- If the paid plan has an expiry date and has passed its 3-day grace deadline,
  -- immediately treat the account as Free so paid quotas cannot be bypassed.
  if v_expires_at is not null then
    v_effective_grace := coalesce(v_grace_until, v_expires_at + interval '3 days');
    if now() >= v_effective_grace then
      return 'free';
    end if;
  end if;

  return v_raw;
end;
$$;

-- Helper: resolve website limit for a normalized plan slug
create or replace function public.linkos_plan_website_limit(p_plan text)
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_plan text := lower(trim(coalesce(p_plan, 'free')));
  v_limit integer;
begin
  select website_limit
    into v_limit
    from public.plan_catalog
   where slug = v_plan
   limit 1;

  if found then
    return v_limit;
  end if;

  return case v_plan
    when 'free' then 1
    when 'starter' then 3
    else 5
  end;
end;
$$;

-- 4. Core server-side reconciliation for any user's plan expiry, downgrade, or renewal
create or replace function public.linkos_reconcile_user_plan_state(p_user_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := trim(coalesce(p_user_id, ''));
  v_profile record;
  v_stored_plan text := 'free';
  v_effective_plan text := 'free';
  v_plan_status text := 'active';
  v_previous_plan text := null;
  v_grace_deadline timestamptz := null;
  v_website_limit integer := 1;
  v_live_count integer := 0;
  v_paused_now integer := 0;
  v_restored_now integer := 0;
  v_total_paused integer := 0;
begin
  if v_uid = '' then
    return jsonb_build_object('ok', false, 'error', 'Missing user ID');
  end if;

  -- Mark trusted internal sync context so row-guard triggers permit system updates
  perform set_config('app.linkos_plan_sync', 'on', true);

  select id, plan, plan_expires_at, plan_grace_until, plan_status, previous_plan
    into v_profile
    from public.profiles
   where user_id = v_uid
   order by updated_at desc nulls last
   limit 1
   for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Profile not found');
  end if;

  v_stored_plan := lower(trim(coalesce(v_profile.plan, 'free')));
  if v_stored_plan in ('business', 'enterprise') then
    v_stored_plan := 'pro';
  elsif v_stored_plan = 'plus' then
    v_stored_plan := 'starter';
  elsif v_stored_plan not in ('free', 'starter', 'pro') then
    v_stored_plan := 'free';
  end if;

  v_previous_plan := v_profile.previous_plan;
  v_plan_status := coalesce(v_profile.plan_status, 'active');
  v_effective_plan := v_stored_plan;

  if v_stored_plan in ('starter', 'pro') and v_profile.plan_expires_at is not null then
    v_grace_deadline := coalesce(v_profile.plan_grace_until, v_profile.plan_expires_at + interval '3 days');

    if now() >= v_grace_deadline then
      -- Grace period ended -> downgrade to Free while preserving previous_plan for 1-tap renewal
      v_previous_plan := v_stored_plan;
      v_effective_plan := 'free';
      v_plan_status := 'expired';

      update public.profiles
         set plan = 'free',
             previous_plan = v_previous_plan,
             plan_status = 'expired',
             plan_grace_until = v_grace_deadline,
             updated_at = now()
       where user_id = v_uid;
    elsif now() >= v_profile.plan_expires_at then
      -- Inside 3-day grace window -> keep paid tier active, mark status = 'grace'
      v_plan_status := 'grace';
      if v_profile.plan_status is distinct from 'grace' or v_profile.plan_grace_until is null then
        update public.profiles
           set plan_status = 'grace',
               plan_grace_until = v_grace_deadline,
               updated_at = now()
         where user_id = v_uid;
      end if;
    else
      v_plan_status := 'active';
      if v_profile.plan_status is distinct from 'active' then
        update public.profiles
           set plan_status = 'active',
               updated_at = now()
         where user_id = v_uid;
      end if;
    end if;
  end if;

  v_website_limit := public.linkos_plan_website_limit(v_effective_plan);

  -- Lock all websites owned by this user to avoid concurrent race conditions
  perform 1 from public.websites where owner_id::text = v_uid for update;

  -- Step A: Pause excess live websites (keep the most recently updated `v_website_limit` live)
  if v_website_limit is not null then
    with ranked_live as (
      select
        id,
        row_number() over (order by updated_at desc nulls last, created_at desc nulls last, id asc) as rn
      from public.websites
      where owner_id::text = v_uid
        and status = 'live'
        and coalesce(is_suspended, false) is false
        and coalesce(plan_paused, false) is false
    ),
    to_pause as (
      select id from ranked_live where rn > greatest(v_website_limit, 0)
    )
    update public.websites w
       set status = 'draft',
           plan_paused = true,
           plan_paused_at = now(),
           plan_paused_reason = 'plan_limit_exceeded',
           was_live_before_pause = true,
           updated_at = now()
      from to_pause tp
     where w.id = tp.id;
    get diagnostics v_paused_now = row_count;
  end if;

  -- Step B: Count remaining active live sites
  select count(*)
    into v_live_count
    from public.websites
   where owner_id::text = v_uid
     and status = 'live'
     and coalesce(is_suspended, false) is false
     and coalesce(plan_paused, false) is false;

  -- Step C: Automatically restore plan-paused websites when the plan has available live slots
  if v_website_limit is null or v_live_count < v_website_limit then
    with ranked_paused as (
      select
        id,
        was_live_before_pause,
        row_number() over (order by updated_at desc nulls last, created_at desc nulls last, id asc) as rn
      from public.websites
      where owner_id::text = v_uid
        and coalesce(is_suspended, false) is false
        and coalesce(plan_paused, false) is true
    ),
    to_restore as (
      select id, was_live_before_pause
        from ranked_paused
       where v_website_limit is null or rn <= greatest(v_website_limit - v_live_count, 0)
    )
    update public.websites w
       set status = case when tr.was_live_before_pause then 'live' else w.status end,
           plan_paused = false,
           plan_paused_at = null,
           plan_paused_reason = null,
           was_live_before_pause = false,
           updated_at = now()
      from to_restore tr
     where w.id = tr.id;
    get diagnostics v_restored_now = row_count;
  end if;

  -- Step D: Stamp authoritative plan tier into website content snapshots
  update public.websites
     set content = jsonb_set(coalesce(content, '{}'::jsonb), '{plan}', to_jsonb(v_effective_plan), true)
   where owner_id::text = v_uid
     and coalesce(content ->> 'plan', '') is distinct from v_effective_plan;

  select
    count(*) filter (where status = 'live' and coalesce(is_suspended, false) is false and coalesce(plan_paused, false) is false),
    count(*) filter (where coalesce(plan_paused, false) is true and coalesce(is_suspended, false) is false)
    into v_live_count, v_total_paused
    from public.websites
   where owner_id::text = v_uid;

  return jsonb_build_object(
    'ok', true,
    'effective_plan', v_effective_plan,
    'plan_status', v_plan_status,
    'previous_plan', v_previous_plan,
    'website_limit', v_website_limit,
    'live_count', v_live_count,
    'paused_count', v_total_paused,
    'newly_paused', v_paused_now,
    'restored_count', v_restored_now
  );
end;
$$;

-- 5. User self-sync RPC (called on dashboard/websites load to keep DB state in sync with expiry)
create or replace function public.sync_my_plan_lifecycle()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'A signed-in account is required';
  end if;
  return public.linkos_reconcile_user_plan_state(auth.uid()::text);
end;
$$;

-- 6. Active Website Swap RPC (lets Free/Starter users pick which site occupies their active live slot)
create or replace function public.select_active_plan_website(p_website_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_target record;
  v_plan text;
  v_limit integer;
  v_other_live integer := 0;
  v_overflow integer := 0;
  v_paused_ids uuid[] := array[]::uuid[];
begin
  if v_uid is null then
    raise exception 'A signed-in account is required';
  end if;

  if p_website_id is null then
    raise exception 'A website ID is required';
  end if;

  -- Reconcile any expired subscription first
  perform public.linkos_reconcile_user_plan_state(v_uid::text);

  perform set_config('app.linkos_plan_sync', 'on', true);

  -- Lock owner websites to prevent concurrent limit bypasses
  perform 1 from public.websites where owner_id = v_uid for update;

  select id, owner_id, status, is_suspended, plan_paused
    into v_target
    from public.websites
   where id = p_website_id
     and owner_id = v_uid
   limit 1;

  if not found then
    raise exception 'Website not found or access denied';
  end if;

  if coalesce(v_target.is_suspended, false) is true then
    raise exception 'Suspended websites cannot be activated';
  end if;

  v_plan := public.linkos_resolve_user_plan(v_uid::text);
  v_limit := public.linkos_plan_website_limit(v_plan);

  if v_limit is not null then
    if v_limit <= 0 then
      raise exception 'Your current plan does not allow live websites';
    end if;

    select count(*)
      into v_other_live
      from public.websites
     where owner_id = v_uid
       and id <> p_website_id
       and status = 'live'
       and coalesce(is_suspended, false) is false
       and coalesce(plan_paused, false) is false;

    v_overflow := greatest(0, (v_other_live + 1) - v_limit);

    if v_overflow > 0 then
      with oldest_live as (
        select id
          from public.websites
         where owner_id = v_uid
           and id <> p_website_id
           and status = 'live'
           and coalesce(is_suspended, false) is false
           and coalesce(plan_paused, false) is false
         order by updated_at asc nulls first, created_at asc nulls first, id asc
         limit v_overflow
      ),
      paused_rows as (
        update public.websites w
           set status = 'draft',
               plan_paused = true,
               plan_paused_at = now(),
               plan_paused_reason = 'plan_limit_exceeded',
               was_live_before_pause = true,
               updated_at = now()
          from oldest_live ol
         where w.id = ol.id
        returning w.id
      )
      select coalesce(array_agg(id), array[]::uuid[]) into v_paused_ids from paused_rows;
    end if;
  end if;

  update public.websites
     set status = 'live',
         plan_paused = false,
         plan_paused_at = null,
         plan_paused_reason = null,
         was_live_before_pause = false,
         content = jsonb_set(coalesce(content, '{}'::jsonb), '{plan}', to_jsonb(v_plan), true),
         updated_at = now()
   where id = p_website_id
     and owner_id = v_uid;

  return jsonb_build_object(
    'ok', true,
    'activated_id', p_website_id,
    'paused_ids', to_jsonb(v_paused_ids),
    'effective_plan', v_plan,
    'website_limit', v_limit
  );
end;
$$;

-- 7. Batch Expiry Processor (run via pg_cron, Edge Function, or Admin panel button)
create or replace function public.process_expired_linkos_plans()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row record;
  v_res jsonb;
  v_processed integer := 0;
  v_expired integer := 0;
  v_in_grace integer := 0;
begin
  -- Allow either scheduled service-role jobs (auth.uid() is null) or LinkOS admins
  if auth.uid() is not null and not public.is_linkos_manager() then
    raise exception 'Owner or admin access is required';
  end if;

  for v_row in
    select distinct user_id
      from public.profiles
     where lower(trim(coalesce(plan, 'free'))) in ('starter', 'pro', 'business', 'enterprise', 'plus')
       and plan_expires_at is not null
       and plan_expires_at <= now()
  loop
    v_res := public.linkos_reconcile_user_plan_state(v_row.user_id);
    v_processed := v_processed + 1;
    if coalesce(v_res ->> 'plan_status', '') = 'expired' then
      v_expired := v_expired + 1;
    elsif coalesce(v_res ->> 'plan_status', '') = 'grace' then
      v_in_grace := v_in_grace + 1;
    end if;
  end loop;

  return jsonb_build_object(
    'ok', true,
    'processed', v_processed,
    'expired', v_expired,
    'in_grace', v_in_grace
  );
end;
$$;

-- 8. Enhanced Admin Plan Assignment with optional duration / expiry + automatic quota reconciliation
drop function if exists public.admin_assign_user_plan(text, text);
create or replace function public.admin_assign_user_plan(
  p_user_id text,
  p_plan text,
  p_duration_days integer default null,
  p_billing_cycle text default null,
  p_grace_days integer default 3
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid text := trim(coalesce(p_user_id, ''));
  v_plan text := lower(trim(coalesce(p_plan, '')));
  v_old_plan text := 'free';
  v_cycle text := nullif(lower(trim(coalesce(p_billing_cycle, ''))), '');
  v_grace integer := greatest(0, least(coalesce(p_grace_days, 3), 30));
  v_updated integer := 0;
  v_expires_at timestamptz := null;
  v_grace_until timestamptz := null;
  v_status text := 'active';
  v_prev_plan text := null;
begin
  if not public.is_linkos_manager() then
    raise exception 'Owner or admin access is required';
  end if;
  if v_uid = '' then
    raise exception 'A user ID is required';
  end if;
  if v_plan not in ('free', 'starter', 'pro') then
    raise exception 'Plan must be free, starter, or pro';
  end if;
  if v_cycle is not null and v_cycle not in ('monthly', 'yearly', 'custom') then
    v_cycle := 'custom';
  end if;
  if p_duration_days is not null and (p_duration_days < -365 or p_duration_days > 3650) then
    raise exception 'Duration days out of allowed range';
  end if;

  select lower(trim(coalesce(plan, 'free')))
    into v_old_plan
    from public.profiles
   where user_id = v_uid
   order by updated_at desc nulls last
   limit 1;

  if not found then
    raise exception 'No LinkOS profile exists for this user';
  end if;

  perform set_config('app.linkos_plan_sync', 'on', true);

  if v_plan = 'free' then
    v_expires_at := null;
    v_grace_until := null;
    v_cycle := null;
    if v_old_plan in ('starter', 'pro') then
      v_prev_plan := v_old_plan;
      v_status := case when p_duration_days = 0 then 'expired' else 'downgraded' end;
      if p_duration_days = 0 then
        v_expires_at := now() - interval '4 days';
        v_grace_until := now() - interval '1 day';
      end if;
    else
      v_prev_plan := null;
      v_status := 'active';
    end if;
  else
    -- Assigning Starter or Pro
    if v_old_plan = 'pro' and v_plan = 'starter' then
      v_prev_plan := 'pro';
    end if;

    if p_duration_days is not null then
      if p_duration_days = 0 then
        -- Immediate expiry simulation/enforcement
        v_prev_plan := v_plan;
        v_plan := 'free';
        v_expires_at := now() - interval '4 days';
        v_grace_until := now() - interval '1 day';
        v_status := 'expired';
      elsif p_duration_days < 0 then
        -- Put directly into grace period (e.g. -1 day past expiry)
        v_expires_at := now() + make_interval(days => p_duration_days);
        v_grace_until := v_expires_at + make_interval(days => v_grace);
        v_status := case when now() >= v_grace_until then 'expired' else 'grace' end;
      else
        v_expires_at := now() + make_interval(days => p_duration_days);
        v_grace_until := v_expires_at + make_interval(days => v_grace);
        v_status := 'active';
      end if;
    else
      v_expires_at := null;
      v_grace_until := null;
      v_status := 'active';
    end if;
  end if;

  update public.profiles
     set plan = v_plan,
         plan_started_at = case when v_plan in ('starter', 'pro') then now() else plan_started_at end,
         plan_expires_at = v_expires_at,
         plan_grace_until = v_grace_until,
         plan_status = v_status,
         previous_plan = v_prev_plan,
         plan_billing_cycle = v_cycle,
         updated_at = now()
   where user_id = v_uid;
  get diagnostics v_updated = row_count;

  -- Immediately enforce website pauses (downgrade/expiry) or restore paused sites (renewal/upgrade)
  perform public.linkos_reconcile_user_plan_state(v_uid);

  return v_updated;
end;
$$;

-- 9. Harden profile field guard: freeze subscription columns AND preserve Pro fields non-destructively on UPDATE
create or replace function public.guard_linkos_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan text;
begin
  if public.is_linkos_manager() or current_setting('app.linkos_plan_sync', true) = 'on' then
    return new;
  end if;
  if auth.uid() is null then
    raise exception 'A signed-in LinkOS account is required';
  end if;

  if tg_op = 'INSERT' then
    new.user_id := auth.uid()::text;
    new.role := 'user';
    new.plan := 'free';
    new.plan_started_at := null;
    new.plan_expires_at := null;
    new.plan_grace_until := null;
    new.plan_status := 'active';
    new.previous_plan := null;
    new.plan_billing_cycle := null;
    new.verified := false;
    new.is_suspended := false;
  else
    new.id := old.id;
    new.user_id := old.user_id;
    new.role := old.role;
    new.plan := old.plan;
    new.plan_started_at := old.plan_started_at;
    new.plan_expires_at := old.plan_expires_at;
    new.plan_grace_until := old.plan_grace_until;
    new.plan_status := old.plan_status;
    new.previous_plan := old.previous_plan;
    new.plan_billing_cycle := old.plan_billing_cycle;
    new.verified := old.verified;
    new.is_suspended := old.is_suspended;
    new.created_at := old.created_at;
  end if;

  v_plan := public.linkos_resolve_user_plan(new.user_id);

  -- Non-destructive gate: on INSERT strip locked fields; on UPDATE keep old values
  -- so an expired Pro user does not lose their saved Pro data when editing basic info
  -- (public views still hide all locked fields until renewal).
  if not public.linkos_public_feature(v_plan, 'gallery') then
    new.gallery := case when tg_op = 'UPDATE' then old.gallery else '[]'::jsonb end;
  end if;
  if not public.linkos_public_feature(v_plan, 'review') then
    new.reviews := case when tg_op = 'UPDATE' then old.reviews else '[]'::jsonb end;
  end if;
  if not public.linkos_public_feature(v_plan, 'social') then
    new.social_links := case when tg_op = 'UPDATE' then old.social_links else '[]'::jsonb end;
    new.instagram := case when tg_op = 'UPDATE' then old.instagram else null end;
    new.facebook := case when tg_op = 'UPDATE' then old.facebook else null end;
    new.youtube := case when tg_op = 'UPDATE' then old.youtube else null end;
    new.twitter := case when tg_op = 'UPDATE' then old.twitter else null end;
    new.custom_links := case when tg_op = 'UPDATE' then old.custom_links else '[]'::jsonb end;
  end if;
  if not public.linkos_public_feature(v_plan, 'whatsapp')
     and not public.linkos_public_feature(v_plan, 'booking') then
    new.whatsapp := case when tg_op = 'UPDATE' then old.whatsapp else null end;
    new.whatsapp_message := case when tg_op = 'UPDATE' then old.whatsapp_message else null end;
    new.whatsapp_enabled := case when tg_op = 'UPDATE' then old.whatsapp_enabled else false end;
    new.queue_enabled := case when tg_op = 'UPDATE' then old.queue_enabled else false end;
    if tg_op = 'INSERT' and jsonb_typeof(new.quick_actions) = 'array' then
      new.quick_actions := (
        select coalesce(jsonb_agg(item), '[]'::jsonb)
        from jsonb_array_elements(new.quick_actions) item
        where lower(trim(item #>> '{}')) not in ('whatsapp', 'booking', 'book now')
      );
    elsif tg_op = 'UPDATE' then
      new.quick_actions := old.quick_actions;
    end if;
  end if;

  return new;
end;
$$;

-- 10. Harden website moderation + plan-pause field guard
create or replace function public.guard_linkos_website_moderation_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if current_setting('app.linkos_plan_sync', true) = 'on' then
    return new;
  end if;

  if not public.is_linkos_manager() then
    new.is_suspended := old.is_suspended;
    new.suspended_at := old.suspended_at;
    new.suspended_by := old.suspended_by;
    new.plan_paused := old.plan_paused;
    new.plan_paused_at := old.plan_paused_at;
    new.plan_paused_reason := old.plan_paused_reason;
    new.was_live_before_pause := old.was_live_before_pause;
  else
    if new.is_suspended is true and old.is_suspended is not true then
      new.suspended_at := coalesce(new.suspended_at, now());
      new.suspended_by := coalesce(new.suspended_by, (select auth.uid())::text);
    elsif new.is_suspended is not true and old.is_suspended is true then
      new.suspended_at := null;
      new.suspended_by := null;
    end if;
  end if;
  return new;
end;
$$;

-- 11. Enforce LIVE website publish cap on UPDATE as well as INSERT
create or replace function public.enforce_website_plan_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan text;
  v_website_limit integer;
  v_existing_count integer := 0;
  v_live_count integer := 0;
  v_template_is_pro boolean := false;
begin
  if public.is_linkos_manager() or current_setting('app.linkos_plan_sync', true) = 'on' then
    return new;
  end if;

  v_plan := public.linkos_resolve_user_plan(new.owner_id::text);
  v_website_limit := public.linkos_plan_website_limit(v_plan);

  if tg_op = 'INSERT' then
    if v_website_limit is not null then
      select count(*)
        into v_existing_count
        from public.websites
       where owner_id = new.owner_id;

      if v_existing_count >= v_website_limit then
        raise exception 'Plan limit reached: your % plan includes up to % website(s). Upgrade to create more.', v_plan, v_website_limit
          using errcode = 'P0001';
      end if;
    end if;
  end if;

  -- Prevent publishing a paused or draft website if live quota is already full
  if tg_op = 'UPDATE' and new.status = 'live' then
    if coalesce(old.plan_paused, false) is true then
      raise exception 'This website is paused because your % plan allows % live website(s). Swap your active site or upgrade to publish it.', v_plan, coalesce(v_website_limit, 0)
        using errcode = 'P0001';
    end if;

    if old.status is distinct from 'live' and v_website_limit is not null then
      select count(*)
        into v_live_count
        from public.websites
       where owner_id = new.owner_id
         and id <> new.id
         and status = 'live'
         and coalesce(is_suspended, false) is false
         and coalesce(plan_paused, false) is false;

      if v_live_count >= v_website_limit then
        raise exception 'Live website limit reached: your % plan allows % live website(s). Swap your active site or upgrade to publish more.', v_plan, v_website_limit
          using errcode = 'P0001';
      end if;
    end if;
  end if;

  if tg_op = 'INSERT' or (tg_op = 'UPDATE' and new.template_id is distinct from old.template_id) then
    if nullif(trim(coalesce(new.template_id, '')), '') is not null then
      select coalesce(is_pro, false)
        into v_template_is_pro
        from public.templates
       where id = new.template_id
       limit 1;

      if coalesce(v_template_is_pro, false)
         and v_plan = 'free'
         and not public.linkos_plan_allows_feature(v_plan, 'premium template') then
        raise exception 'Premium templates require a Starter or Pro plan.'
          using errcode = 'P0001';
      end if;
    end if;
  end if;

  if tg_op = 'UPDATE' and new.slug is distinct from old.slug then
    if not public.linkos_plan_allows_feature(v_plan, 'custom domain') then
      raise exception 'Custom page URLs require a Starter or Pro plan.'
        using errcode = 'P0001';
    end if;
  end if;

  if new.content is not null then
    new.content := jsonb_set(new.content, '{plan}', to_jsonb(v_plan), true);
  end if;

  return new;
end;
$$;

-- 12. Update public_websites view to exclude plan_paused sites and always expose live effective plan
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
  and coalesce(w.plan_paused, false) is false
  and not exists (
    select 1 from public.profiles p
    where p.user_id = w.owner_id::text and p.is_suspended is true
  );

grant select on public.public_websites to anon, authenticated;

-- 13. Update public_profiles view to use live effective plan (handles expiry in real time)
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
  case when public.linkos_public_feature(public.linkos_resolve_user_plan(user_id), 'contact') then business_hours else '[]'::jsonb end as business_hours,
  case when public.linkos_public_feature(public.linkos_resolve_user_plan(user_id), 'gallery') then gallery else '[]'::jsonb end as gallery,
  stats,
  service_tags,
  phone,
  case when public.linkos_public_feature(public.linkos_resolve_user_plan(user_id), 'whatsapp') or public.linkos_public_feature(public.linkos_resolve_user_plan(user_id), 'booking') then whatsapp else null end as whatsapp,
  case when public.linkos_public_feature(public.linkos_resolve_user_plan(user_id), 'whatsapp') or public.linkos_public_feature(public.linkos_resolve_user_plan(user_id), 'booking') then whatsapp_message else null end as whatsapp_message,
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
  case when public.linkos_public_feature(public.linkos_resolve_user_plan(user_id), 'whatsapp') or public.linkos_public_feature(public.linkos_resolve_user_plan(user_id), 'booking') then whatsapp_enabled else false end as whatsapp_enabled,
  public.linkos_resolve_user_plan(user_id) as plan,
  verified,
  case when public.linkos_public_feature(public.linkos_resolve_user_plan(user_id), 'social') then instagram else null end as instagram,
  case when public.linkos_public_feature(public.linkos_resolve_user_plan(user_id), 'social') then facebook else null end as facebook,
  case when public.linkos_public_feature(public.linkos_resolve_user_plan(user_id), 'social') then youtube else null end as youtube,
  case when public.linkos_public_feature(public.linkos_resolve_user_plan(user_id), 'contact') then google_maps_url else null end as google_maps_url,
  case when public.linkos_public_feature(public.linkos_resolve_user_plan(user_id), 'social') then custom_links else '[]'::jsonb end as custom_links,
  case when public.linkos_public_feature(public.linkos_resolve_user_plan(user_id), 'booking') then queue_enabled else false end as queue_enabled,
  services,
  service_details,
  case when public.linkos_public_feature(public.linkos_resolve_user_plan(user_id), 'review') then reviews else '[]'::jsonb end as reviews,
  case when public.linkos_public_feature(public.linkos_resolve_user_plan(user_id), 'social') then social_links else '[]'::jsonb end as social_links,
  case when public.linkos_public_feature(public.linkos_resolve_user_plan(user_id), 'booking') or public.linkos_public_feature(public.linkos_resolve_user_plan(user_id), 'whatsapp') then quick_actions else '[]'::jsonb end as quick_actions,
  created_at,
  updated_at
from public.profiles
where is_published is true
  and coalesce(is_suspended, false) is false;

grant select on public.public_profiles to anon, authenticated;

-- 14. Update resolve_linkos_public_slug to distinguish 'plan_paused' from admin 'suspended'
create or replace function public.resolve_linkos_public_slug(p_slug text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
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
       and (
         w.is_suspended is true
         or exists (
           select 1 from public.profiles p
            where p.user_id = w.owner_id::text and p.is_suspended is true
         )
       )
  ) or exists (
    select 1 from public.profiles p
     where lower(btrim(coalesce(p.username, ''))) = v_slug
       and p.is_suspended is true
  ) then
    return jsonb_build_object('kind', 'suspended', 'slug', v_slug);
  end if;

  if exists (
    select 1 from public.websites w
     where lower(btrim(coalesce(w.slug, ''))) = v_slug
       and coalesce(w.plan_paused, false) is true
       and coalesce(w.is_suspended, false) is false
  ) then
    return jsonb_build_object('kind', 'plan_paused', 'slug', v_slug);
  end if;

  return null;
end;
$$;

-- 15. Update resolve_linkos_custom_domain to pause external domains when Pro expires
create or replace function public.resolve_linkos_custom_domain(p_domain text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_domain text := regexp_replace(lower(btrim(coalesce(p_domain, ''))), ':\\d+$', '');
  v_website jsonb;
  v_suspended boolean;
  v_plan_paused boolean;
begin
  if v_domain = '' or length(v_domain) > 253
     or v_domain !~ '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$' then
    return null;
  end if;

  if v_domain = 'linkos-app.pages.dev'
     or v_domain like '%%.pages.dev'
     or v_domain = 'linkos.app'
     or v_domain like '%%.linkos.app'
     or v_domain = 'linkos.in'
     or v_domain like '%%.linkos.in'
     or v_domain = 'localhost'
     or v_domain like '%%.localhost'
     or v_domain like '%%.local' then
    return null;
  end if;

  select exists (
    select 1
    from public.website_domains d
    join public.websites w on w.id = d.website_id
    left join public.profiles p on p.user_id = w.owner_id::text
    where lower(btrim(d.domain)) = v_domain
      and coalesce(d.verified, false) is true
      and lower(btrim(coalesce(d.status, ''))) in ('active', 'verified', 'live')
      and (coalesce(w.is_suspended, false) is true or coalesce(p.is_suspended, false) is true)
  ) into v_suspended;

  if v_suspended then
    return jsonb_build_object('kind', 'suspended', 'domain', v_domain);
  end if;

  -- External custom domains require an active Pro plan (or Pro grace period) and an unpaused website
  select exists (
    select 1
    from public.website_domains d
    join public.websites w on w.id = d.website_id
    where lower(btrim(d.domain)) = v_domain
      and coalesce(d.verified, false) is true
      and lower(btrim(coalesce(d.status, ''))) in ('active', 'verified', 'live')
      and (
        coalesce(w.plan_paused, false) is true
        or public.linkos_resolve_user_plan(w.owner_id::text) <> 'pro'
      )
  ) into v_plan_paused;

  if v_plan_paused then
    return jsonb_build_object('kind', 'plan_paused', 'domain', v_domain);
  end if;

  select to_jsonb(w)
    into v_website
  from public.public_websites w
  join public.website_domains d on d.website_id = w.id
  where lower(btrim(d.domain)) = v_domain
    and coalesce(d.verified, false) is true
    and lower(btrim(coalesce(d.status, ''))) in ('active', 'verified', 'live')
  limit 1;

  if v_website is null then
    return null;
  end if;

  return jsonb_build_object('kind', 'website', 'domain', v_domain, 'data', v_website);
end;
$$;

-- 16. Least-privilege function grants
revoke all on function public.linkos_plan_website_limit(text) from public, anon, authenticated;
revoke all on function public.linkos_reconcile_user_plan_state(text) from public, anon, authenticated;

revoke all on function public.sync_my_plan_lifecycle() from public, anon;
grant execute on function public.sync_my_plan_lifecycle() to authenticated;

revoke all on function public.select_active_plan_website(uuid) from public, anon;
grant execute on function public.select_active_plan_website(uuid) to authenticated;

revoke all on function public.process_expired_linkos_plans() from public, anon;
grant execute on function public.process_expired_linkos_plans() to authenticated;

revoke all on function public.admin_assign_user_plan(text, text, integer, text, integer) from public, anon;
grant execute on function public.admin_assign_user_plan(text, text, integer, text, integer) to authenticated;

revoke all on function public.resolve_linkos_public_slug(text) from public;
grant execute on function public.resolve_linkos_public_slug(text) to anon, authenticated;

revoke all on function public.resolve_linkos_custom_domain(text) from public;
grant execute on function public.resolve_linkos_custom_domain(text) to anon, authenticated;

-- Optional Supabase pg_cron schedule (runs automatically if pg_cron extension is enabled):
-- select cron.schedule(
--   'linkos-hourly-plan-expiry',
--   '0 * * * *',
--   $$select public.process_expired_linkos_plans();$$
-- );

commit;
