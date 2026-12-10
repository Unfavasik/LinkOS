-- Allow LinkOS owners and admins to assign a plan to any account.
-- The RPC updates only privilege-bearing plan fields and leaves all other
-- profile content untouched.
begin;

create or replace function public.admin_assign_user_plan(
  p_user_id text,
  p_plan text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan text := lower(trim(coalesce(p_plan, '')));
  v_updated integer := 0;
begin
  if not public.is_linkos_manager() then
    raise exception 'Owner or admin access is required';
  end if;
  if nullif(trim(coalesce(p_user_id, '')), '') is null then
    raise exception 'A user ID is required';
  end if;
  if v_plan not in ('free', 'pro', 'business') then
    raise exception 'Plan must be free, pro, or business';
  end if;

  update public.profiles
     set plan = v_plan,
         updated_at = now()
   where user_id = trim(p_user_id);
  get diagnostics v_updated = row_count;

  if v_updated = 0 then
    raise exception 'No LinkOS profile exists for this user';
  end if;
  return v_updated;
end;
$$;

revoke all on function public.admin_assign_user_plan(text, text) from public, anon;
grant execute on function public.admin_assign_user_plan(text, text) to authenticated;

commit;
