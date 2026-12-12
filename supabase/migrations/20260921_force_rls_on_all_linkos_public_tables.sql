-- LinkOS strict RLS hardening.
-- Apply to current and legacy LinkOS schemas; missing optional tables are skipped.
-- FORCE RLS ensures table owners are also subject to RLS policies.

begin;

do $$
declare
  v_table text;
  v_tables text[] := array[
    'profiles', 'user_profiles', 'products', 'links', 'analytics_events',
    'customers', 'orders', 'queue_entries', 'admins', 'admin_invites',
    'support_tickets', 'feedback', 'templates', 'guides', 'announcements',
    'websites', 'user_notifications', 'needle_chats', 'saved_templates',
    'plan_catalog', 'system_settings', 'account_deletion_requests',
    'website_revisions', 'website_products', 'website_messages',
    'website_bookings', 'website_reviews', 'website_domains',
    'website_analytics_events', 'website_payments'
  ];
begin
  foreach v_table in array v_tables loop
    if to_regclass(format('public.%I', v_table)) is not null then
      execute format('alter table public.%I enable row level security', v_table);
      execute format('alter table public.%I force row level security', v_table);
    end if;
  end loop;
end $$;

commit;
