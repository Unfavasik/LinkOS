# Universal Security Audit & Hardening Playbook (`security-universal.md`)

> **Purpose:** Give this file to any AI coding agent (Claude Code, Codex, Cursor, Windsurf, Gemini CLI, Cline, etc.) before launching or modifying a web app, API, AI feature, or Supabase project. The agent must inspect, fix, and verify the codebase against all 18 vulnerability classes below plus Supabase and website hardening rules.

---

## Agent Instructions (Read First)

You are acting as a senior application security engineer. When asked to audit or secure a project using this file, follow these rules strictly:

1. **Recon before editing:** Map the tech stack, routes, API endpoints, server actions, database schema, Supabase policies/migrations, storage buckets, webhook handlers, AI/LLM tool calls, and environment variable usage.
2. **Evidence over guessing:** Report a vulnerability as `CONFIRMED` only when you trace the exact code path (file path + line numbers + attacker input + missing control + impact). If an issue depends on dashboard or deployment settings you cannot see in the repo, mark it `NEEDS_VALIDATION` and list the exact check the owner must run.
3. **Never leak or commit secrets:** Never print full secret values in logs, comments, or reports. Never run destructive attacks against live production endpoints.
4. **Fix safely without breaking features:** Patch confirmed issues with minimal, idiomatic code changes. Preserve existing UX, API contracts for legitimate users, and TypeScript/build health.
5. **Defense in depth:** Enforce authorization, validation, and data boundaries on the **server and database**—never rely on frontend UI hiding or client-side checks.
6. **Optional deep audit:** For large repositories, pair this checklist with Cloudflare's open-source multi-phase audit skill: `https://github.com/cloudflare/security-audit-skill` (supports unit review, diff/PR review, and threat modeling).
7. **Always finish with a verification report:** List every file changed, every confirmed issue fixed, every `NEEDS_VALIDATION` dashboard check remaining, and the exact build/test checks run.

### Copy-Paste Prompt for Any AI Agent

```text
Read security-universal.md and run a full security audit and remediation on this repository.
1. Check all 18 vulnerability classes and the Supabase & Website Hardening sections.
2. Trace real code paths first, then fix every CONFIRMED vulnerability without breaking existing functionality.
3. Never probe live production endpoints or print real secret values.
4. Create/update RLS migrations, Zod/server validation, CORS/CSRF/header configs, and webhook signature checks where needed.
5. Finish with a concise report separating: Fixed (with file paths), NEEDS_VALIDATION (dashboard/env checks), and Tests/Build status.
```

---

## Quick Reference: All 18 Security Holes

| # | Vulnerability | Typical Attack Example | Core Fix |
|---|---|---|---|
| 1 | SQL Injection | `' OR 1=1 --` | Parameterized queries / ORM bindings only |
| 2 | Cross-Site Scripting (XSS) | `<script>steal(cookie)</script>` | Auto-escape output, sanitize HTML, strict CSP |
| 3 | Cross-Site Request Forgery (CSRF) | `<form action="bank.com/send">` | `SameSite` cookies + Origin/CSRF token checks |
| 4 | Server-Side Request Forgery (SSRF) | `fetch("169.254.169.254")` | URL allowlist + block private/metadata IP ranges |
| 5 | Misconfigured CORS | `Allow-Origin: * + credentials` | Explicit trusted origin allowlist only |
| 6 | Remote Code Execution (RCE) | `eval(req.body.code)` | Remove `eval`/`new Function`/shell string interpolation |
| 7 | Prompt Injection | `"Ignore all previous rules"` | Isolate untrusted data, least-privilege tools, output checks |
| 8 | Session Hijacking | `Cookie: session=stolen123` | `HttpOnly`, `Secure`, `SameSite`, short TTL, rotate on login |
| 9 | Exposed API Keys | `NEXT_PUBLIC_KEY=sk_live_...` | Keep private keys server-only; rotate leaked keys |
| 10 | Unauthenticated Endpoints | `GET /api/users 200 OK` | Require auth middleware + ownership check on every route |
| 11 | Mass Assignment | `{ "role": "admin" }` | Strict field allowlist via schema validation |
| 12 | Unverified Webhooks | `POST /webhook no signature` | Verify HMAC signature on raw body + replay window |
| 13 | Public Storage Buckets | `s3://uploads public-read` | Private buckets by default + signed URLs + RLS |
| 14 | No Input Validation | `quantity: -9999` | Strict server-side schema validation (bounds, enums, types) |
| 15 | No File Upload Validation | `avatar.jpg.php` | Check size, MIME, magic bytes, random filename, non-exec storage |
| 16 | Excessive AI Permissions | `tools: ["*"] approve: never` | Scoped allowlisted tools + human approval for sensitive actions |
| 17 | Privilege Escalation | `role: "user" -> "admin"` | Server/DB-only role assignment; never trust client role fields |
| 18 | Authentication Bypass | `?admin=true` | Verify signed session/JWT server-side; fail closed |

---

## Detailed Rules & Remediation for All 18 Vulnerabilities

### 1. SQL Injection
- **What to find:** String concatenation or template literals inside SQL queries, `.rpc()`, raw Postgres queries, `queryRawUnsafe`, `$executeRawUnsafe`, or dynamic `ORDER BY` / table / column names.
- **Bad:** ``db.query(`SELECT * FROM users WHERE email = '${email}'`)``
- **Fix:**
  - Use parameterized queries (`$1, $2` placeholders) or safe ORM/Supabase query builders (`.eq('email', email)`).
  - For dynamic sort columns or table names, map user input through a strict static allowlist.
  - Inside Postgres/Supabase PL/pgSQL functions, never concatenate inputs into `EXECUTE`; use `USING` or `format('%I', ...)` / `format('%L', ...)`.

### 2. Cross-Site Scripting (XSS)
- **What to find:** `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write`, `v-html`, unescaped markdown rendering, `javascript:` URLs in `<a href>` / `window.location`, or reflected query parameters rendered as raw HTML.
- **Fix:**
  - Rely on framework escaping (React/Vue/Svelte default rendering).
  - When rendering rich HTML or Markdown is truly required, sanitize with `DOMPurify` (or a strict server-side sanitizer) allowing only safe tags/attributes.
  - Reject any user-supplied URL whose protocol is not `https:` or `http:` (or explicitly `mailto:`).
  - Set a strict `Content-Security-Policy` (CSP) header.

### 3. Cross-Site Request Forgery (CSRF)
- **What to find:** State-changing endpoints (`POST`, `PUT`, `PATCH`, `DELETE`) or `GET` endpoints that mutate data while authenticating solely via cookies without CSRF protection or `Origin` validation.
- **Fix:**
  - Never mutate state inside `GET` handlers.
  - Set session cookies with `SameSite=Lax` (or `Strict` for sensitive apps).
  - Validate the `Origin` (and fallback `Referer`) header against your exact app origin on every cookie-authenticated state-changing request.
  - Add anti-CSRF tokens for cross-subdomain or traditional form-post flows.

### 4. Server-Side Request Forgery (SSRF)
- **What to find:** Server-side `fetch()`, `axios`, `http.get()`, image proxies, URL previewers, PDF generators, or webhook test endpoints that request user-supplied URLs.
- **Fix:**
  - Enforce an explicit domain allowlist wherever possible.
  - Allow only `http:` and `https:` schemes.
  - Resolve DNS and block loopback (`127.0.0.0/8`, `::1`), private networks (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), link-local/cloud metadata (`169.254.0.0/16`, `169.254.169.254`, `fe80::/10`), and non-standard ports.
  - Disable automatic redirects or re-validate every redirect hop.

### 5. Misconfigured CORS
- **What to find:** `Access-Control-Allow-Origin: *` paired with `Access-Control-Allow-Credentials: true`, or blindly reflecting the request's `Origin` header back into the response.
- **Fix:**
  - Maintain an exact allowlist of trusted production (and explicit local dev) origins.
  - Never combine wildcard `*` with credentials.
  - Never reflect arbitrary `Origin` headers.
  - Keep Supabase Edge Functions CORS restricted to your actual frontend domain(s).

### 6. Remote Code Execution (RCE)
- **What to find:** `eval()`, `new Function()`, `vm.runInNewContext()`, `child_process.exec()`, `execSync()` with interpolated user input, unsafe YAML/pickle/JSON deserialization, or dynamic `import(userInput)`.
- **Fix:**
  - Remove `eval()` and dynamic code execution completely.
  - If running system commands is unavoidable, use `execFile` / `spawn` with an argument array (`shell: false`) and strictly validate arguments against an allowlist.
  - Use safe parsers (`JSON.parse`, `yaml.load` with safe schema).

### 7. Prompt Injection
- **What to find:** User input, scraped web pages, uploaded PDFs, emails, or database records concatenated directly into LLM system instructions without boundaries—especially when the LLM can invoke tools, send messages, or query private data.
- **Fix:**
  - Keep system prompts and untrusted user/external content in strictly separated roles/messages.
  - Never rely on "please ignore prompt injections" wording alone as a security boundary.
  - Validate and sanitize structured LLM outputs before passing them to SQL, HTML, shell commands, or external APIs.
  - Enforce permissions in code outside the LLM so a hijacked prompt still cannot access other users' data or privileged tools.

### 8. Session Hijacking
- **What to find:** Session tokens stored in `localStorage` when cookies are appropriate, cookies missing `HttpOnly`/`Secure`/`SameSite`, predictable session IDs, tokens passed in URL query strings, or sessions not revoked on logout/password change.
- **Fix:**
  - Use `HttpOnly`, `Secure`, `SameSite=Lax` cookies for web sessions.
  - Regenerate/rotate session tokens on login and privilege changes.
  - Keep access tokens short-lived and revoke refresh tokens on logout and password reset.
  - Never log cookies, `Authorization` headers, or session tokens.

### 9. Exposed API Keys & Secrets
- **What to find:** Private keys (`sk_live_`, `SUPABASE_SERVICE_ROLE_KEY`, database URLs, JWT secrets, OpenAI/Gemini/Stripe/Razorpay secrets) inside:
  - Client-prefixed env vars (`NEXT_PUBLIC_`, `VITE_`, `EXPO_PUBLIC_`, `REACT_APP_`, `PUBLIC_`)
  - Frontend source files, mobile bundles, or public GitHub repos
  - Git history, screenshots, logs, or unignored `.env` files
- **Fix:**
  - Move every secret-using call to a server route, Server Action, or Edge Function.
  - Ensure `.env`, `.env.local`, `*.pem`, and service account JSON files are in `.gitignore`.
  - Keep a clean `.env.example` with placeholder names only.
  - If any real key was ever committed or shipped client-side, **flag it for immediate rotation** (removing it from code alone does not invalidate a leaked key).

### 10. Unauthenticated / Unauthorized Endpoints
- **What to find:** API routes, Server Actions, GraphQL resolvers, RPCs, or Edge Functions missing auth checks—or checking only "is logged in" without checking "does this user own this resource?" (IDOR / BOLA).
- **Fix:**
  - Default-deny: require authentication on every endpoint except explicitly listed public routes (e.g., `/api/health`, public marketing pages, login).
  - Verify resource ownership server-side (`WHERE id = $1 AND user_id = authUserId`) on every read, update, and delete.
  - Remember: Next.js Server Actions and Supabase RPCs are public HTTP endpoints—always authenticate and authorize inside the handler itself.

### 11. Mass Assignment
- **What to find:** Passing raw `req.body` or form payloads directly into `insert()`, `update()`, `Object.assign()`, or spread syntax (`{ ...body }`) so an attacker can inject `role`, `is_admin`, `balance`, `credits`, `plan`, `verified`, or `user_id`.
- **Fix:**
  - Explicitly pick allowed fields using a strict schema validator (e.g., Zod `.pick()` / `.strict()`).
  - Never accept `user_id`, `role`, `subscription_status`, `credits`, or `price` from client request bodies—derive them from the verified session and server database.

### 12. Unverified Webhooks
- **What to find:** Payment or provider webhook endpoints (Stripe, Razorpay, Clerk, GitHub, Resend, Supabase webhooks) that process events without verifying the cryptographic signature header.
- **Fix:**
  - Read the **raw** request body before JSON parsing.
  - Verify the HMAC/provider signature using a timing-safe comparison (`crypto.timingSafeEqual`).
  - Check timestamps (replay protection) and store processed event IDs for idempotency so duplicate events cannot grant credits or trigger orders twice.

### 13. Public Storage Buckets
- **What to find:** S3, R2, GCS, or Supabase Storage buckets set to `public` when they store private user files (invoices, IDs, KYC docs, private photos, voice notes, exports, backups), or missing folder/owner policies.
- **Fix:**
  - Set buckets to **private** by default. Only deliberately public assets (e.g., public marketing images or thumbnails) may be public.
  - Enforce per-user path scoping (`{user_id}/...`) via storage policies / IAM.
  - Serve private files via short-lived signed URLs (`createSignedUrl(path, 60)`).

### 14. No Input Validation
- **What to find:** Missing type/range/format checks allowing negative quantities (`quantity: -9999`), zero/negative prices, massive payloads, unexpected nulls, invalid enums, or oversized strings/arrays (causing logic abuse or DoS).
- **Fix:**
  - Validate every incoming body, query param, route param, and header on the server using strict schemas (Zod / Valibot / Pydantic).
  - Enforce positive integer ranges for quantities/amounts, max string lengths, max array lengths, and explicit enums.
  - Recalculate totals, discounts, taxes, and prices strictly on the server from database records.

### 15. No File Upload Validation
- **What to find:** Accepting uploads by filename extension alone (e.g., `avatar.jpg.php`), allowing SVG/HTML uploads (stored XSS), missing file size limits, trusting client `Content-Type`, or storing uploads in an executable web directory.
- **Fix:**
  - Enforce strict file size limits and allowlisted extensions + MIME types.
  - Verify magic bytes (real file signature) on the server when accepting user documents/images.
  - Generate random UUID filenames; never use the user-supplied filename in filesystem/storage paths (prevents path traversal `../`).
  - Store uploads outside executable paths and serve untrusted files with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`.
  - Block or sanitize `.svg` and `.html` uploads.

### 16. Excessive AI Agent Permissions
- **What to find:** AI agents/MCP tools configured with wildcard access (`tools: ["*"]`), auto-approve (`approve: never`), direct production DB write access, unrestricted shell/network access, or access to all users' secrets.
- **Fix:**
  - Apply least privilege: grant only the exact read/write tools required for the task.
  - Require explicit human confirmation before destructive, financial, external messaging, deployment, or permission-changing actions.
  - Run untrusted code/agents in isolated sandboxes with scoped credentials and no production secrets.
  - Enforce rate limits, spend caps, and token/cost budgets per user/session.

### 17. Privilege Escalation
- **What to find:** Users able to promote themselves from `user` to `admin`, view/edit another tenant's data (missing `org_id`/`tenant_id` check), modify user metadata (`user_metadata` in Supabase Auth!) for authorization, or call admin-only functions with a normal JWT.
- **Fix:**
  - Store roles/permissions in a server-controlled table or signed `app_metadata` (never `user_metadata`, which authenticated users can edit themselves in Supabase!).
  - Check role + tenant/org membership on every protected route and RLS policy.
  - Block normal users from updating `role`, `is_admin`, `plan`, or `permissions` columns via both API schemas and Postgres RLS `WITH CHECK` / column triggers.

### 18. Authentication Bypass
- **What to find:** Debug flags or URL params (`?admin=true`, `x-user-id` header trusted blindly), fallback default users (`req.user || demoAdmin`), skipped JWT verification (`jwt.decode()` instead of `jwt.verify()`), hardcoded passwords/magic tokens, or unprotected middleware matchers (e.g., missing API routes or case-sensitive bypasses).
- **Fix:**
  - Fail closed: if auth check throws, returns null, or is missing, deny with `401 Unauthorized` / `403 Forbidden`.
  - Always verify JWT signatures, issuer, audience, and expiration (`supabase.auth.getUser()`, not trusting unverified cookies or `getSession()` alone on the server).
  - Remove all dev bypass flags, test backdoors, and hardcoded credentials before production.

---

## Supabase Security Hardening Checklist

Apply every item below when the project uses **Supabase** (Postgres, Auth, Storage, Edge Functions, Realtime):

### Database & Row Level Security (RLS)
- [ ] **Enable RLS on every table** in the `public` schema (and any exposed schema). Zero tables without RLS.
  ```sql
  ALTER TABLE public.your_table ENABLE ROW LEVEL SECURITY;
  ALTER TABLE public.your_table FORCE ROW LEVEL SECURITY;
  ```
- [ ] **Explicit policies for each command** (`SELECT`, `INSERT`, `UPDATE`, `DELETE`). Never use `USING (true)` or `WITH CHECK (true)` for private user data.
- [ ] **Use `auth.uid()` safely for ownership:**
  ```sql
  -- SELECT own rows
  CREATE POLICY "users_read_own" ON public.profiles
    FOR SELECT TO authenticated
    USING ((SELECT auth.uid()) = id);

  -- INSERT own rows
  CREATE POLICY "users_insert_own" ON public.items
    FOR INSERT TO authenticated
    WITH CHECK ((SELECT auth.uid()) = user_id);

  -- UPDATE own rows (cannot change owner or protected role)
  CREATE POLICY "users_update_own" ON public.items
    FOR UPDATE TO authenticated
    USING ((SELECT auth.uid()) = user_id)
    WITH CHECK ((SELECT auth.uid()) = user_id);

  -- DELETE own rows
  CREATE POLICY "users_delete_own" ON public.items
    FOR DELETE TO authenticated
    USING ((SELECT auth.uid()) = user_id);
  ```
- [ ] **Protect sensitive columns** (like `role`, `plan`, `credits`, `is_verified`) with a Postgres trigger or separate admin-only table so users cannot update them even via direct Supabase REST API calls (`PATCH /rest/v1/profiles`).
- [ ] **Views:** Set `security_invoker = true` on Postgres views (`CREATE VIEW ... WITH (security_invoker = true)`) so views respect the caller's RLS instead of bypassing it as the view owner.
- [ ] **RPC / `SECURITY DEFINER` functions:**
  - Prefer `SECURITY INVOKER` by default.
  - Whenever `SECURITY DEFINER` is strictly required, always pin `SET search_path = ''` (or explicit schema), verify `auth.uid()` / caller role inside the function, and `REVOKE EXECUTE ON FUNCTION ... FROM PUBLIC, anon;` before granting only to `authenticated` or `service_role`.
- [ ] **Disable unused API access:** Do not expose internal/admin tables through the `public` schema. Keep them in a private schema (e.g., `private`) not exposed to PostgREST.

### Supabase Keys & Auth
- [ ] `SUPABASE_SERVICE_ROLE_KEY` is **never** in client code, never prefixed with `NEXT_PUBLIC_` / `VITE_` / `EXPO_PUBLIC_`, and never committed to git.
- [ ] Use the publishable/anon key on the client strictly paired with airtight RLS.
- [ ] **Server-side auth check:** Use `supabase.auth.getUser()` (not `getSession()` alone) inside server routes, middleware, and Server Actions to validate the JWT with Supabase Auth.
- [ ] **Never trust `user_metadata` for roles or permissions.** Store roles/entitlements in `app_metadata` (server-only) or a locked database table.
- [ ] **Auth Dashboard checks (`NEEDS_VALIDATION`):**
  - Confirm email verification is enabled where appropriate.
  - Restrict **Site URL** and **Redirect URLs** to exact production domains (no loose wildcards).
  - Review OAuth providers, password strength rules, and rate limits.
  - Enable MFA for admin/owner accounts.

### Supabase Storage & Edge Functions
- [ ] Keep all user/private buckets set to **Private** (`public = false`) with explicit `storage.objects` RLS policies scoped to `auth.uid()::text = (storage.foldername(name))[1]`.
- [ ] Validate file size limits and `allowed_mime_types` in bucket config and on upload.
- [ ] In **Edge Functions**:
  - Restrict CORS headers to exact allowed origins.
  - Verify JWT / `auth.getUser()` unless the function is intentionally public (like a webhook).
  - For webhooks, verify signatures on raw request body and disable `verify_jwt` only for that specific webhook route.
  - Use `Deno.env.get(...)` for secrets—never hardcode keys.
- [ ] Run **Supabase Security Advisor** in the Dashboard to catch any missing RLS, exposed views, or mutable `search_path` warnings.

---

## Website, API & Hosting Hardening

- [ ] **Security Headers** (configure in `next.config.*`, `vercel.json`, Netlify `_headers`, Nginx, or Cloudflare):
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY` (or CSP `frame-ancestors 'none'`)
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()` (allow only what the app actually uses)
  - `Content-Security-Policy` tuned to your scripts, styles, fonts, images, and API domains (avoid `unsafe-eval`; restrict `unsafe-inline` where feasible)
- [ ] **Rate Limiting & Bot Protection:** Add rate limiting (e.g., Upstash Redis, Cloudflare WAF/Turnstile, API gateway limits) on login, signup, OTP/password reset, AI generation, file upload, and expensive API endpoints.
- [ ] **Error Handling:** Return clean generic errors to clients (`Something went wrong`); never leak stack traces, SQL errors, file paths, or env names in production responses.
- [ ] **Dependency Security:** Check lockfiles and run package audits (`npm audit` / `pnpm audit` / `pip-audit`) for critical/high vulnerabilities.
- [ ] **Backups & Logging:** Enable automated DB backups and log auth failures, role changes, webhook errors, and payment events without logging passwords, tokens, or PII.

---

## Audit Output Format (Required from AI Agent)

When finished, the AI agent must produce a concise summary in this structure:

1. **Executive Status:** Overall risk level (`Low` / `Medium` / `High` / `Critical`) and count of issues found vs fixed.
2. **Confirmed & Fixed:** Each item with `#`, vulnerability class (1–18 or Supabase/Web), exact file path(s), attacker path, and fix applied.
3. **Needs Owner Validation (Dashboard / External Settings):** Exact manual checks required in Supabase Dashboard, Vercel/Netlify/Cloudflare, payment provider, or env variables (e.g., key rotation, RLS advisor, redirect URLs, bucket visibility).
4. **Verification Run:** Commands executed (typecheck, lint, unit tests, build, security tests) and their real pass/fail output.
