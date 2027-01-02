# LinkOS Production Readiness Matrix

This document maps the 5-phase production-readiness checklist to what is **already implemented** in LinkOS, what was **newly applied** in this pass, and what requires **external cloud infrastructure / paid tiers**.

---

## Phase 1 — Speed & Performance

| Item | Status | Location / Notes |
| --- | --- | --- |
| Global CDN & immutable asset headers | Already implemented | Cloudflare Pages + `public/_headers` |
| Edge/CDN public response caching (`s-maxage`, `stale-while-revalidate`) | Already implemented | `functions/api/public-cache.ts`, `src/lib/publicEdgeCache.ts`, `src/lib/cacheConfig.ts` |
| ETag + `If-None-Match` (`304 Not Modified`) | Newly applied | `functions/api/public-cache.ts` (SHA-256 ETag) |
| Cache-stampede protection (singleflight coalescing) | Newly applied | `functions/api/public-cache.ts` (`inFlight` map) + `src/lib/resilientFetch.ts` (`createSingleflight`) |
| Database indexes & duplicate index cleanup | Updated | Existing migrations + dropped duplicate `idx_orders_profile_created_at` (kept `orders_profile_created_idx`) in `supabase/migrations/20270102073000_production_audit_dlq_mv.sql` |
| Materialized view for 90-day admin daily metrics | Newly applied | `public.admin_daily_metrics_mv` + `get_admin_daily_metrics()` / `refresh_admin_daily_metrics_mv()` |
| Code splitting & route lazy loading | Already implemented | `vite.config.ts` (`vendor-react`, dropped `vendor-recharts` from Home preload) + lazy routes |
| Frontend caching & deduplication | Already implemented | `src/lib/cacheConfig.ts`, `src/lib/cacheInvalidation.ts`, `src/lib/adminCache.ts`, `use-swr` |
| Virtual scrolling helper | Primitive present (not yet wired) | `src/components/common/VirtualList.tsx` (0 UI call sites) |
| Fast username lookup RPC + debounce + cache | Already implemented | `supabase/migrations/20261230084500_fast_auth_identifier_lookup.sql`, `src/hooks/useAccountUsernameAvailability.ts` |
| Supabase connection pooling (Supavisor) | Infrastructure (managed) | Enabled via Supabase dashboard / pooler connection string |
| Read replicas / DB sharding / partitioning | Infrastructure only | Requires Supabase Pro/Enterprise + dedicated read replicas |

---

## Phase 2 — Design & Premium UI/UX

| Item | Status | Location / Notes |
| --- | --- | --- |
| Dark / Light / System theme + tokens | Already implemented | `src/lib/appTheme.ts`, `src/lib/theme.ts`, `src/index.css` |
| Toast messages & undo store | Already implemented | `src/components/common/IosToastViewport.tsx`, `src/lib/iosToastStore.ts`, `src/lib/undoStore.ts` |
| Clear form errors & tactile click haptics | Already implemented | `src/components/common/FormFieldError.tsx`, `src/lib/haptics.ts` |
| Command palette & keyboard navigation | Already implemented | `src/components/common/CommandPalette.tsx` |
| Scroll position restore on back navigation | Already implemented | `src/components/common/NavigationScrollManager.tsx`, `src/lib/navigationRestore.ts`, `src/hooks/useSmartBack.ts` |
| Reduced motion support | Already implemented | `src/index.css` / motion primitives |
| Offline indicator & queued writes | Already implemented | `src/components/common/NetworkStatusMonitor.tsx`, `src/lib/offlineQueue.ts` |
| Unsaved changes warning in editor | Newly wired | `useUnsavedChanges(isDirty)` in `src/pages/dashboard/EditorPage.tsx` |
| Disabled-button tooltip helper | Primitive present (not yet wired) | `src/components/common/ActionTooltip.tsx` |
| Locale-aware date/currency helper | Primitive present (partially wired) | `src/lib/localeFormat.ts` |
| Editor version history UI | DB table present (`website_revisions`), UI pending | Not yet exposed in `EditorPage.tsx` |
| Auto-save hook | Primitive present (not yet wired) | `useAutoSave` in `src/hooks/useUnsavedChanges.ts` |

---

## Phase 3 — Security

| Item | Status | Location / Notes |
| --- | --- | --- |
| Row Level Security (RLS) on app tables | Already implemented | Verified on `audit_logs`, `dead_letter_events`, and existing migrations |
| Admin-only RBAC helpers & server-side maintenance gate | Already implemented | `public.is_linkos_staff()`, `public.is_linkos_manager()`, `public.is_linkos_owner()`, `supabase/migrations/20261230110000_admin_only_maintenance_and_traffic.sql` |
| Admin Audit Log table + staff-guarded RPC | Newly applied | `public.audit_logs` + `public.log_admin_audit_event()` |
| Rate limiting + escalating blocks on auth lookup RPC | Already implemented | `supabase/migrations/20261230103000_auth_identifier_limit_60.sql` |
| Secret leak scanning before commit | Newly applied | `.githooks/pre-commit` (activated via `git config core.hooksPath .githooks`) |
| 2FA TOTP enrollment | Already implemented | Unenrolls stale unverified factors + renders QR via `<img>` |
| Payment webhook HMAC-SHA256 verification | Already implemented (scaffold) | `supabase/functions/payment-webhook/index.ts` (needs DB persistence/DLQ wiring when payment provider goes live) |
| CSP headers & safe URL validation | Already implemented | `public/_headers`, `src/lib/safeUrl.ts` |
| Upload validation / SSRF guard helpers | Primitives present | `src/lib/uploadGuard.ts`, `src/lib/ssrfGuard.ts`, `src/lib/imageConvert.ts`, `src/lib/storage.ts` |
| Opaque login errors (anti-enumeration) | Intentionally deferred | Current UX uses universal email/username lookup per product requirement; revisit if security policy changes |
| Bot detection (Cloudflare Turnstile) | Infrastructure only | Requires Cloudflare site key + server secret verification |
| Malware/virus scanning for uploads (ClamAV) | Infrastructure only | Requires external scanner worker / cloud service |
| Container image signing / mTLS / egress firewall | Infrastructure only | Not applicable to static Cloudflare Pages + managed Supabase; required only if self-hosting microservices |

---

## Phase 4 — Scaling & High Traffic

| Item | Status | Location / Notes |
| --- | --- | --- |
| Retry with exponential backoff | Already implemented | `src/lib/resilientFetch.ts` |
| Circuit breaker & singleflight deduplication | Newly applied | `createCircuitBreaker()`, `createSingleflight()`, `CircuitOpenError` in `src/lib/resilientFetch.ts` |
| Scoped Realtime WebSocket presence | Already implemented | `shouldJoinLiveTrafficPresence` in `src/lib/liveTraffic.ts`, `shouldSubscribeMaintenanceRealtime` in `src/App.tsx` |
| Object storage for media | Already implemented | Supabase Storage (`src/lib/storage.ts`) |
| Multi-region app failover / auto-scaling | Managed at edge | Cloudflare Pages runs globally; Supabase DB region failover requires higher tier |
| Distributed locks / Redis cache / event streaming (Kafka/Queue) | Infrastructure only | Requires external Redis / queue service |

### Local Pre-Launch Load Test Summary
- Target: `http://127.0.0.1:3000/` (single-node `vite preview` in sandbox, `ulimit -n 1024`).
- Total requests tested: `100,000` (20k burst waves).
- Result: `0%` errors up to `1,500` concurrent connections; `4.67%` HTTP 500 at `2,500` concurrent due to single-node OS file-descriptor cap, with immediate `HTTP 200` recovery afterward.
- Note: Production Cloudflare Pages edge serves static assets without that single-node socket ceiling.

---

## Phase 5 — Reliability & Production Readiness

| Item | Status | Location / Notes |
| --- | --- | --- |
| Edge + Supabase health check endpoint | Newly applied | `functions/api/health.ts` (`GET /api/health`, `Cache-Control: no-store`) |
| Client Dead Letter Queue (DLQ) + retry API | Newly applied | `src/lib/offlineQueue.ts` (`listDeadLetters`, `retryDeadLetter`, `clearDeadLetters`) |
| Server Dead Letter Events table | Newly applied | `public.dead_letter_events` (manager/owner RLS) |
| API contract & resilience unit tests | Newly applied | `src/lib/apiContract.test.ts` |
| Error tracking hook & React error boundaries | Already implemented | `src/lib/reportError.ts`, `src/lib/chunkReload.ts` |
| Feature flags & real-time maintenance mode | Already implemented | `src/lib/featureFlags.ts`, `src/lib/maintenance.tsx`, `src/lib/appAutoRefresh.ts` |
| Versioned SQL migrations | Already implemented | `supabase/migrations/` |
| External uptime alert webhook (Sentry / BetterStack / UptimeRobot) | Infrastructure only | Point monitor to `https://<your-domain>/api/health` (alert on non-200 or `ok: false`) |

---

## SLO, Error Budget, RTO & RPO Targets

- **Availability SLO**: `99.9%` monthly (~43.8 minutes error budget per 30 days) for public storefronts and edge APIs.
- **Latency SLO**: `p95 < 500ms` for cached `/api/public-cache` responses; `p95 < 800ms` for `/api/health`.
- **RTO (Recovery Time Objective)**: `< 15 minutes` for frontend rollback (Cloudflare Pages instant rollback to previous deployment); `< 60 minutes` for database restore.
- **RPO (Recovery Point Objective)**: `<= 24 hours` on daily backups (reduce to minutes by enabling Supabase PITR on paid plan).

---

## Staging & Blue-Green Deployment Workflow

- **Preview / Staging**: Every non-`main` branch pushed to GitHub automatically gets an isolated Cloudflare Pages preview URL. Pair with Supabase Database Branching when testing breaking schema migrations.
- **Blue-Green Production Cutover**: Cloudflare Pages atomically builds and validates each deployment before switching production traffic. On any regression, roll back immediately from Cloudflare Pages → Deployments → **Rollback to this deployment**.
- **Pre-push Verification Gate**: Run `pnpm typecheck && pnpm test && pnpm build && pnpm astryx doctor --built dist` before pushing to `main`.
