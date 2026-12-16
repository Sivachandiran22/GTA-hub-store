import { NextResponse } from 'next/server';
import { getRazorpayConfig } from '@/lib/razorpay';
import { getPaypalConfig } from '@/lib/paypal';

export const dynamic = 'force-dynamic';

/** Which automatic payment providers are switched on (public keys only). */
export async function GET() {
  const rzp = getRazorpayConfig();
  const pp = getPaypalConfig();
  return NextResponse.json({
    razorpay: rzp ? { keyId: rzp.keyId, testMode: rzp.keyId.startsWith('rzp_test_') } : null,
    paypal: pp ? { clientId: pp.clientId, testMode: !pp.live } : null,
  });
}
