import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv, type Plugin} from 'vite';
import {planActions} from './api/needle-core.mjs';

/**
 * Dev-only middleware mirroring api/needle.js so the AI planner works in the
 * preview too. In production the Vercel serverless function serves /api/needle.
 */
function needleDevApi(apiKey: string | undefined): Plugin {
  return {
    name: 'needle-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/needle', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({detail: 'Method not allowed'}));
          return;
        }
        if (!apiKey) {
          res.statusCode = 503;
          res.end(JSON.stringify({detail: 'AI Gateway is not configured'}));
          return;
        }
        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', async () => {
          try {
            const {prompt, history} = JSON.parse(body || '{}');
            if (!prompt || typeof prompt !== 'string' || prompt.length > 4000) {
              res.statusCode = 400;
              res.end(JSON.stringify({detail: 'A prompt of at most 4000 characters is required'}));
              return;
            }
            const plan = await planActions(prompt, history, apiKey);
            res.statusCode = 200;
            res.end(JSON.stringify(plan));
          } catch {
            res.statusCode = 502;
            res.end(JSON.stringify({detail: 'AI Gateway request failed'}));
          }
        });
      });
    },
  };
}

const FORBIDDEN_CLIENT_SECRET_VARS = [
  'VITE_SUPABASE_SERVICE_ROLE_KEY',
  'VITE_SUPABASE_SECRET_KEY',
  'VITE_SUPABASE_DB_PASSWORD',
  'VITE_DATABASE_URL',
  'VITE_DATABASE_PASSWORD',
  'VITE_AI_GATEWAY_API_KEY',
  'VITE_GEMINI_API_KEY',
  'VITE_OPENAI_API_KEY',
  'VITE_PAYMENT_SECRET_KEY',
  'VITE_STRIPE_SECRET_KEY',
  'VITE_WEBHOOK_SECRET',
  'VITE_JWT_SECRET',
];

function assertNoClientLeakedSecrets(env: Record<string, string>): void {
  const leaked = FORBIDDEN_CLIENT_SECRET_VARS.filter((name) => Boolean(env[name]?.trim()));
  if (leaked.length > 0) {
    throw new Error(
      `[LinkOS Security] Server-only secrets must never use a VITE_ prefix: ${leaked.join(', ')}. ` +
        'Remove the VITE_ prefix and keep them server-side only.'
    );
  }
}

export default defineConfig(({mode}) => {
  // Load the full env (including non-VITE_ server vars) for the dev middleware only.
  const env = loadEnv(mode, __dirname, '');
  assertNoClientLeakedSecrets(env);
  return {
    plugins: [react(), tailwindcss(), needleDevApi(env.AI_GATEWAY_API_KEY)],
    // Only browser-safe public variables may enter the client bundle.
    // Server-only secrets (SUPABASE_SERVICE_ROLE_KEY, SUPABASE_SECRET_KEY,
    // SUPABASE_DB_PASSWORD, AI_GATEWAY_API_KEY) remain strictly server-side.
    envPrefix: [
      'VITE_',
      'SUPABASE_URL',
      'SUPABASE_PUBLISHABLE_KEY',
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
    },
  };
});
