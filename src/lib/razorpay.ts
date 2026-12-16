import { createHmac, timingSafeEqual } from 'crypto';

const API = 'https://api.razorpay.com/v1';

/** Test/sandbox payments are allowed everywhere except the production site. */
export function testPaymentsAllowed() {
  return process.env.VERCEL_ENV !== 'production' || process.env.ALLOW_TEST_PAYMENTS === '1';
}

export function getRazorpayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;
  // Test keys would let anyone "pay" with test UPI and download for free, so the
  // live site ignores them unless ALLOW_TEST_PAYMENTS=1 is set on purpose.
  if (keyId.startsWith('rzp_test_') && !testPaymentsAllowed()) return null;
  return { keyId, keySecret, webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || null };
}

type Config = NonNullable<ReturnType<typeof getRazorpayConfig>>;

async function call<T>(cfg: Config, path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: init?.method ?? 'GET',
    headers: {
      Authorization: `Basic ${Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString('base64')}`,
      'Content-Type': 'application/json',
    },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Razorpay ${path} failed (${res.status}): ${data?.error?.description ?? 'unknown error'}`);
  return data as T;
}

export interface RazorpayPayment {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: 'created' | 'authorized' | 'captured' | 'refunded' | 'failed';
}

export const createRazorpayOrder = (cfg: Config, amountPaise: number, receipt: string, notes: Record<string, string>) =>
  call<{ id: string; amount: number; currency: string }>(cfg, '/orders', {
    method: 'POST',
    body: { amount: amountPaise, currency: 'INR', receipt: receipt.slice(0, 40), notes },
  });

export const fetchRazorpayPayment = (cfg: Config, paymentId: string) =>
  call<RazorpayPayment>(cfg, `/payments/${encodeURIComponent(paymentId)}`);

export const captureRazorpayPayment = (cfg: Config, paymentId: string, amount: number) =>
  call<RazorpayPayment>(cfg, `/payments/${encodeURIComponent(paymentId)}/capture`, {
    method: 'POST',
    body: { amount, currency: 'INR' },
  });

function safeEqualHex(expected: string, given: string) {
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(given, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Checks the signature Razorpay Checkout returns to the browser after payment. */
export function verifyCheckoutSignature(cfg: Config, orderId: string, paymentId: string, signature: string) {
  const expected = createHmac('sha256', cfg.keySecret).update(`${orderId}|${paymentId}`).digest('hex');
  return safeEqualHex(expected, String(signature));
}

/** Checks the X-Razorpay-Signature header of a webhook against the raw body. */
export function verifyWebhookSignature(secret: string, rawBody: string, signature: string | null) {
  if (!signature) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  return safeEqualHex(expected, signature);
}
