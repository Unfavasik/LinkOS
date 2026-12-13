-- Guest feedback is intentionally insert-only in PostgREST. This RPC returns
-- only status/reply fields to the owner or to a guest holding the random UUID
-- reference generated at submission time; it never exposes the message/email.
create or replace function public.get_linkos_feedback_tracking(p_feedback_id uuid)
returns table (
  id uuid,
  feedback_type text,
  status text,
  admin_response text,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select f.id, f.feedback_type, f.status, f.admin_response, f.created_at, f.updated_at
  from public.feedback f
  where f.id = p_feedback_id
    and (f.user_id is null or f.user_id = auth.uid())
  limit 1;
$$;

revoke all on function public.get_linkos_feedback_tracking(uuid) from public;
grant execute on function public.get_linkos_feedback_tracking(uuid) to anon, authenticated;
