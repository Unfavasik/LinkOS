-- Remove legacy duplicate trigger on public.profiles.
-- Both `guard_linkos_profile_fields` and `guard_linkos_profile_fields_trg` execute
-- the exact same function `public.guard_linkos_profile_fields()`. Keep the canonical
-- `guard_linkos_profile_fields_trg` trigger name used in newer migrations.

begin;

drop trigger if exists guard_linkos_profile_fields on public.profiles;

commit;
