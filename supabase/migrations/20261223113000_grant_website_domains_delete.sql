-- Allow website owners and LinkOS managers to disconnect/delete their own
-- custom domain rows. RLS policy `website_domains_owner_delete` already
-- enforces ownership (`w.owner_id = auth.uid() or is_linkos_manager()`).
grant delete on table public.website_domains to authenticated;
