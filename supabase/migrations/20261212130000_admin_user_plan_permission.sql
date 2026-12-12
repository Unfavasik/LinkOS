-- Allow authenticated admin tooling to resolve a user's normalized plan.
-- The function remains SECURITY DEFINER and no anonymous or public execute
-- privilege is granted; its underlying profile access stays server-side.
begin;

grant execute on function public.linkos_resolve_user_plan(text) to authenticated;

commit;
