begin;

-- Orders submitted from generated websites are keyed to websites.id, not the
-- owner's separate profiles.id. Keep public writes limited to live storefronts
-- and let the owning account read/update its website-scoped records.
drop policy if exists orders_public_insert on public.orders;
drop policy if exists orders_owner_all on public.orders;

create policy orders_owner_all on public.orders
for all to authenticated
using (
  public.owns_linkos_profile(profile_id)
  or public.owns_linkos_website(profile_id)
)
with check (
  public.owns_linkos_profile(profile_id)
  or public.owns_linkos_website(profile_id)
);

create policy orders_public_insert on public.orders
for insert to anon, authenticated
with check (
  public.is_public_linkos_profile(profile_id)
  or public.is_public_linkos_website_id(profile_id)
);

-- The salon queue uses the same storefront target so queue bookings remain
-- private to the owner while visitors can join a live, published website queue.
drop policy if exists queue_entries_public_insert on public.queue_entries;
drop policy if exists queue_entries_owner_all on public.queue_entries;

create policy queue_entries_owner_all on public.queue_entries
for all to authenticated
using (
  public.owns_linkos_profile(profile_id)
  or public.owns_linkos_website(profile_id)
)
with check (
  public.owns_linkos_profile(profile_id)
  or public.owns_linkos_website(profile_id)
);

create policy queue_entries_public_insert on public.queue_entries
for insert to anon, authenticated
with check (
  public.is_public_linkos_profile(profile_id)
  or public.is_public_linkos_website_id(profile_id)
);

commit;
