/**
 * Cloudflare Pages Function: Lightweight HTTP health check for external uptime monitors
 * (UptimeRobot, Better Stack, Cloudflare Health Checks, etc.).
 * Returns 200 when healthy/reachable, 503 if upstream Supabase fails.
 */

interface Env {
  VITE_SUPABASE_URL?: string;
  SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
  SUPABASE_ANON_KEY?: string;
}

export const onRequestGet = async (context: { env: Env }): Promise<Response> => {
  const startedAt = Date.now();
  const supabaseUrl = (context.env.SUPABASE_URL || context.env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const anonKey = (context.env.SUPABASE_ANON_KEY || context.env.VITE_SUPABASE_ANON_KEY || '').trim();

  let supabaseStatus: 'ok' | 'unconfigured' | 'error' = 'unconfigured';
  let supabaseLatencyMs: number | null = null;

  if (supabaseUrl && anonKey) {
    const t0 = Date.now();
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(
        `${supabaseUrl}/rest/v1/system_settings?select=id&id=eq.global&limit=1`,
        {
          method: 'GET',
          headers: {
            apikey: anonKey,
            accept: 'application/json',
          },
          signal: controller.signal,
        },
      );
      clearTimeout(timeout);
      supabaseLatencyMs = Date.now() - t0;
      supabaseStatus = res.ok ? 'ok' : 'error';
    } catch {
      supabaseLatencyMs = Date.now() - t0;
      supabaseStatus = 'error';
    }
  }

  const healthy = supabaseStatus !== 'error';
  const payload = {
    ok: healthy,
    status: healthy ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    latencyMs: Date.now() - startedAt,
    checks: {
      edge: 'ok',
      supabase: supabaseStatus,
      supabaseLatencyMs,
    },
  };

  return new Response(JSON.stringify(payload), {
    status: healthy ? 200 : 503,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store, no-cache, must-revalidate',
    },
  });
};
