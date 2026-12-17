import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthUser } from '@/lib/jwt';
import { fulfillOrder, getOrderDownloads } from '@/lib/fulfill';
import {
  captureRazorpayPayment,
  fetchRazorpayPayment,
  getRazorpayConfig,
  verifyCheckoutSignature,
} from '@/lib/razorpay';

/** Called by the checkout page after Razorpay reports a successful payment. */
export async function POST(request: Request) {
  const auth = getAuthUser(request);
  if (!auth) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  const cfg = getRazorpayConfig();
  if (!cfg) return NextResponse.json({ message: 'Razorpay is not configured' }, { status: 503 });

  try {
    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = await request.json();
    const order = await prisma.order.findUnique({ where: { id: String(orderId) } });
    if (!order || order.userId !== auth.id || order.paymentMethod !== 'RAZORPAY') {
      return NextResponse.json({ message: 'Order not found' }, { status: 404 });
    }
    if (order.paymentIntentId !== razorpay_order_id) {
      return NextResponse.json({ message: 'Payment does not match this order' }, { status: 400 });
    }
    if (!verifyCheckoutSignature(cfg, razorpay_order_id, String(razorpay_payment_id), String(razorpay_signature))) {
      return NextResponse.json({ message: 'Payment signature is invalid' }, { status: 400 });
    }

    if (order.status !== 'COMPLETED') {
      // Double-check with Razorpay and capture if the account doesn't auto-capture.
      let payment = await fetchRazorpayPayment(cfg, String(razorpay_payment_id));
      const expectedPaise = Math.round((order.paidAmount ?? 0) * 100);
      if (payment.order_id !== order.paymentIntentId || payment.amount !== expectedPaise || payment.currency !== 'INR') {
        return NextResponse.json({ message: 'Payment amount does not match' }, { status: 400 });
      }
      if (payment.status === 'authorized') payment = await captureRazorpayPayment(cfg, payment.id, payment.amount);
      if (payment.status !== 'captured') {
        return NextResponse.json({ message: `Payment is ${payment.status}. If money was taken, it will be confirmed automatically.` }, { status: 409 });
      }
      await fulfillOrder(order.id, { ref: payment.id, amount: payment.amount / 100, currency: 'INR' });
    }

    return NextResponse.json({
      orderId: order.id,
      orderNumber: order.orderNumber,
      netAmount: order.netAmount,
      status: 'COMPLETED',
      downloads: await getOrderDownloads(order.id, auth.id),
    });
  } catch (err) {
    console.error('Razorpay verify error:', err);
    return NextResponse.json({ message: 'Could not confirm the payment yet. If money was taken, it will be confirmed automatically.' }, { status: 502 });
  }
}
