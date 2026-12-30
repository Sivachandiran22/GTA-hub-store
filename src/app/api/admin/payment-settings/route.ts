import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/jwt';
import { getRazorpayConfig } from '@/lib/razorpay';
import { isManualUpiOn, setManualUpi } from '@/lib/settings';

export async function GET(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ manualUpi: await isManualUpiOn(), razorpay: !!getRazorpayConfig() });
}

export async function PATCH(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (typeof body?.manualUpi !== 'boolean') {
    return NextResponse.json({ message: 'manualUpi must be true or false' }, { status: 400 });
  }
  await setManualUpi(body.manualUpi);
  return NextResponse.json({ manualUpi: body.manualUpi });
}
