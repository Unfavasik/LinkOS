# Security Summary

**Executive Status:** Overall risk reduced to **Low** across the audited application codebase (7 confirmed areas found and fixed in code/config, 0 known vulnerable npm packages out of 497 checked). Several database and hosting settings remain under **Needs Owner Validation** because they live inside your Supabase and hosting dashboards.

## Confirmed & Fixed

1. **Unsafe external links and attachment URLs (URL scheme validation)**
   - **Files:** `src/lib/safeUrl.ts`, `src/lib/safeUrl.test.ts`, `src/components/support/ReplyAttachments.tsx`, `src/components/profile/DesignLanguageLayouts.tsx`, `src/components/profile/TemplateSite.tsx`, `src/components/profile/ClothingRailLayout.tsx`, `src/components/profile/SalonProLayout.tsx`, `src/components/profile/LinksList.tsx`
   - **Risk:** User- or database-supplied URLs in Google Maps links, Instagram links, and support reply attachments were placed directly into `<a href>` / `<img src>` attributes without checking the protocol. A crafted `javascript:` or `data:text/html` / `data:image/svg+xml` value could execute script or trigger unsafe browser behavior.
   - **Fix:** Added a shared validation module (`src/lib/safeUrl.ts`) that allows only `http:` / `https:` links (plus `mailto:`/`tel:` and safe same-origin relative paths where intended), restricts attachment data URLs strictly to base64 raster images (`png`, `jpeg`, `webp`, `gif`, `bmp`), sanitizes download filenames, and excludes `.svg` from inline image previews.

2. **Overly permissive support file uploads**
   - **Files:** `src/components/support/AttachmentModal.tsx`, `src/components/support/SupportForm.tsx`
   - **Risk:** The attachment modal included a wildcard `"Other Files"` picker (`accept: '*'`) with no extension or MIME allowlist and passed raw filenames through without stripping path traversal characters.
   - **Fix:** Replaced the wildcard picker with an explicit safe allowlist (raster images, PDF, DOC/DOCX, TXT, MP4/WebM/MOV video), blocked dangerous file types (`.svg`, `.html`, `.htm`, `.js`, `.php`, `.exe`, shell scripts, etc.) on selection and drop, and sanitized filenames before processing.

3. **Unfiltered object spreads on database updates**
   - **Files:** `src/lib/adminAuth.ts`, `src/lib/websites.ts`
   - **Risk:** `updateAdminProfile` and `updateWebsite` spread incoming `patch` objects directly into `.update(...)`, creating a risk of unintended extra fields being forwarded if callers ever passed unvalidated input.
   - **Fix:** Replaced object spreads with explicit allowlisted field picks (`display_name` and validated `avatar_url` for admins; `name`, `slug`, `status`, and `content` for websites).

4. **Admin fallback email and verbose PII console logs**
   - **Files:** `src/lib/adminAuth.ts`, `src/pages/admin/AdminRoute.tsx`
   - **Risk:** `adminAuth.ts` logged admin emails, roles, and raw lookup errors to the browser console, and `AdminRoute.tsx` fell back to a hardcoded `'admin@linkos.dev'` string when an auth session had no email.
   - **Fix:** Removed email/role/error console logging from `adminAuth.ts` and replaced the hardcoded fallback email in `AdminRoute.tsx` with an empty string so auth continues to fail closed.

5. **Overly permissive default Postgres grants and disabled TLS verification in scripts**
   - **Files:** `scripts/push-schema.cjs`, `scripts/migrate-websites.cjs`, `scripts/add-step-numbers-column.cjs`
   - **Risk:** `push-schema.cjs` granted `ALL` default privileges on all new `public` tables and functions to `anon` and `authenticated`, and all three DB helper scripts set `ssl: { rejectUnauthorized: false }`.
   - **Fix:** Revoked default privileges from `public`, `anon`, and `authenticated` in `push-schema.cjs` (granting defaults only to `service_role`) and switched all three scripts to `rejectUnauthorized: true`.

6. **Mutable `search_path` and implicit `EXECUTE` on trigger functions**
   - **File:** `supabase/migrations/20261221120000_security_audit_hardening.sql`
   - **Risk:** Earlier migrations defined trigger functions (`guard_linkos_about_team_member`, `guard_linkos_new_signup`, `handle_linkos_new_auth_user`, `set_updated_at`) with mutable `search_path = public` / `public, auth`, and `enforce_linkos_feedback_private_insert` did not explicitly revoke `EXECUTE` from `PUBLIC`, `anon`, and `authenticated`.
   - **Fix:** Added a new idempotent, non-destructive migration that pins `search_path = ''` on those trigger functions and revokes `EXECUTE` from `public`, `anon`, and `authenticated`.

7. **Missing production HTTP security headers**
   - **Files:** `vercel.json`, `public/_headers`
   - **Risk:** Deployment configs lacked `Strict-Transport-Security`, `X-Frame-Options`, and `Content-Security-Policy`, leaving hosted pages weaker against downgrade, clickjacking, and script injection.
   - **Fix:** Added `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN` (preserving same-origin `/templates/preview/:id?embed=1` iframes), `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and a tuned `Content-Security-Policy` allowing Supabase (`*.supabase.co`), Google Fonts, Google Maps embeds, and HTTPS media/images without `'unsafe-eval'` or inline scripts.

## PoC Verification

Checks run after the final changes:
- **Unit tests:** `npx --yes tsx --test src/lib/*.test.ts` — **101 passed, 0 failed** (including 6 new tests in `src/lib/safeUrl.test.ts` verifying rejection of `javascript:`, `vbscript:`, `data:text/html`, `data:image/svg+xml`, path-traversal filenames, and dangerous file extensions like `.svg`, `.html`, `.jpg.php`, `.exe`, `.js`).
- **Production build:** `compile_applet` (Vite build) — **Succeeded**.
- **Type check:** `lint_applet` (`tsc --noEmit`) — **Succeeded with 0 errors**.
- **Dependency audit:** `bun audit` — **No vulnerabilities found (checked 497 packages)**.
- **Static sink scans:** Confirmed no `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, `child_process`, or client-exposed private secrets in `src/`, `index.html`, or `vercel.json`.

## Needs Owner Validation (Dashboard / External Settings)

- **Apply the new SQL migration:** Run `supabase/migrations/20261221120000_security_audit_hardening.sql` against your Supabase project (`gbhtrermfcoeunjqykbg`).
- **Supabase Security Advisor:** Open Dashboard → Security Advisor and verify zero warnings for missing RLS, exposed views, or mutable `search_path`.
- **Supabase Auth settings:** Confirm email verification, password strength / leaked-password protection, rate limits, exact **Site URL** and **Redirect URLs** (no loose wildcards), and enable **MFA** for all admin accounts.
- **Storage buckets:** Confirm `avatars`, `covers`, and `site-assets` contain only intended public media with strict size and MIME limits (keep any future private documents in private buckets using signed URLs).
- **Secrets & backups:** Confirm no real service-role key or DB password is set with a `VITE_` prefix in your hosting provider, and verify automated database backups are enabled.
- **CSP spot-check after deploy:** After deploying to Vercel or Cloudflare Pages, open the live site, sign in, open a template preview (`/templates/preview/:id`), check a Google Map embed, and confirm zero browser console CSP errors.
- **Rate limiting:** Enable Cloudflare WAF / Turnstile or gateway rate limiting on login, signup, password reset, support, and feedback submission flows.
