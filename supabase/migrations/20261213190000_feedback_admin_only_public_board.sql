-- Follow-up migration for projects that already applied 20261213180000:
-- 1. Removes the previously seeded sample rows so only real admin-published
--    feedback appears on the public Recent Feedback board.
-- 2. Installs the server-side trigger guaranteeing non-staff inserts always
--    start hidden (is_public = false) until an admin publishes them.

delete from public.feedback
where id in (
  '11111111-2222-4333-8444-555555555501',
  '11111111-2222-4333-8444-555555555502',
  '11111111-2222-4333-8444-555555555503',
  '11111111-2222-4333-8444-555555555504',
  '11111111-2222-4333-8444-555555555505'
);

create or replace function public.enforce_linkos_feedback_private_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_linkos_staff() then
    new.is_public := false;
    new.base_votes := 0;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_feedback_private_insert on public.feedback;
create trigger trg_feedback_private_insert
before insert on public.feedback
for each row
execute function public.enforce_linkos_feedback_private_insert();
