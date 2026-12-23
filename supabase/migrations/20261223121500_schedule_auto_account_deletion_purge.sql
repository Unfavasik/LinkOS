-- Automatically purge expired account deletion requests after their 7-day grace window.
-- `account_deletion_requests.scheduled_purge_at` defaults to `now() + interval '7 days'`.
-- `purge_expired_account_deletions()` deletes all user-owned profiles, websites, products,
-- links, orders, customers, analytics_events, queue_entries, notifications, tickets,
-- feedback, saved_templates, needle_chats, user_profiles, and auth.users rows.

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if exists (select 1 from cron.job where jobname = 'linkos-hourly-account-deletion-purge') then
      perform cron.unschedule('linkos-hourly-account-deletion-purge');
    end if;

    perform cron.schedule(
      'linkos-hourly-account-deletion-purge',
      '15 * * * *',
      'select public.purge_expired_account_deletions();'
    );
  end if;
end;
$$;
