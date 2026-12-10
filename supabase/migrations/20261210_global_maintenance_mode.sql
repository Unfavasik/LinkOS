-- Global maintenance mode for LinkOS.
-- All visitors can read the flag so the client can show the maintenance screen.
-- Only an active owner can change it; the admin Settings route is owner-only too.
begin;

create table if not exists public.system_settings (
  id text primary key,
  maintenance_mode boolean not null default false,
  maintenance_message text not null default 'LinkOS is temporarily unavailable while we make improvements. Please check back shortly.',
  updated_at timestamptz not null default now(),
  updated_by uuid
);

insert into public.system_settings (id)
values ('global')
on conflict (id) do nothing;

alter table public.system_settings enable row level security;

drop policy if exists system_settings_public_read on public.system_settings;
create policy system_settings_public_read
on public.system_settings
for select
to anon, authenticated
using (true);

drop policy if exists system_settings_owner_update on public.system_settings;
create policy system_settings_owner_update
on public.system_settings
for update
to authenticated
using (public.is_linkos_owner())
with check (public.is_linkos_owner());

grant select on public.system_settings to anon, authenticated;
grant update on public.system_settings to authenticated;

commit;
