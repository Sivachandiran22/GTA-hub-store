import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { fulfillOrder } from '@/lib/fulfill';
import { getRazorpayConfig, verifyWebhookSignature } from '@/lib/razorpay';

/**
 * Razorpay → server notification. Completes orders even if the buyer closed
 * the page before the browser confirmation ran. Subscribe to `payment.captured`
 * and `order.paid` in the Razorpay dashboard.
 */
export async function POST(request: Request) {
  const cfg = getRazorpayConfig();
  if (!cfg?.webhookSecret) return NextResponse.json({ message: 'Webhook not configured' }, { status: 503 });

  const raw = await request.text();
  if (!verifyWebhookSignature(cfg.webhookSecret, raw, request.headers.get('x-razorpay-signature'))) {
    return NextResponse.json({ message: 'Invalid signature' }, { status: 400 });
  }

  try {
    const event = JSON.parse(raw);
    if (event.event !== 'payment.captured' && event.event !== 'order.paid') {
      return NextResponse.json({ ok: true, ignored: event.event });
    }
    const payment = event.payload?.payment?.entity;
    if (!payment?.order_id || payment.status !== 'captured') return NextResponse.json({ ok: true, ignored: 'not captured' });

    const order = await prisma.order.findFirst({ where: { paymentIntentId: payment.order_id, paymentMethod: 'RAZORPAY' } });
    if (!order) return NextResponse.json({ ok: true, ignored: 'unknown order' });

    const expectedPaise = Math.round((order.paidAmount ?? 0) * 100);
    if (payment.amount !== expectedPaise || payment.currency !== 'INR') {
      console.error(`Razorpay webhook amount mismatch for order ${order.orderNumber}: got ${payment.amount} ${payment.currency}`);
      return NextResponse.json({ ok: true, ignored: 'amount mismatch' });
    }

    await fulfillOrder(order.id, { ref: payment.id, amount: payment.amount / 100, currency: 'INR' });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Razorpay webhook error:', err);
    // 500 makes Razorpay retry later.
    return NextResponse.json({ message: 'Webhook processing failed' }, { status: 500 });
  }
}
