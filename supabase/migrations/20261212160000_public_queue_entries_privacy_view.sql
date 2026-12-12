-- Expose the public salon queue board without customer_phone.
-- Public rows are limited to published, non-suspended LinkOS profiles/websites by
-- the shared visibility helpers; owners continue to read the base table via RLS.
begin;

create or replace view public.public_queue_entries
with (security_invoker = false, security_barrier = true)
as
select
  q.id,
  q.profile_id,
  q.token,
  q.customer_name,
  q.customer_photo,
  q.service_name,
  q.service_minutes,
  q.service_price,
  q.status,
  q.created_at,
  q.updated_at
from public.queue_entries q
where public.is_public_linkos_profile(q.profile_id)
   or public.is_public_linkos_website_id(q.profile_id);

grant select on public.public_queue_entries to anon, authenticated;

commit;
