-- Security Hardening Playbook v4 migration:
-- 1. Revoke EXECUTE from PUBLIC and anon on 5 admin-only SECURITY DEFINER RPCs.
-- 2. Revoke unnecessary default privileges (TRUNCATE, TRIGGER, REFERENCES) on audit_logs, dead_letter_events, and system_settings.
-- 3. Cap metadata payload size (8192 bytes) in public.log_admin_audit_event().
--
-- Rollback:
--   grant execute on function public.get_admin_dashboard_summary() to anon;
--   grant execute on function public.get_server_traffic_stats() to anon;
--   grant execute on function public.get_website_view_counts(text[]) to anon;
--   grant execute on function public.set_alert_user_threshold(integer) to anon;
--   grant execute on function public.set_maintenance_mode(boolean) to anon;
--   (Recreate log_admin_audit_event without pg_column_size check if needed.)

begin;

-- 1. Admin-only SECURITY DEFINER RPCs: remove anon/public EXECUTE (keep authenticated; each checks staff/manager inside)
revoke execute on function public.get_admin_dashboard_summary() from public, anon;
grant execute on function public.get_admin_dashboard_summary() to authenticated;

revoke execute on function public.get_server_traffic_stats() from public, anon;
grant execute on function public.get_server_traffic_stats() to authenticated;

revoke execute on function public.get_website_view_counts(text[]) from public, anon;
grant execute on function public.get_website_view_counts(text[]) to authenticated;

revoke execute on function public.set_alert_user_threshold(integer) from public, anon;
grant execute on function public.set_alert_user_threshold(integer) to authenticated;

revoke execute on function public.set_maintenance_mode(boolean) from public, anon;
grant execute on function public.set_maintenance_mode(boolean) to authenticated;

-- 2. Least-privilege table grants on sensitive tables
revoke all on table public.audit_logs from public, anon, authenticated;
grant select on table public.audit_logs to authenticated;

revoke all on table public.dead_letter_events from public, anon, authenticated;
grant select, update on table public.dead_letter_events to authenticated;

revoke all on table public.system_settings from public, anon, authenticated;
grant select on table public.system_settings to anon, authenticated;
grant update on table public.system_settings to authenticated;

-- 3. Cap p_metadata size in log_admin_audit_event to prevent oversized JSONB writes
create or replace function public.log_admin_audit_event(
  p_action text,
  p_target_type text default null,
  p_target_id text default null,
  p_metadata jsonb default '{}'::jsonb
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_id bigint;
  v_action text := pg_catalog.btrim(coalesce(p_action, ''));
  v_metadata jsonb := coalesce(p_metadata, '{}'::jsonb);
begin
  if not public.is_linkos_staff() then
    raise exception 'Permission denied: staff access required.'
      using errcode = '42501';
  end if;

  if pg_catalog.char_length(v_action) < 1 or pg_catalog.char_length(v_action) > 120 then
    raise exception 'Invalid audit action length.'
      using errcode = '22023';
  end if;

  if pg_catalog.pg_column_size(v_metadata) > 8192 then
    raise exception 'Audit metadata exceeds 8KB limit.'
      using errcode = '22023';
  end if;

  insert into public.audit_logs (actor_id, actor_email, action, target_type, target_id, metadata)
  values (
    auth.uid()::text,
    nullif(pg_catalog.btrim(coalesce(auth.jwt() ->> 'email', '')), ''),
    v_action,
    nullif(pg_catalog.btrim(coalesce(p_target_type, '')), ''),
    nullif(pg_catalog.btrim(coalesce(p_target_id, '')), ''),
    v_metadata
  )
  returning id into v_id;

  return v_id;
end;
$function$;

revoke all on function public.log_admin_audit_event(text, text, text, jsonb) from public, anon;
grant execute on function public.log_admin_audit_event(text, text, text, jsonb) to authenticated;

commit;
