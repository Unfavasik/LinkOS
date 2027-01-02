// Supabase Edge Function: Payment Webhook Handler with HMAC-SHA256 Signature Verification
// Deploy with: supabase functions deploy payment-webhook --no-verify-jwt
// Required secret: supabase secrets set PAYMENT_WEBHOOK_SECRET=your_webhook_secret

declare const Deno: {
  serve: (handler: (req: Request) => Response | Promise<Response>) => void;
  env: { get: (key: string) => string | undefined };
};

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function computeHmacHex(secret: string, payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBuffer = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
  return Array.from(new Uint8Array(sigBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const MAX_WEBHOOK_BYTES = 256 * 1024;
const MAX_TIMESTAMP_SKEW_SECONDS = 300;
const JSON_HEADERS = {
  'content-type': 'application/json',
  'cache-control': 'no-store',
};

function isTimestampFresh(rawTimestamp: string | null): boolean {
  if (!rawTimestamp) return true;
  const parsed = Number(rawTimestamp.trim());
  if (!Number.isFinite(parsed) || parsed <= 0) return false;
  const tsSeconds = parsed > 1e12 ? parsed / 1000 : parsed;
  const nowSeconds = Date.now() / 1000;
  return Math.abs(nowSeconds - tsSeconds) <= MAX_TIMESTAMP_SKEW_SECONDS;
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: JSON_HEADERS,
    });
  }

  const secret = Deno.env.get('PAYMENT_WEBHOOK_SECRET')?.trim();
  if (!secret) {
    return new Response(JSON.stringify({ error: 'Webhook secret not configured' }), {
      status: 500,
      headers: JSON_HEADERS,
    });
  }

  const declaredLength = Number(req.headers.get('content-length') || '0');
  if (Number.isFinite(declaredLength) && declaredLength > MAX_WEBHOOK_BYTES) {
    return new Response(JSON.stringify({ error: 'Payload too large' }), {
      status: 413,
      headers: JSON_HEADERS,
    });
  }

  const signatureHeader =
    req.headers.get('x-razorpay-signature') ||
    req.headers.get('x-webhook-signature') ||
    '';
  if (!signatureHeader) {
    return new Response(JSON.stringify({ error: 'Missing webhook signature' }), {
      status: 401,
      headers: JSON_HEADERS,
    });
  }

  const timestampHeader =
    req.headers.get('x-webhook-timestamp') ||
    req.headers.get('x-razorpay-timestamp');
  if (!isTimestampFresh(timestampHeader)) {
    return new Response(JSON.stringify({ error: 'Webhook timestamp expired or invalid' }), {
      status: 401,
      headers: JSON_HEADERS,
    });
  }

  const rawBody = await req.text();
  if (new TextEncoder().encode(rawBody).byteLength > MAX_WEBHOOK_BYTES) {
    return new Response(JSON.stringify({ error: 'Payload too large' }), {
      status: 413,
      headers: JSON_HEADERS,
    });
  }

  const expectedHex = await computeHmacHex(secret, rawBody);
  const providedHex = signatureHeader.replace(/^sha256=/i, '').trim().toLowerCase();

  if (!timingSafeEqual(expectedHex, providedHex)) {
    return new Response(JSON.stringify({ error: 'Invalid webhook signature' }), {
      status: 401,
      headers: JSON_HEADERS,
    });
  }

  let event: { event?: string; id?: string; payload?: unknown };
  try {
    event = JSON.parse(rawBody) as { event?: string; id?: string; payload?: unknown };
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON payload' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  return new Response(
    JSON.stringify({ received: true, event: typeof event.event === 'string' ? event.event : 'unknown' }),
    {
      status: 200,
      headers: JSON_HEADERS,
    },
  );
});
