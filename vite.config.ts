import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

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
  const env = loadEnv(mode, import.meta.dirname, '');
  assertNoClientLeakedSecrets(env);
  const configuredAppHost = (env.VITE_APP_URL || env.VITE_APP_DOMAIN || '')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '');
  const allowedHosts =
    env.VITE_ALLOW_ALL_HOSTS === 'true'
      ? (true as const)
      : [
          'localhost',
          '127.0.0.1',
          '.run.app',
          '.pages.dev',
          ...(configuredAppHost ? [configuredAppHost] : []),
        ];
  const supabaseProxyTarget = (env.VITE_SUPABASE_URL || env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const localProxyConfig =
    env.VITE_LOCAL_SUPABASE_PROXY === 'true' && /^https?:\/\//i.test(supabaseProxyTarget)
      ? {
          '/__supabase': {
            target: supabaseProxyTarget,
            changeOrigin: true,
            secure: true,
            ws: true,
            rewrite: (p: string) => p.replace(/^\/__supabase/, ''),
          },
        }
      : undefined;
  return {
    plugins: [react(), tailwindcss()],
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
        '@': path.resolve(import.meta.dirname, '.'),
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
      allowedHosts,
      ...(localProxyConfig ? { proxy: localProxyConfig } : {}),
    },
    preview: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts,
      ...(localProxyConfig ? { proxy: localProxyConfig } : {}),
    },
    build: {
      rolldownOptions: {
        output: {
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return undefined;
            const pkg = id.split('node_modules/').pop() || '';
            if (
              pkg.startsWith('react/') ||
              pkg.startsWith('react-dom/') ||
              pkg.startsWith('react-router/') ||
              pkg.startsWith('react-router-dom/') ||
              pkg.startsWith('scheduler/')
            ) {
              return 'vendor-react';
            }
            if (pkg.startsWith('@supabase/')) {
              return 'vendor-supabase';
            }
            if (pkg.startsWith('recharts/') || pkg.startsWith('d3-')) {
              return 'vendor-recharts';
            }
            if (pkg.startsWith('motion/') || pkg.startsWith('framer-motion/')) {
              return 'vendor-motion';
            }
            if (pkg.startsWith('@astryxdesign/')) {
              return 'vendor-astryx';
            }
            if (pkg.startsWith('lucide-react/')) {
              return 'vendor-icons';
            }
            return undefined;
          },
        },
      },
    },
  };
});
