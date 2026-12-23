-- Persist per-user notification read watermark in Supabase so unread badges
-- stay cleared across reloads, tabs, and devices for both direct and broadcast rows.

create table if not exists public.user_notification_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  last_read_at timestamptz not null default '1970-01-01 00:00:00+00'::timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.user_notification_state enable row level security;
alter table public.user_notification_state force row level security;

revoke all on table public.user_notification_state from public, anon, authenticated;
grant select, insert, update on table public.user_notification_state to authenticated;

drop policy if exists user_notification_state_select_own on public.user_notification_state;
create policy user_notification_state_select_own
  on public.user_notification_state
  for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists user_notification_state_insert_own on public.user_notification_state;
create policy user_notification_state_insert_own
  on public.user_notification_state
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists user_notification_state_update_own on public.user_notification_state;
create policy user_notification_state_update_own
  on public.user_notification_state
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
