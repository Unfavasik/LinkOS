# LinkOS security review and hardening plan

**Review date:** 2026-12-12
**Supabase project:** `gbhtrermfcoeunjqykbg`
**Repository:** `https://github.com/Unfavasik/LinkOS`
**Scope:** full client persistence/upload surface, Supabase RLS/policies/functions/views/storage, plan/privilege enforcement, account deletion, public slug routing, admin visibility, and suspension controls.

## Executive result

Security-critical plan and privilege controls are enforced in PostgreSQL/Supabase rather than trusted only in the browser. A Free user changing JavaScript, localStorage, DevTools state, or calling the Supabase REST API directly cannot grant themselves a plan, role, verification state, unbranded mode, premium template access, over-quota websites/products, or plan-gated analytics access when the request reaches the database.

The application fails closed for configured Supabase operations: failed server writes are not reported as successful local-only writes, and configured-backend reads do not merge spoofable localStorage records into the authoritative result. The deliberate exception is offline/local mode when Supabase is not configured.

## Live server-side enforcement

The live project has RLS on the LinkOS public tables, owner/staff/manager policies, protected profile fields, plan catalog controls, plan-limit triggers, plan-feature sanitization, analytics visibility gates, public projection views, and UUID-folder storage write policies. The deployed enforcement triggers include `trg_enforce_website_plan_limits`, `trg_enforce_product_plan_limits`, and `guard_linkos_profile_fields`.

The public `public_profiles` and `public_websites` views are security-invoker/security-barrier projections and do not expose private ownership/auth fields. Public analytics/order/queue paths are policy- and trigger-constrained, and storage buckets accept only their configured WebP (and products WebM) content types. The client conversion pipeline accepts JPG/JPEG, PNG, WebP, SVG, GIF, BMP, and AVIF up to the raw input limit, converts them to WebP, and sends only the WebP output to image buckets.

## Live migrations

`20261212100000_server_side_account_deletion_and_slug_resolution` is live as version `20261212030229`. It adds the schema-compatible `account_deletion_requests` table and RLS, authenticated request/cancel RPCs, manager/service-role guarded purge RPC, and `resolve_linkos_public_slug`. It intentionally does not use the obsolete `queue_tokens` table or the older optional `website_domains` schema.

`20261212110000_admin_public_route_and_feature_permissions` is live as version `20261212030551`. It grants only the boolean `linkos_public_feature` execution required by security-invoker public views and adds a minimal `suspended` result to public slug resolution. It does not grant users mutation or RBAC powers.

Live checks confirmed the account-deletion table/policy, all new RPCs, public views, five image storage buckets with configured limits, plan/profile enforcement triggers, and no deployed function containing the obsolete `queue_tokens` reference.

## Client fail-closed changes

Configured Supabase failures throw instead of creating a fake local success for profile and plan changes, products, links, customers, orders, queue entries, analytics, feedback, saved templates, support tickets, account deletion, image uploads, and video uploads. `setUserPlan()` no longer mutates localStorage. Configured reads for authoritative business data, feedback, tickets, saved templates, analytics, and queue data no longer fall back to localStorage as if the server had accepted or returned those records.

The pricing page no longer treats a local plan mutation as a real upgrade. Real plan assignment remains a manager-controlled server operation; payment/billing integration is outside this audit and must be connected before presenting a production purchase flow.

Browser `localStorage` and `sessionStorage` are no longer used for application persistence. The app clears keys left by older builds at startup; current-page-only compatibility data uses a volatile in-memory adapter and authoritative records remain server-backed.

## Admin and suspension behavior

The admin business view now shows each business avatar, username, plan, publication/suspension state, and every owned website as a direct link. The user detail view shows the account identity and owned websites. Suspension and verification changes remain database-authorized manager operations; ordinary users cannot change those fields through REST, DevTools, or local state.

When an admin suspends a business, public profile and website views stop returning its content. Public profile routes and `/site/<slug>` render a dedicated “Site Suspended” message instead of an ambiguous generic 404. The status response contains only the suspended route state and slug, not private owner data.

## Validation completed

- `tsc --noEmit` — passed.
- Vite production build — passed. Existing warnings remain for `__dirname` in Vite configuration and a large application bundle.
- `git diff --check` — passed.
- Supabase migration history — both final migrations are present and live.
- Live privilege check — `anon` and `authenticated` can execute the boolean public-feature helper and slug resolver required by public views; no mutation/RBAC grant was added.
- Supabase issue checks — security/performance/health checks completed; no critical finding reported.

## Remaining advisor warnings and meaning

Supabase still reports warnings for intentionally callable SECURITY DEFINER helper/RBAC RPCs, including the public slug resolver and manager-guarded plan assignment; their SQL-side authorization and narrow return values remain authoritative. It also reports disabled leaked-password protection, an RLS initialization-plan performance warning, multiple permissive policies, and unused-index informational notices. These are not evidence that a Free user can bypass plan gates. Leaked-password protection should be enabled in the Supabase Auth dashboard.

This work changed the working tree only. No commit or push was performed.

## Regression fix: refresh login and per-website moderation

The initial browser-storage cleanup also cleared Supabase's auth session, which caused logout after refresh. Supabase auth now uses refresh-safe browser session storage; application data remains non-persistent in browser storage. The live `website_level_suspension` migration adds manager-only `websites.is_suspended` fields and filtering, so admins can suspend one selected website or all websites owned by a business. Public views and slug resolution enforce the website-level state server-side.
