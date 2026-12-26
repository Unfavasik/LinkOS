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

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'content-type': 'application/json' },
    });
  }

  const secret = Deno.env.get('PAYMENT_WEBHOOK_SECRET')?.trim();
  if (!secret) {
    return new Response(JSON.stringify({ error: 'Webhook secret not configured' }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    });
  }

  const signatureHeader =
    req.headers.get('x-razorpay-signature') ||
    req.headers.get('x-webhook-signature') ||
    '';
  if (!signatureHeader) {
    return new Response(JSON.stringify({ error: 'Missing webhook signature' }), {
      status: 401,
      headers: { 'content-type': 'application/json' },
    });
  }

  const rawBody = await req.text();
  const expectedHex = await computeHmacHex(secret, rawBody);
  const providedHex = signatureHeader.replace(/^sha256=/i, '').trim().toLowerCase();

  if (!timingSafeEqual(expectedHex, providedHex)) {
    return new Response(JSON.stringify({ error: 'Invalid webhook signature' }), {
      status: 401,
      headers: { 'content-type': 'application/json' },
    });
  }

  const event = JSON.parse(rawBody) as { event?: string; payload?: unknown };
  return new Response(
    JSON.stringify({ received: true, event: event.event ?? 'unknown' }),
    {
      status: 200,
      headers: { 'content-type': 'application/json' },
    },
  );
});
