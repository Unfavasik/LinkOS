-- Public Community Feedback Board & Authenticated Upvoting (Admin-Curated)
-- Every new user/guest feedback submission starts private (is_public = false).
-- Only Linkos staff/admins can publish a feedback item to the public Recent
-- Feedback board or hide it again. Sanitized RPCs never expose user emails.

alter table public.feedback
  add column if not exists is_public boolean not null default false,
  add column if not exists base_votes integer not null default 0 check (base_votes >= 0);

create index if not exists idx_feedback_public_board
  on public.feedback (is_public, status, created_at desc);

-- Server-side trigger: guarantee non-staff inserts can never self-publish.
create or replace function public.enforce_linkos_feedback_private_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_linkos_staff() then
    new.is_public := false;
    new.base_votes := 0;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_feedback_private_insert on public.feedback;
create trigger trg_feedback_private_insert
before insert on public.feedback
for each row
execute function public.enforce_linkos_feedback_private_insert();

create table if not exists public.feedback_votes (
  feedback_id uuid not null references public.feedback(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (feedback_id, user_id)
);

create index if not exists idx_feedback_votes_user_id
  on public.feedback_votes (user_id);

alter table public.feedback_votes enable row level security;
alter table public.feedback_votes force row level security;

drop policy if exists feedback_votes_user_read on public.feedback_votes;
create policy feedback_votes_user_read on public.feedback_votes
for select to authenticated
using (user_id = auth.uid());

drop policy if exists feedback_votes_user_insert on public.feedback_votes;
create policy feedback_votes_user_insert on public.feedback_votes
for insert to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1
    from public.feedback f
    where f.id = feedback_id
      and f.is_public is true
      and coalesce(f.status, 'new') <> 'archived'
  )
);

drop policy if exists feedback_votes_user_delete on public.feedback_votes;
create policy feedback_votes_user_delete on public.feedback_votes
for delete to authenticated
using (user_id = auth.uid());

drop policy if exists feedback_votes_staff_read on public.feedback_votes;
create policy feedback_votes_staff_read on public.feedback_votes
for select to authenticated
using (public.is_linkos_staff());

-- Sanitized public community board feed.
-- Returns ONLY real rows explicitly published by an admin (is_public = true).
-- Never returns email, user_id, or page_url.
create or replace function public.get_public_feedback_board(
  p_type text default null,
  p_status text default null,
  p_limit integer default 100
)
returns table (
  id uuid,
  feedback_type text,
  message text,
  rating integer,
  status text,
  admin_response text,
  author_label text,
  votes_count integer,
  viewer_has_voted boolean,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  with vote_totals as (
    select
      fv.feedback_id,
      count(*)::integer as live_votes,
      bool_or(fv.user_id = auth.uid()) as viewer_voted
    from public.feedback_votes fv
    group by fv.feedback_id
  )
  select
    f.id,
    coalesce(f.feedback_type, 'general') as feedback_type,
    f.message,
    f.rating,
    coalesce(f.status, 'new') as status,
    f.admin_response,
    case
      when nullif(trim(coalesce(up.display_name, '')), '') is not null
        then split_part(trim(up.display_name), ' ', 1)
      when nullif(trim(coalesce(f.name, '')), '') is not null
        and lower(trim(f.name)) not in ('guest user', 'linkos user')
        then split_part(trim(f.name), ' ', 1)
      else 'Community member'
    end as author_label,
    (coalesce(f.base_votes, 0) + coalesce(vt.live_votes, 0))::integer as votes_count,
    coalesce(vt.viewer_voted, false) as viewer_has_voted,
    f.created_at,
    f.updated_at
  from public.feedback f
  left join public.user_profiles up on up.user_id = f.user_id::text
  left join vote_totals vt on vt.feedback_id = f.id
  where f.is_public is true
    and coalesce(f.status, 'new') <> 'archived'
    and (p_type is null or p_type = '' or f.feedback_type = p_type)
    and (p_status is null or p_status = '' or f.status = p_status)
  order by (coalesce(f.base_votes, 0) + coalesce(vt.live_votes, 0)) desc, f.created_at desc
  limit greatest(1, least(coalesce(p_limit, 100), 100));
$$;

revoke all on function public.get_public_feedback_board(text, text, integer) from public;
grant execute on function public.get_public_feedback_board(text, text, integer) to anon, authenticated;

-- Authenticated atomic vote toggle. Rejects anonymous callers explicitly.
create or replace function public.toggle_feedback_vote(p_feedback_id uuid)
returns table (
  feedback_id uuid,
  voted boolean,
  votes_count integer
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_base integer := 0;
  v_exists boolean := false;
  v_deleted integer := 0;
  v_live integer := 0;
  v_voted boolean := false;
begin
  if v_uid is null then
    raise exception 'Authentication required to vote on feedback.'
      using errcode = '42501';
  end if;

  select true, coalesce(f.base_votes, 0)
    into v_exists, v_base
  from public.feedback f
  where f.id = p_feedback_id
    and f.is_public is true
    and coalesce(f.status, 'new') <> 'archived';

  if not coalesce(v_exists, false) then
    raise exception 'Feedback item is not available for voting.'
      using errcode = 'P0002';
  end if;

  delete from public.feedback_votes
  where public.feedback_votes.feedback_id = p_feedback_id
    and public.feedback_votes.user_id = v_uid;

  get diagnostics v_deleted = row_count;

  if v_deleted > 0 then
    v_voted := false;
  else
    insert into public.feedback_votes (feedback_id, user_id)
    values (p_feedback_id, v_uid)
    on conflict do nothing;
    v_voted := true;
  end if;

  select count(*)::integer
    into v_live
  from public.feedback_votes
  where public.feedback_votes.feedback_id = p_feedback_id;

  return query select p_feedback_id, v_voted, (v_base + coalesce(v_live, 0))::integer;
end;
$$;

revoke all on function public.toggle_feedback_vote(uuid) from public;
grant execute on function public.toggle_feedback_vote(uuid) to authenticated;
