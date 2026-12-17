import { testPaymentsAllowed } from '@/lib/razorpay';

export function getPaypalConfig() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  const live = process.env.PAYPAL_ENV === 'live';
  // Sandbox payments are fake money: never offer them on the live site by accident.
  if (!live && !testPaymentsAllowed()) return null;
  return { clientId, clientSecret, live, api: live ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com' };
}

type Config = NonNullable<ReturnType<typeof getPaypalConfig>>;

async function accessToken(cfg: Config): Promise<string> {
  const res = await fetch(`${cfg.api}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${cfg.clientId}:${cfg.clientSecret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) throw new Error(`PayPal auth failed (${res.status})`);
  return data.access_token;
}

async function call<T>(cfg: Config, path: string, method: 'GET' | 'POST', body?: unknown): Promise<{ ok: boolean; status: number; data: T }> {
  const res = await fetch(`${cfg.api}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${await accessToken(cfg)}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  return { ok: res.ok, status: res.status, data: (await res.json().catch(() => ({}))) as T };
}

export interface PaypalOrder {
  id: string;
  status: string;
  purchase_units?: Array<{
    custom_id?: string;
    payments?: { captures?: Array<{ id: string; status: string; amount: { value: string; currency_code: string } }> };
  }>;
}

export async function createPaypalOrder(cfg: Config, amountUsd: number, orderId: string, orderNumber: string, description: string) {
  const { ok, status, data } = await call<PaypalOrder>(cfg, '/v2/checkout/orders', 'POST', {
    intent: 'CAPTURE',
    purchase_units: [
      {
        custom_id: orderId,
        invoice_id: orderNumber,
        description: description.slice(0, 127),
        amount: { currency_code: 'USD', value: amountUsd.toFixed(2) },
      },
    ],
  });
  if (!ok || !data.id) throw new Error(`PayPal create order failed (${status})`);
  return data;
}

/** Captures an approved order; if it was already captured, returns its current state. */
export async function capturePaypalOrder(cfg: Config, paypalOrderId: string) {
  const id = encodeURIComponent(paypalOrderId);
  const captured = await call<PaypalOrder>(cfg, `/v2/checkout/orders/${id}/capture`, 'POST', {});
  if (captured.ok) return captured.data;
  const current = await call<PaypalOrder>(cfg, `/v2/checkout/orders/${id}`, 'GET');
  if (current.ok) return current.data;
  throw new Error(`PayPal capture failed (${captured.status})`);
}

/** The completed capture of an order, if any. */
export function completedCapture(order: PaypalOrder) {
  return order.purchase_units?.[0]?.payments?.captures?.find((c) => c.status === 'COMPLETED') ?? null;
}
