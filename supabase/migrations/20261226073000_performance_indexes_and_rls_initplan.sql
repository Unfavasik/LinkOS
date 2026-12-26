-- Add composite performance indexes for high-traffic queries and fix
-- auth_rls_initplan warnings by wrapping auth.uid() in (select auth.uid()).

-- 1. Performance indexes
create index if not exists websites_owner_status_idx
  on public.websites (owner_id, status);

create index if not exists orders_profile_created_idx
  on public.orders (profile_id, created_at desc);

create index if not exists analytics_events_profile_created_idx
  on public.analytics_events (profile_id, created_at desc);

create index if not exists products_profile_available_sort_idx
  on public.products (profile_id, available, sort_order);

create index if not exists links_profile_active_sort_idx
  on public.links (profile_id, is_active, sort_order);

-- 2. Fix auth_rls_initplan on public.feedback_votes
drop policy if exists feedback_votes_user_read on public.feedback_votes;
create policy feedback_votes_user_read
  on public.feedback_votes
  for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists feedback_votes_user_insert on public.feedback_votes;
create policy feedback_votes_user_insert
  on public.feedback_votes
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1
      from public.feedback f
      where f.id = feedback_votes.feedback_id
        and f.is_public is true
        and coalesce(f.status, 'new'::text) <> 'archived'::text
    )
  );

drop policy if exists feedback_votes_user_delete on public.feedback_votes;
create policy feedback_votes_user_delete
  on public.feedback_votes
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- 3. Fix auth_rls_initplan on public.analytics_events
drop policy if exists analytics_owner_read on public.analytics_events;
create policy analytics_owner_read
  on public.analytics_events
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = analytics_events.profile_id
        and p.user_id = ((select auth.uid()))::text
        and public.linkos_public_feature(public.linkos_resolve_user_plan(p.user_id), 'analytics'::text)
    )
  );

drop policy if exists analytics_website_owner_read on public.analytics_events;
create policy analytics_website_owner_read
  on public.analytics_events
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.websites w
      where (w.id)::text = analytics_events.profile_id
        and w.owner_id = (select auth.uid())
        and public.linkos_public_feature(public.linkos_resolve_user_plan((w.owner_id)::text), 'analytics'::text)
    )
  );

-- 4. Fix auth_rls_initplan on public.website_domains
drop policy if exists website_domains_owner_select on public.website_domains;
create policy website_domains_owner_select
  on public.website_domains
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.websites w
      where w.id = website_domains.website_id
        and (w.owner_id = (select auth.uid()) or public.is_linkos_manager())
    )
  );

drop policy if exists website_domains_owner_insert on public.website_domains;
create policy website_domains_owner_insert
  on public.website_domains
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.websites w
      where w.id = website_domains.website_id
        and w.owner_id = (select auth.uid())
    )
  );

drop policy if exists website_domains_owner_update on public.website_domains;
create policy website_domains_owner_update
  on public.website_domains
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.websites w
      where w.id = website_domains.website_id
        and (w.owner_id = (select auth.uid()) or public.is_linkos_manager())
    )
  )
  with check (
    exists (
      select 1
      from public.websites w
      where w.id = website_domains.website_id
        and (w.owner_id = (select auth.uid()) or public.is_linkos_manager())
    )
  );

drop policy if exists website_domains_owner_delete on public.website_domains;
create policy website_domains_owner_delete
  on public.website_domains
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.websites w
      where w.id = website_domains.website_id
        and (w.owner_id = (select auth.uid()) or public.is_linkos_manager())
    )
  );
