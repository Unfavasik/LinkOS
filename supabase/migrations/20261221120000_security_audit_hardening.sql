-- =============================================================================
-- Security Audit Hardening Migration (Non-Destructive)
-- 1. Pins search_path = '' on trigger / SECURITY DEFINER functions that
--    previously used a mutable schema search_path (public / auth).
-- 2. Revokes implicit EXECUTE grants from PUBLIC, anon, and authenticated on
--    internal trigger functions so they cannot be invoked directly via RPC.
-- =============================================================================

begin;

-- 1. Pin empty search_path on trigger functions (when present).
do $$
begin
  if to_regprocedure('public.guard_linkos_about_team_member()') is not null then
    alter function public.guard_linkos_about_team_member() set search_path = '';
    revoke all on function public.guard_linkos_about_team_member() from public, anon, authenticated;
  end if;

  if to_regprocedure('public.guard_linkos_new_signup()') is not null then
    alter function public.guard_linkos_new_signup() set search_path = '';
    revoke all on function public.guard_linkos_new_signup() from public, anon, authenticated;
  end if;

  if to_regprocedure('public.handle_linkos_new_auth_user()') is not null then
    alter function public.handle_linkos_new_auth_user() set search_path = '';
    revoke all on function public.handle_linkos_new_auth_user() from public, anon, authenticated;
  end if;

  if to_regprocedure('public.set_updated_at()') is not null then
    alter function public.set_updated_at() set search_path = '';
    revoke all on function public.set_updated_at() from public, anon, authenticated;
  end if;

  if to_regprocedure('public.enforce_linkos_feedback_private_insert()') is not null then
    alter function public.enforce_linkos_feedback_private_insert() set search_path = '';
    revoke all on function public.enforce_linkos_feedback_private_insert() from public, anon, authenticated;
  end if;
end
$$;

commit;
