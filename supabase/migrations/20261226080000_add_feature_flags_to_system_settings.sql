-- Add feature_flags jsonb column to public.system_settings for one-click admin kill switches.
alter table public.system_settings
  add column if not exists feature_flags jsonb not null default '{
    "booking_queue": true,
    "storefront_orders": true,
    "custom_domains": true,
    "feedback_board": true,
    "ai_needle": true
  }'::jsonb;
