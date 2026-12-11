-- Scoped access policies for the newly configured WebP media buckets.
-- Public bucket visibility allows public object reads; uploads and mutations
-- remain limited to a signed-in user's own UUID folder.

begin;

create policy linkos_new_media_user_insert
  on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('avatars', 'covers', 'site-assets')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy linkos_new_media_user_update
  on storage.objects
  for update to authenticated
  using (
    bucket_id in ('avatars', 'covers', 'site-assets')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id in ('avatars', 'covers', 'site-assets')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy linkos_new_media_user_delete
  on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('avatars', 'covers', 'site-assets')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

commit;
