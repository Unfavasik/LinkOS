-- Storage upsert probes existing objects before inserting/replacing them.
-- Allow only authenticated LinkOS managers to see team WebP object rows.
begin;

drop policy if exists "linkos_team_media_manager_select" on storage.objects;
create policy "linkos_team_media_manager_select"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'site-assets'
    and (storage.foldername(name))[1] = 'team'
    and lower(name) like '%.webp'
    and public.is_linkos_manager()
  );

commit;
