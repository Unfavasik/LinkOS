-- Allow verified LinkOS staff to read account metadata in the admin Users panel.
-- The client never reads auth.users; signup creates user_profiles instead.
begin;

create policy user_profiles_staff_read on public.user_profiles
for select to authenticated
using (public.is_linkos_staff());

commit;
