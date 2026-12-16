import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthUser } from '@/lib/jwt';
import { fulfillOrder, getOrderDownloads } from '@/lib/fulfill';
import { capturePaypalOrder, completedCapture, getPaypalConfig } from '@/lib/paypal';

/** Called by the PayPal button after the buyer approves the payment. */
export async function POST(request: Request) {
  const auth = getAuthUser(request);
  if (!auth) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  const cfg = getPaypalConfig();
  if (!cfg) return NextResponse.json({ message: 'PayPal is not configured' }, { status: 503 });

  try {
    const { orderId } = await request.json();
    const order = await prisma.order.findUnique({ where: { id: String(orderId) } });
    if (!order || order.userId !== auth.id || order.paymentMethod !== 'PAYPAL' || !order.paymentIntentId) {
      return NextResponse.json({ message: 'Order not found' }, { status: 404 });
    }

    if (order.status !== 'COMPLETED') {
      const ppOrder = await capturePaypalOrder(cfg, order.paymentIntentId);
      const capture = completedCapture(ppOrder);
      if (!capture) {
        return NextResponse.json({ message: 'PayPal has not completed this payment. Please try again or use another method.' }, { status: 409 });
      }
      if (capture.amount.currency_code !== 'USD' || capture.amount.value !== order.netAmount.toFixed(2)) {
        console.error(`PayPal amount mismatch for ${order.orderNumber}: ${capture.amount.value} ${capture.amount.currency_code}`);
        return NextResponse.json({ message: 'Payment amount does not match. Please contact support.' }, { status: 400 });
      }
      await fulfillOrder(order.id, { ref: capture.id, amount: Number(capture.amount.value), currency: 'USD' });
    }

    return NextResponse.json({
      orderId: order.id,
      orderNumber: order.orderNumber,
      netAmount: order.netAmount,
      status: 'COMPLETED',
      downloads: await getOrderDownloads(order.id, auth.id),
    });
  } catch (err) {
    console.error('PayPal capture error:', err);
    return NextResponse.json({ message: 'Could not confirm the PayPal payment. Please contact support if money was taken.' }, { status: 502 });
  }
}
