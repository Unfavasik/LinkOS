-- Narrow, manager-guarded RPCs for Admin Custom Domains and Account Deletion Requests.
-- Keeps least-privilege column grants on public.website_domains (no direct authenticated
-- UPDATE on verified/status) and keeps purge_expired_account_deletions() non-exposed to clients.

create or replace function public.admin_set_website_domain_status(
  p_domain_id uuid,
  p_verified boolean,
  p_status text
)
returns public.website_domains
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_status text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_status, 'pending')));
  v_row public.website_domains;
begin
  if not public.is_linkos_manager() then
    raise exception 'Admin access required to update custom domain status.'
      using errcode = '42501';
  end if;

  if v_status not in ('pending', 'verified', 'failed', 'active') then
    raise exception 'Invalid domain status: %', v_status
      using errcode = '22023';
  end if;

  update public.website_domains
     set verified = coalesce(p_verified, false),
         status = v_status,
         updated_at = now()
   where id = p_domain_id
   returning * into v_row;

  if not found then
    raise exception 'Custom domain record not found.'
      using errcode = 'P0002';
  end if;

  return v_row;
end;
$function$;

revoke all on function public.admin_set_website_domain_status(uuid, boolean, text) from public, anon;
grant execute on function public.admin_set_website_domain_status(uuid, boolean, text) to authenticated;

create or replace function public.admin_cancel_account_deletion(p_request_id uuid)
returns public.account_deletion_requests
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_row public.account_deletion_requests;
begin
  if not public.is_linkos_manager() then
    raise exception 'Admin access required to cancel a deletion request.'
      using errcode = '42501';
  end if;

  update public.account_deletion_requests
     set status = 'cancelled',
         cancelled_at = now(),
         updated_at = now()
   where id = p_request_id
     and status = 'pending'
   returning * into v_row;

  if not found then
    raise exception 'Pending account deletion request not found.'
      using errcode = 'P0002';
  end if;

  return v_row;
end;
$function$;

revoke all on function public.admin_cancel_account_deletion(uuid) from public, anon;
grant execute on function public.admin_cancel_account_deletion(uuid) to authenticated;
