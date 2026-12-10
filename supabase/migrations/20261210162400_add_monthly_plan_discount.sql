alter table public.plan_catalog
  add column if not exists monthly_discount_percent numeric not null default 0
  check (monthly_discount_percent between 0 and 100);
