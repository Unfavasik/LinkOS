# LinkOS — Complete Supabase Setup & Server-Side Security Guide

এই গাইডে LinkOS অ্যাপের **সমস্ত ডেটাবেস টেবিল, মাইগ্রেশন ফাইল, সার্ভার-সাইড সিকিউরিটি ট্রিগার, RLS পলিসি, Storage বাকেট, Auth সেটিংস এবং Verification কুয়েরি** ধাপে ধাপে দেওয়া আছে।

সমস্ত গুরুত্বপূর্ণ ওয়ার্কফ্লো (প্ল্যান লিমিট, এক টেমপ্লেটে একবারই ওয়েবসাইট, গ্লোবাল ইউনিক ইউআরএল/ইউজারনেম, Pro ব্র্যান্ডিং লক, অ্যাডমিন রোল কন্ট্রোল, স্যালন লাইভ কিউ/অর্ডার ভ্যালিডেশন, ফাইল আপলোড আইসোলেশন) **সরাসরি Supabase PostgreSQL সার্ভারে এনফোর্স করা হয়েছে**, তাই কেউ ব্রাউজার DevTools বা সরাসরি REST API কল করেও নিয়ম ভাঙতে বা ডেটা হ্যাক করতে পারবে না।

---

## ১. Environment Variables (`.env` / Hosting)

লোকাল ডেভেলপমেন্টের জন্য `.env` ফাইলে এবং Production হোস্টিংয়ে (Vercel / Netlify / Cloudflare) শুধুমাত্র নিচের দুটি **পাবলিক** ভ্যারিয়েবল সেট করুন:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_PUBLIC_KEY
```

> **সতর্কতা (গুরুত্বপূর্ণ):**
> - **কখনই** `service_role` key বা database password ফ্রন্টএন্ড কোড, `.env` (`VITE_*`), বা GitHub-এ রাখবেন না।
> - শুধুমাত্র `anon` (publishable) key ফ্রন্টএন্ডে থাকবে; সমস্ত সুরক্ষা Supabase-এর **RLS + FORCE RLS + PostgreSQL Triggers** দিয়ে সার্ভার-সাইডে পরিচালিত হবে।

---

## ২. ডেটাবেস Schema ও সমস্ত Migration ফাইল চালানোর সঠিক ক্রম

আপনি দুটি উপায়ে সমস্ত মাইগ্রেশন আপনার Supabase প্রোজেক্টে অ্যাপ্লাই করতে পারেন।

### উপায় A: Supabase CLI দিয়ে এক কমান্ডে (Recommended)

```bash
# ১. Supabase CLI লগইন ও প্রোজেক্ট লিঙ্ক করুন
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF

# ২. আগে থেকে বেস স্কিমা না থাকলে SQL Editor-এ supabase/schema.sql একবার চালান,
#    তারপর সমস্ত মাইগ্রেশন একসাথে পুশ করুন:
npx supabase db push
```

### উপায় B: Supabase Dashboard → SQL Editor দিয়ে ম্যানুয়ালি

**নতুন (ফ্রেশ) প্রোজেক্ট হলে** প্রথমে `supabase/schema.sql` চালান। এরপর নিচের তালিকা অনুযায়ী **ঠিক এই সিরিয়ালে** প্রতিটি মাইগ্রেশন ফাইল SQL Editor-এ চালান (আগের কোনো মাইগ্রেশন ইতিমধ্যে চালানো থাকলে শুধু বাকি নতুনগুলো চালালেই হবে — সব ফাইলই নিরাপদে পুনরায় চালানো যায় / idempotent):

| ক্রম | ফাইল (`supabase/migrations/...`) | কী কাজ করে (Server-Side) |
|---:|---|---|
| ০ | `supabase/schema.sql` | বেস টেবিল তৈরি (`profiles`, `plan_catalog`, `user_profiles`, `products`, `links`, `analytics_events`, `customers`, `orders`, `queue_entries`, `admins`, `admin_invites`, `support_tickets`, `feedback`, `templates`, `guides`, `announcements`, `websites`, `user_notifications`, `needle_chats`, `saved_templates`) |
| ১ | `20260921_fix_queue_view_and_optimize_auth_rls.sql` | `queue_status` ভিউয়ে `security_invoker` ও `security_barrier` চালু এবং ওয়েবসাইট RLS অপ্টিমাইজেশন |
| ২ | `20260921_force_rls_on_all_linkos_public_tables.sql` | সমস্ত পাবলিক টেবিলে `FORCE ROW LEVEL SECURITY` চালু |
| ৩ | `20260922_needle_profile_fields.sql` | প্রোফাইলে `social_links` ও `whatsapp_enabled` কলাম যোগ |
| ৪ | `20260925_linkos_least_privilege_rls.sql` | Least-privilege RLS, `is_linkos_owner` / `is_linkos_manager` / `is_linkos_staff` RBAC হেল্পার, অ্যাডমিন ইনভাইট রিডিম, সাপোর্ট টিকিট ও প্রোফাইল ফিল্ড গার্ড |
| ৫ | `20260926_align_template_catalog.sql` | স্ট্যান্ডার্ড টেমপ্লেট ক্যাটালগ সিড ও অ্যালাইনমেন্ট |
| ৬ | `20260926_revoke_unneeded_linkos_function_execute.sql` | ইন্টারনাল ট্রিগার ফাংশন থেকে পাবলিক `EXECUTE` অ্যাক্সেস বাতিল এবং `public_profiles` ও `public_websites` সিকিউরিটি-ব্যারিয়ার ভিউ |
| ৭ | `20261207_separate_account_and_page_usernames.sql` | অ্যাকাউন্ট ইউজারনেম (`user_profiles`) ও পেজ ইউজারনেম (`profiles`) আলাদা ও চেক RPC |
| ৮ | `20261209_fix_auth_user_profile_trigger_context.sql` | নতুন সাইনআপে `auth.users` ট্রিগার কনটেক্সট ফিক্স |
| ৯ | `20261210_admin_account_visibility.sql` | ভেরিফায়েড স্টাফদের জন্য অ্যাডমিন প্যানেলে ইউজার তালিকা দেখার পলিসি |
| ১০ | `20261210_admin_assign_user_plan.sql` | শুধুমাত্র `owner`/`admin`-এর জন্য ইউজারের প্ল্যান পরিবর্তনের নিরাপদ `admin_assign_user_plan` RPC |
| ১১ | `20261210_configurable_plan_catalog.sql` | ডাইনামিক `plan_catalog` টেবিল (Free / Starter / Pro) ও প্রাইসিং/কোটা ম্যানেজমেন্ট |
| ১২ | `20261210_global_maintenance_mode.sql` | গ্লোবাল মেইনটেনেন্স মোড (`system_settings`) — শুধু `owner`/`admin` পরিবর্তন করতে পারবে |
| ১৩ | `20261210_website_analytics_visibility.sql` | ওয়েবসাইট-লেভেল অ্যানালিটিক্স হেল্পার (`owns_linkos_website`, `is_public_linkos_website_id`) |
| ১৪ | `20261210162400_add_monthly_plan_discount.sql` | প্ল্যান ক্যাটালগে মান্থলি ডিসকাউন্ট কলাম |
| ১৫ | `20261210162900_starter_three_websites.sql` | Starter প্ল্যানে ৩টি ওয়েবসাইট লিমিট আপডেট |
| ১৬ | `20261210163400_normalize_plan_features.sql` | প্ল্যান ফিচার লিস্ট নরমালাইজেশন |
| ১৭ | `20261210163700_restore_free_plan_benefits.sql` | Free প্ল্যান বেনিফিট অ্যালাইনমেন্ট |
| ১৮ | `20261210163900_remove_free_website_feature_copy.sql` | Free প্ল্যান ফিচার টেক্সট ক্লিনআপ |
| ১৯ | `20261210164200_remove_plan_storage_quotas.sql` | স্টোরেজ কোটা কপি ক্লিনআপ |
| ২০ | `20261210170000_enforce_plan_limits.sql` | সার্ভার-সাইডে প্ল্যান কোটা, প্রো টেমপ্লেট ও কাস্টম স্লাগ এনফোর্সমেন্ট |
| ২১ | `20261210180000_account_deletion_requests.sql` | ৭-দিনের গ্রেস পিরিয়ড সহ `account_deletion_requests` টেবিল ও ইউজার ক্যানসেল/রিকোয়েস্ট RPC |
| ২২ | `20261211_salon_template_and_queue.sql` | স্যালন টেমপ্লেট (`salon-pro`), `queue_entries.customer_photo`, `service_price`, ও `orders.customer_photo` / `token` |
| **২৩** | **`20261211180000_server_side_workflow_hardening.sql`** | **সম্পূর্ণ সার্ভার-সাইড অ্যান্টি-হ্যাক হার্ডেনিং (নিচে বিস্তারিত দেখুন)** |
| **২৪** | **`20261212150000_user_signup_onboarding_data.sql`** | **`user_profiles` টেবিলে `signup_persona`, `signup_interests`, `referral_source`, `onboarding_completed_at` কলাম যোগ, `auth.users` মেটাডেটা সিঙ্ক ট্রিগার, পুরোনো ইউজারদের ব্যাকফিল এবং সার্ভার-সাইড ইনপুট ভ্যালিডেশন (Admin User View-এ দেখানোর জন্য)** |
| **২৫** | **`20261212170000_about_team_and_signup_toggle.sql`** | **About পেজের টিম মেম্বার (`about_team_members`) টেবিল, RLS (হাইড করা মেম্বার পাবলিক API থেকে সম্পূর্ণ ব্লক), `site-assets/team/*.webp` ম্যানেজার-অনলি WebP আপলোড পলিসি, এবং `system_settings`-এ New Signups ON/OFF টগল ও `auth.users` সার্ভার-সাইড গার্ড** |

---

## ৩. সার্ভার-সাইডে কী কী সুরক্ষা (Anti-Tamper Rules) চালু করা হয়েছে?

`20261211180000_server_side_workflow_hardening.sql` চালানোর পর নিচের প্রতিটি নিয়ম **PostgreSQL ডাটাবেস লেভেলে** লক হয়ে যাবে:

1. **সকল ২২+ টেবিলে RLS + FORCE RLS:** কোনো টেবিলই আনঅথরাইজড ইউজার বা অ্যাকাউন্টের বাইরে রিড/রাইট করা যাবে না।
2. **এক টেমপ্লেটে একবারই ওয়েবসাইট (One Website Per Template):** একই ইউজার একই `template_id` দিয়ে দ্বিতীয় ওয়েবসাইট তৈরি করতে চাইলে ডাটাবেস ট্রিগার ও ইউনিক ইনডেক্স তা ব্লক করবে। আগে পুরোনো ওয়েবসাইট ডিলিট করতে হবে।
3. **গ্লোবাল ইউনিক পেজ অ্যাড্রেস ও রিজার্ভড নাম ব্লক:** `websites.slug`, `profiles.username`, এবং `user_profiles.username` — তিন টেবিল জুড়ে ইউনিকনেস ডাটাবেস ট্রিগার দিয়ে এনফোর্স করা হয়। কেউ অন্য ইউজারের নাম বা সিস্টেম রুট (`admin`, `dashboard`, `login`, `api`, `site`, `pricing`, `templates` ইত্যাদি) নিতে পারবে না।
4. **প্ল্যান ও রোল স্পুফিং প্রতিরোধ:** সাধারণ ইউজার কখনোই নিজের `plan`, `role`, `verified`, `is_suspended`, বা `owner_id` পরিবর্তন করতে পারবে না। শুধু ভেরিফায়েড `owner` / `admin` `admin_assign_user_plan` RPC দিয়ে প্ল্যান বদলাতে পারবে।
5. **প্ল্যান কোটা, প্রো টেমপ্লেট ও ব্র্যান্ডিং লক:**
   - Free / Starter / Pro ওয়েবসাইট ও প্রোডাক্ট কোটা সরাসরি `public.plan_catalog` থেকে যাচাই হয়।
   - Pro মার্ক করা টেমপ্লেট (`templates.is_pro = true`) ফ্রি ইউজার API কল করেও ব্যবহার করতে পারবে না।
   - যে প্ল্যানে `"Remove Linkos branding"` নেই, সেই ইউজার `show_branding = false` পাঠালেও সার্ভার তা জোর করে `true` করে দেয় (সেভ ও পাবলিক ভিউ দুটোতেই)।
   - যে প্ল্যানে ডিসকাউন্ট নেই, সেই ইউজারের প্রোডাক্টের `discount_pct` ও `offer_price` সার্ভার অটোমেটিক `null` করে দেয়।
6. **কাস্টমারের ফোন নম্বর প্রাইভেসি (`public_queue_entries`):**
   - স্যালন ওয়েবসাইটের পাবলিক ভিজিটররা `public_queue_entries` ভিউ থেকে লাইভ লাইন ও নিজের টোকেন নম্বর দেখতে পাবে, কিন্তু অন্য কাস্টমারের `customer_phone` কখনোই দেখতে পারবে না।
   - শুধুমাত্র স্যালন ওনার (নিজের ড্যাশবোর্ডে) এবং ভেরিফায়েড স্টাফ সম্পূর্ণ `queue_entries` ও `orders` দেখতে পারবে।
7. **স্যালন কিউ ও অর্ডার অ্যান্টি-ট্যাম্পারিং:**
   - পাবলিক ভিজিটর বুকিং করলে স্ট্যাটাস সার্ভার থেকে বাধ্যতামূলক `waiting` (queue) ও `pending` (order) সেট হয়।
   - একই সময়ে দুজন বুকিং করলেও `pg_advisory_xact_lock` দিয়ে সার্ভার অটোমেটিক সিরিয়াল টোকেন নম্বর দেয় (ডুপ্লিকেট টোকেন হবে না)।
   - কাস্টমারের ছবি শুধুমাত্র বৈধ `https://`, `/`, বা ছোট `data:image/(webp|jpeg|png);base64` (সর্বোচ্চ ~350KB) হতে হবে — ক্ষতিকর স্ক্রিপ্ট URL ব্লক হবে।
   - লাইভ `/site/<slug>` ওয়েবসাইটের `website.id` দিয়ে বুকিং, অর্ডার ও অ্যানালিটিক্স সম্পূর্ণ সাপোর্টেড।
8. **Storage UUID ফোল্ডার আইসোলেশন:**
   - লগইন করা ইউজার শুধুমাত্র নিজের `{auth.uid()}/...` ফোল্ডারেই ছবি/ভিডিও আপলোড, আপডেট বা ডিলিট করতে পারবে। অন্য কারো ফাইল মুছতে বা বদলাতে পারবে না।
9. **৭-দিনের অ্যাকাউন্ট ডিলিট পার্জ ফিক্স:**
   - `purge_expired_account_deletions()` সঠিকভাবে `queue_entries`, `orders`, `customers`, `analytics_events`, `products`, `links`, `websites`, `profiles`, `user_profiles`, `saved_templates`, `user_notifications`, `support_tickets`, `needle_chats` এবং `auth.users` পরিষ্কার করে।
10. **Least-Privilege Function Grants:** সমস্ত ইন্টারনাল ট্রিগার ও পার্জ ফাংশন থেকে `public`, `anon`, `authenticated` এর `EXECUTE` অনুমতি বাতিল করা হয়েছে।

---

## ৪. Supabase Dashboard-এ যে ম্যানুয়াল সেটিংসগুলো করতে হবে

SQL মাইগ্রেশন চালানোর পর **Supabase Dashboard**-এ নিচের ৫টি ধাপ অবশ্যই কনফিগার করুন:

### ধাপ ৪.১ — Storage Buckets তৈরি করুন

**Dashboard → Storage → New bucket** এ গিয়ে নিচের বাকেটগুলো তৈরি করুন:

| Bucket Name | Public Bucket? | File Size Limit | Allowed MIME Types |
|---|---:|---:|---|
| `logos` | **ON (Public)** | `5 MB` | `image/webp` |
| `products` | **ON (Public)** | `100 MB` *(ভিডিও সাপোর্ট থাকলে)* অথবা `10 MB` | `image/webp, video/webm` |
| `avatars` | **ON (Public)** | `5 MB` | `image/webp` |
| `covers` | **ON (Public)** | `10 MB` | `image/webp` |
| `site-assets` | **ON (Public)** | `10 MB` | `image/webp` |

সব ছবি—JPG, PNG, SVG সহ—ক্লায়েন্টে WebP-তে রূপান্তরিত হয়; conversion ব্যর্থ হলে upload বাতিল হয়, মূল ফরম্যাটে সংরক্ষণ করা হয় না। `products` bucket-এ ভিডিও আলাদা `video/webm` হিসেবে রাখা হয়।

> নোট: `avatars`, `covers` ও `site-assets`-এ Upload/Update/Delete শুধু sign-in করা user-এর নিজস্ব UUID folder-এ সীমিত; এই পলিসিগুলো `20261211190000_media_bucket_policies.sql` migration-এ সেট হয়। Dashboard থেকে নতুন কোনো "Allow all" পলিসি যোগ করবেন না।

### ধাপ ৪.২ — Authentication সেটিংস

**Dashboard → Authentication → URL Configuration:**
- **Site URL:** `https://linkos-app.pages.dev`।
- **Redirect URLs:** নিচের URL গুলো যোগ করুন:
  - `https://linkos-app.pages.dev/**`
  - `http://localhost:3000/**` (লোকাল টেস্টিংয়ের জন্য)

**Dashboard → Authentication → Providers → Email:**
- **Confirm email:** `ON` রাখুন (যাতে ভুয়া ইমেইল দিয়ে স্প্যাম অ্যাকাউন্ট তৈরি না হয়)।
- **Secure email change:** `ON` রাখুন।
- **Minimum password length:** অন্তত `8` অক্ষর সেট করুন।

**Dashboard → Authentication → Rate Limits:**
- ডিফল্ট rate limit চালু রাখুন (ব্রুট-ফোর্স লগইন ও OTP স্প্যাম আটকানোর জন্য)।

### ধাপ ৪.৩ — প্রথম Owner (Super Admin) অ্যাকাউন্ট যুক্ত করুন

প্রথমে আপনার নিজের ইমেইল দিয়ে LinkOS অ্যাপে সাধারণ ইউজার হিসেবে Sign Up করুন। তারপর **SQL Editor**-এ নিচের কুয়েরিটি একবার চালিয়ে নিজেকে `owner` বানান (`your-email@example.com` এর জায়গায় নিজের ইমেইল দিন):

```sql
insert into public.admins (email, role, is_active, display_name)
values ('your-email@example.com', 'owner', true, 'Owner')
on conflict (email) do update
set role = 'owner', is_active = true, updated_at = now();
```

> এরপর থেকে আপনি `/admin` প্যানেল থেকে অন্য `admin` বা `support` স্টাফদের ইনভাইট করতে পারবেন — তাদের আর ম্যানুয়ালি SQL চালাতে হবে না।

### ধাপ ৪.৪ — ৭-দিনের অ্যাকাউন্ট ডিলিট অটো-পার্জ (`pg_cron`) চালু করুন

ইউজার Delete Account রিকোয়েস্ট দিলে ৭ দিন পর ডেটা স্বয়ংক্রিয়ভাবে মুছতে চাইলে:

1. **Dashboard → Database → Extensions** এ গিয়ে `pg_cron` এনাবল করুন।
2. **SQL Editor**-এ নিচের কমান্ডটি একবার চালান (প্রতিদিন রাত ৩টায় চলবে):

```sql
select cron.schedule(
  'linkos-purge-expired-accounts',
  '0 3 * * *',
  $$select public.purge_expired_account_deletions();$$
);
```

### ধাপ ৪.৫ — (ঐচ্ছিক) Database Backups ও Leaked Password Protection

- **Dashboard → Database → Backups:** Pro প্ল্যান থাকলে Daily Backup / PITR চালু রাখুন।
- **Dashboard → Authentication → Settings → Security:** **Leaked Password Protection** (HaveIBeenPwned চেক) চালু রাখুন।

---

## ৫. সবকিছু ঠিকমতো বসেছে কিনা যাচাই করার SQL (Verification Checklist)

মাইগ্রেশন চালানোর পর **SQL Editor**-এ নিচের কুয়েরিটি চালান। প্রতিটি চেকের ফলাফল নিচে দেওয়া প্রত্যাশিত আউটপুটের সাথে মিলিয়ে নিন:

```sql
-- ১. কোনো পাবলিক টেবিলে RLS বা FORCE RLS বাদ পড়েছে কিনা চেক করুন (ফলাফল ০ রো হওয়া উচিত)
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and rowsecurity = false;

-- ২. সমস্ত টেবিলে FORCE RLS (relforcerowsecurity = true) চালু আছে কিনা চেক করুন
select c.relname as table_name, c.relrowsecurity as rls_on, c.relforcerowsecurity as force_rls_on
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
order by c.relname;

-- ৩. গুরুত্বপূর্ণ অ্যান্টি-ট্যাম্পার ট্রিগারগুলো অ্যাক্টিভ আছে কিনা চেক করুন
select event_object_table as table_name, trigger_name
from information_schema.triggers
where trigger_schema = 'public'
order by event_object_table, trigger_name;

-- ৪. প্রাইভেসি-সেফ পাবলিক ভিউ ও টেমপ্লেট সংখ্যা চেক করুন
select table_name as view_name
from information_schema.views
where table_schema = 'public'
  and table_name in ('public_profiles', 'public_websites', 'public_queue_entries');

select id, name, category, is_pro, is_active from public.templates order by id;

-- ৫. আপনার Owner অ্যাডমিন রো ঠিক আছে কিনা চেক করুন
select email, role, is_active from public.admins;
```

**সব ঠিক থাকলে:**
- কুয়েরি ১-এ **০টি রো** আসবে।
- কুয়েরি ২-এ সমস্ত LinkOS টেবিলে `rls_on = true` এবং `force_rls_on = true` দেখাবে।
- কুয়েরি ৩-এ `enforce_website_plan_limits_trg`, `guard_linkos_profile_fields_trg`, `enforce_product_plan_limits_trg`, `guard_linkos_public_queue_insert_trg`, `guard_linkos_public_order_insert_trg`, এবং `guard_linkos_feedback_fields_trg` দেখাবে।
- কুয়েরি ৪-এ ৩টি সিকিউর ভিউ (`public_profiles`, `public_websites`, `public_queue_entries`) এবং সমস্ত টেমপ্লেট (`salon-pro` সহ) দেখাবে।

---

## ৬. 2026-12-12 final hardening pass

The connected production project `gbhtrermfcoeunjqykbg` has these migrations live:

- `20261212100000_server_side_account_deletion_and_slug_resolution` (version `20261212030229`)
- `20261212110000_admin_public_route_and_feature_permissions` (version `20261212030551`)

The migrations add schema-compatible account deletion RPCs/table and public slug resolution, fix the security-invoker public-view permission error for the boolean `linkos_public_feature` helper, and add a minimal suspended-route result without exposing private owner data. The obsolete `queue_tokens` reference is not used.

Configured Supabase is authoritative. Failed server writes are not reported as local success, and browser localStorage/sessionStorage is no longer used for application persistence. Legacy browser keys are cleared at startup; current-page compatibility state is volatile in-memory only.

All supported image inputs (JPG/JPEG, PNG, WebP, SVG, GIF, BMP, and AVIF) are converted to WebP before image upload. Conversion failure aborts the upload. Product video remains `video/webm`.

Admin business views show avatar, username, plan, suspension state, and each owned website as a direct link. Admin suspension hides public content and public routes display a dedicated “Site Suspended” message. Manager/admin authorization remains enforced by database policies.

Final validation completed: TypeScript check, Vite production build, and `git diff --check`. No commit or push had been performed before this requested GitHub deployment.

The follow-up migration `20261212120000_website_level_suspension` is also live (version `20261212035932`). It adds database-enforced per-website suspension fields and manager-only moderation protection. Admins can suspend one website or all websites for a business; suspended websites are removed from public views and show a suspension message on their public URL.

Supabase auth sessions use refresh-safe browser session storage so a signed-in user remains logged in after a page refresh. LinkOS application records are still not persisted in browser storage; only the authentication session uses this storage because Supabase requires a client-side session token to restore login.

No `service_role` key or database password belongs in frontend environment variables.
