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
  const env = loadEnv(mode, __dirname, '');
  assertNoClientLeakedSecrets(env);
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
      ...(localProxyConfig ? { proxy: localProxyConfig } : {}),
    },
    preview: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      ...(localProxyConfig ? { proxy: localProxyConfig } : {}),
    },
  };
});
