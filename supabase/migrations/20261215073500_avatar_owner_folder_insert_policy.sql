-- Narrow fallback for authenticated avatar inserts: Storage sets owner_id from
-- the authenticated request, so requiring it to match the first UUID folder
-- preserves per-user isolation alongside the existing auth.uid() policy.
-- Other buckets and UPDATE/DELETE permissions are unchanged.
begin;

create policy linkos_avatar_owner_folder_insert
  on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and owner_id is not null
    and (storage.foldername(name))[1] = owner_id
  );

commit;
