begin;

-- Resolve the owning account for either a generated website ID or a legacy
-- profile ID, then write a private (non-broadcast) dashboard notification.
create or replace function public.notify_linkos_owner(
  p_profile_id text,
  p_title text,
  p_body text,
  p_link text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_recipient_id text;
  v_link text;
begin
  if coalesce(btrim(p_profile_id), '') = '' then
    return;
  end if;

  select w.owner_id::text
    into v_recipient_id
    from public.websites w
    where w.id::text = p_profile_id;

  if v_recipient_id is null then
    select p.user_id
      into v_recipient_id
      from public.profiles p
      where p.id = p_profile_id;
  end if;

  if coalesce(btrim(v_recipient_id), '') = '' then
    return;
  end if;

  v_link := case
    when p_link in ('/dashboard/orders', '/dashboard/queue') then p_link
    else '/dashboard/orders'
  end;

  insert into public.user_notifications (
    recipient_id,
    broadcast,
    kind,
    title,
    body,
    link
  ) values (
    v_recipient_id,
    false,
    'general',
    coalesce(nullif(left(btrim(p_title), 160), ''), 'New website activity'),
    left(coalesce(p_body, ''), 1000),
    v_link
  );
end;
$$;

-- Public clients cannot insert user_notifications; only these AFTER INSERT
-- triggers call the definer helper after an order/booking has passed RLS.
create or replace function public.notify_linkos_order_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_title text;
  v_body text;
begin
  -- Salon queue entries already create their own notification. Skip their
  -- mirrored ord_q_<queue-entry-id> order row to avoid duplicate alerts.
  if left(coalesce(new.id, ''), 6) = 'ord_q_' and exists (
    select 1
      from public.queue_entries q
      where q.id = substr(new.id, 7)
        and q.profile_id = new.profile_id
  ) then
    return new;
  end if;

  if new.product_name = 'Website contact inquiry' then
    v_title := 'New contact inquiry';
  else
    v_title := 'New order or booking';
  end if;

  v_body := coalesce(nullif(btrim(new.customer_name), ''), 'A customer')
    || ' — '
    || coalesce(nullif(btrim(new.product_name), ''), 'New order');

  perform public.notify_linkos_owner(
    new.profile_id,
    v_title,
    v_body,
    '/dashboard/orders'
  );
  return new;
end;
$$;

create or replace function public.notify_linkos_queue_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_body text;
begin
  v_body := coalesce(nullif(btrim(new.customer_name), ''), 'A customer')
    || ' joined the queue for '
    || coalesce(nullif(btrim(new.service_name), ''), 'a service');
  if new.token is not null then
    v_body := v_body || ' (Token #' || new.token::text || ')';
  end if;

  perform public.notify_linkos_owner(
    new.profile_id,
    'New booking request',
    v_body,
    '/dashboard/queue'
  );
  return new;
end;
$$;

revoke all on function public.notify_linkos_owner(text, text, text, text) from public, anon, authenticated;
revoke all on function public.notify_linkos_order_owner() from public;
revoke all on function public.notify_linkos_queue_owner() from public;
grant execute on function public.notify_linkos_order_owner() to anon, authenticated;
grant execute on function public.notify_linkos_queue_owner() to anon, authenticated;

drop trigger if exists notify_linkos_order_owner_after_insert on public.orders;
create trigger notify_linkos_order_owner_after_insert
after insert on public.orders
for each row execute function public.notify_linkos_order_owner();

drop trigger if exists notify_linkos_queue_owner_after_insert on public.queue_entries;
create trigger notify_linkos_queue_owner_after_insert
after insert on public.queue_entries
for each row execute function public.notify_linkos_queue_owner();

commit;
