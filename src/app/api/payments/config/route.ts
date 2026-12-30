import { NextResponse } from 'next/server';
import { getRazorpayConfig } from '@/lib/razorpay';
import { getPaypalConfig } from '@/lib/paypal';
import { isManualUpiOn } from '@/lib/settings';

export const dynamic = 'force-dynamic';

/** Which payment methods are switched on (public keys only). */
export async function GET() {
  const rzp = getRazorpayConfig();
  const pp = getPaypalConfig();
  const manualUpi = await isManualUpiOn().catch((err) => {
    console.error('Payment settings error:', err);
    return false;
  });
  return NextResponse.json({
    razorpay: rzp ? { keyId: rzp.keyId, testMode: rzp.keyId.startsWith('rzp_test_') } : null,
    paypal: pp ? { clientId: pp.clientId, testMode: !pp.live } : null,
    manualUpi,
  });
}
