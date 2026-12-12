begin;

-- The custom-domain resolver was previously prepared for an optional
-- website_domains table. Create the binding table when it is absent so a
-- verified domain has a real server-side owner and moderation path.
create table if not exists public.website_domains (
  id uuid primary key default gen_random_uuid(),
  website_id uuid not null references public.websites(id) on delete cascade,
  domain text not null,
  verified boolean not null default false,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists website_domains_domain_lower_uidx
  on public.website_domains (lower(btrim(domain)));
create index if not exists website_domains_website_id_idx
  on public.website_domains (website_id);

alter table public.website_domains enable row level security;
alter table public.website_domains force row level security;

drop policy if exists website_domains_owner_select on public.website_domains;
create policy website_domains_owner_select on public.website_domains
  for select to authenticated
  using (
    exists (
      select 1 from public.websites w
      where w.id = website_domains.website_id
        and (w.owner_id = auth.uid() or public.is_linkos_manager())
    )
  );

drop policy if exists website_domains_owner_insert on public.website_domains;
create policy website_domains_owner_insert on public.website_domains
  for insert to authenticated
  with check (
    exists (
      select 1 from public.websites w
      where w.id = website_domains.website_id
        and w.owner_id = auth.uid()
    )
  );

drop policy if exists website_domains_owner_update on public.website_domains;
create policy website_domains_owner_update on public.website_domains
  for update to authenticated
  using (
    exists (
      select 1 from public.websites w
      where w.id = website_domains.website_id
        and (w.owner_id = auth.uid() or public.is_linkos_manager())
    )
  )
  with check (
    exists (
      select 1 from public.websites w
      where w.id = website_domains.website_id
        and (w.owner_id = auth.uid() or public.is_linkos_manager())
    )
  );

drop policy if exists website_domains_owner_delete on public.website_domains;
create policy website_domains_owner_delete on public.website_domains
  for delete to authenticated
  using (
    exists (
      select 1 from public.websites w
      where w.id = website_domains.website_id
        and (w.owner_id = auth.uid() or public.is_linkos_manager())
    )
  );

create or replace function public.resolve_linkos_custom_domain(p_domain text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_domain text := regexp_replace(lower(btrim(coalesce(p_domain, ''))), ':\\d+$', '');
  v_website jsonb;
  v_suspended boolean;
begin
  if v_domain = '' or length(v_domain) > 253
     or v_domain !~ '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$' then
    return null;
  end if;

  if v_domain = 'linkos-app.pages.dev'
     or v_domain like '%%.pages.dev'
     or v_domain = 'linkos.app'
     or v_domain like '%%.linkos.app'
     or v_domain = 'linkos.in'
     or v_domain like '%%.linkos.in'
     or v_domain = 'localhost'
     or v_domain like '%%.localhost'
     or v_domain like '%%.local' then
    return null;
  end if;

  select exists (
    select 1
    from public.website_domains d
    join public.websites w on w.id = d.website_id
    left join public.profiles p on p.user_id = w.owner_id::text
    where lower(btrim(d.domain)) = v_domain
      and coalesce(d.verified, false) is true
      and lower(btrim(coalesce(d.status, ''))) in ('active', 'verified', 'live')
      and (coalesce(w.is_suspended, false) is true or coalesce(p.is_suspended, false) is true)
  ) into v_suspended;

  if v_suspended then
    return jsonb_build_object('kind', 'suspended', 'domain', v_domain);
  end if;

  select to_jsonb(w)
    into v_website
  from public.public_websites w
  join public.website_domains d on d.website_id = w.id
  where lower(btrim(d.domain)) = v_domain
    and coalesce(d.verified, false) is true
    and lower(btrim(coalesce(d.status, ''))) in ('active', 'verified', 'live')
  limit 1;

  if v_website is null then
    return null;
  end if;

  return jsonb_build_object('kind', 'website', 'domain', v_domain, 'data', v_website);
end;
$$;

revoke all on function public.resolve_linkos_custom_domain(text) from public;
grant execute on function public.resolve_linkos_custom_domain(text) to anon, authenticated;

grant select on public.website_domains to authenticated;

commit;
