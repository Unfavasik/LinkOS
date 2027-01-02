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

const SECRET_CLIENT_VAR_PATTERN = /(SERVICE_ROLE|SECRET|PASSWORD|PRIVATE_KEY|DATABASE_URL|API_KEY)/i;

function assertNoClientLeakedSecrets(env: Record<string, string>): void {
  const leaked = Object.keys(env).filter(
    (name) =>
      name.startsWith('VITE_') &&
      Boolean(env[name]?.trim()) &&
      (FORBIDDEN_CLIENT_SECRET_VARS.includes(name) || SECRET_CLIENT_VAR_PATTERN.test(name)),
  );
  if (leaked.length > 0) {
    throw new Error(
      `[LinkOS Security] Server-only secrets must never use a VITE_ prefix: ${leaked.join(', ')}. ` +
        'Remove the VITE_ prefix and keep them server-side only.'
    );
  }
}

function linkosVersionManifestPlugin(buildId: string) {
  const manifestJson = JSON.stringify({
    version: buildId,
    builtAt: new Date().toISOString(),
  });
  return {
    name: 'linkos-version-manifest',
    generateBundle(this: { emitFile: (file: { type: 'asset'; fileName: string; source: string }) => void }) {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: manifestJson,
      });
    },
    configureServer(server: {
      middlewares: {
        use: (
          path: string,
          handler: (
            _req: unknown,
            res: { setHeader: (k: string, v: string) => void; end: (body: string) => void },
          ) => void,
        ) => void;
      };
    }) {
      server.middlewares.use('/version.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.end(JSON.stringify({ version: 'dev', builtAt: new Date().toISOString() }));
      });
    },
  };
}

export default defineConfig(({mode, command}) => {
  // Load the full env (including non-VITE_ server vars) for the dev middleware only.
  const env = loadEnv(mode, import.meta.dirname, '');
  assertNoClientLeakedSecrets(env);
  const buildId =
    command === 'build'
      ? (
          process.env.CF_PAGES_COMMIT_SHA?.trim().slice(0, 12) ||
          process.env.GITHUB_SHA?.trim().slice(0, 12) ||
          `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
        )
      : 'dev';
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
    plugins: [react(), tailwindcss(), linkosVersionManifestPlugin(buildId)],
    define: {
      __LINKOS_BUILD_ID__: JSON.stringify(buildId),
    },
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
              pkg.startsWith('scheduler/') ||
              pkg.startsWith('use-sync-external-store/')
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
