<div align="center">

# LinkOS

**Build a mobile-first business presence with an AI-assisted workflow.**

[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)

</div>

LinkOS is a React + Vite web application with Supabase Auth/Database/Storage and a serverless AI assistant endpoint (`api/needle.js`) for building and managing mobile-first business pages.

## Run Locally

**Prerequisites:** Node.js (and `bun` or `npm`)

1. Install dependencies:
   ```bash
   bun install
   # or: npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your local values (see **Environment Variables and Secrets** below):
   ```bash
   cp .env.example .env.local
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Type-check and build for production:
   ```bash
   npm run lint
   npm run build
   ```

## Environment Variables and Secrets

All runtime configuration is loaded from environment variables. Do not hardcode credentials or production fallback keys in source code.

### 1. Browser-Safe (Public) Variables

These values are embedded into the frontend bundle at build time and are visible in browser network traffic. Only non-sensitive public configuration belongs here:

| Variable | Purpose |
|---|---|
| `VITE_APP_URL` | Deployed HTTPS origin used for auth redirect URLs (falls back to `window.location.origin` locally) |
| `VITE_SUPABASE_URL` | Public Supabase project URL (`https://<project-ref>.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Public Supabase anon/publishable key |
| `VITE_NEEDLE_API_URL` | Optional public base URL for an external Needle FastAPI backend |
| `SUPABASE_URL` | Optional Vercel Supabase integration alias for the public Supabase URL |
| `SUPABASE_PUBLISHABLE_KEY` | Optional Vercel Supabase integration alias for the public publishable key |

> **Important:** Public/anon/publishable keys are **not** a replacement for authentication or database security. All access control must be enforced through verified Supabase Auth sessions, Row Level Security (RLS) policies, and strict table/storage grants.

### 2. Server-Only Secrets

These values must stay exclusively on the server (serverless functions, backend processes, or local admin migration shells). **Never** prefix them with `VITE_` or expose them in browser JavaScript or public assets. Vite's startup configuration blocks builds if any server-only secret is declared with a `VITE_` prefix.

| Variable | Purpose |
|---|---|
| `AI_GATEWAY_API_KEY` | Server-side API key used by `api/needle.js` and the Vite dev proxy `/api/needle` |
| `SUPABASE_SERVICE_ROLE_KEY` | Privileged Supabase service-role key for server-side backends only |
| `SUPABASE_SECRET_KEY` | Supabase secret key alias for server-side scripts/backends only |
| `SUPABASE_DB_REF` | Supabase project reference used by one-off PostgreSQL migration scripts in `scripts/` |
| `SUPABASE_DB_PASSWORD` | PostgreSQL database password used by one-off migration scripts in `scripts/` |
| `FRONTEND_ORIGINS` | Allowed CORS origin(s) for the optional Python/FastAPI Needle backend |
| `NEEDLE_TELEMETRY` | Set to `0` to disable backend telemetry |
| `DO_NOT_TRACK` | Set to `1` to opt out of telemetry |

### 3. Local Development Setup

- Copy `.env.example` to `.env.local`.
- Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to connect to your Supabase project (if omitted locally, the app starts cleanly in local demo fallback mode and logs only the missing variable names).
- Add `AI_GATEWAY_API_KEY` to `.env.local` if you want the local `/api/needle` dev middleware to call the AI Gateway.
- Never commit `.env`, `.env.local`, `.pem`, `.key`, `.p12`, `.crt`, `credentials/`, or `secrets/`.

### 4. Deployment Configuration

Configure environment variables in your hosting provider's dashboard — never commit secrets to Git or `vercel.json`:

- **Vercel** (`vercel.json` + `api/needle.js`): Go to **Project Settings → Environment Variables**. Set `VITE_APP_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY` (or connect the official Supabase integration for `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY`) for the frontend build, and set `AI_GATEWAY_API_KEY` as a server-only Production/Preview secret for the `/api/needle` serverless function.
- **Cloudflare Pages** (`public/_headers`): Go to **Workers & Pages → Project → Settings → Environment variables**. Set `VITE_APP_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY` for Production and Preview builds. Note that `api/needle.js` is a Vercel serverless function; if hosting on Cloudflare Pages, deploy the Needle API endpoint via Cloudflare Workers or an external backend and set `VITE_NEEDLE_API_URL`.
- **Supabase Database & Migrations**: Keep `SUPABASE_DB_PASSWORD`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_SECRET_KEY` strictly in your local shell or CI secret store when running migrations or backend services — never in frontend build variables.
- **Optional Needle FastAPI Backend** (`NEEDLE_INTEGRATION.md`): Configure `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `FRONTEND_ORIGINS` only in the backend host's secret manager (e.g., Render, Railway, Fly.io, or Docker runtime secrets).

### 5. Secret Rotation Policy

If any private secret, database password, or API key is ever committed to source control, logged, or exposed, **rotate it immediately at the provider** (Supabase Dashboard, Vercel AI Gateway, OAuth provider, etc.) and redeploy with the new secret value. Deleting a secret in a later commit does not make an exposed secret safe.
