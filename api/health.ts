export const config = {
  runtime: 'edge',
};

export default async function handler(): Promise<Response> {
  const startedAt = Date.now();
  const supabaseUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const supabaseKey = (
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim();

  if (!supabaseUrl || !supabaseKey) {
    return new Response(
      JSON.stringify({
        status: 'degraded',
        database: 'unconfigured',
        timestamp: new Date().toISOString(),
      }),
      {
        status: 503,
        headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
      },
    );
  }

  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/templates?select=id&limit=1`, {
      method: 'HEAD',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
    });

    const latencyMs = Date.now() - startedAt;
    if (!res.ok) {
      return new Response(
        JSON.stringify({
          status: 'unhealthy',
          database: `http_${res.status}`,
          latencyMs,
          timestamp: new Date().toISOString(),
        }),
        {
          status: 503,
          headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
        },
      );
    }

    return new Response(
      JSON.stringify({
        status: 'ok',
        database: 'connected',
        latencyMs,
        timestamp: new Date().toISOString(),
      }),
      {
        status: 200,
        headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
      },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        status: 'unhealthy',
        error: err instanceof Error ? err.message : 'Database ping failed',
        latencyMs: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      }),
      {
        status: 503,
        headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
      },
    );
  }
}
