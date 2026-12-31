import { randomBytes } from 'crypto';
import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthUser } from '@/lib/jwt';
import { sendOrderNotification } from '@/lib/notifications';
import { itemPrice, newOrderNumber, priceCart } from '@/lib/pricing';
import { fulfillOrder, getOrderDownloads } from '@/lib/fulfill';
import { isManualUpiOn } from '@/lib/settings';

/** Manual payments (pay, then an admin approves). Razorpay/PayPal go through /api/payments. */
const MANUAL_METHODS = ['UPI', 'USDT'];

/** Free orders complete instantly; UPI / USDT orders wait for admin approval. */
export async function POST(request: Request) {
  try {
    const authPayload = getAuthUser(request);
    if (!authPayload) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const { productIdList, couponCode, paymentMethod, paymentIntentId } = await request.json();

    const priced = await priceCart(productIdList, couponCode);
    if ('error' in priced) return NextResponse.json({ message: priced.error }, { status: priced.status });
    const { products, discountAmount, taxAmount, totalAmount } = priced;

    const isFreeOrder = totalAmount <= 0.001;

    // Every paid order here must use a manual method; anything else is rejected
    // instead of being auto-completed.
    if (!isFreeOrder && !MANUAL_METHODS.includes(paymentMethod)) {
      return NextResponse.json({ message: 'Unsupported payment method.' }, { status: 400 });
    }
    if (!isFreeOrder && paymentMethod === 'UPI' && !(await isManualUpiOn())) {
      return NextResponse.json({ message: 'Manual UPI is turned off. Please choose another way to pay.' }, { status: 400 });
    }

    const refId = isFreeOrder ? `free_${randomBytes(6).toString('hex')}` : String(paymentIntentId ?? '').trim();
    if (!isFreeOrder && !refId) {
      return NextResponse.json({ message: 'Payment transaction reference (UTR/TxID) is required.' }, { status: 400 });
    }

    const order = await prisma.order.create({
      data: {
        userId: authPayload.id,
        orderNumber: newOrderNumber(),
        totalAmount,
        discountAmount,
        taxAmount,
        netAmount: totalAmount,
        status: 'PENDING',
        paymentMethod: isFreeOrder ? 'FREE' : paymentMethod,
        paymentIntentId: refId,
        orderItems: { create: products.map((p) => ({ productId: p.id, price: itemPrice(p) })) },
      },
    });

    if (isFreeOrder) {
      await fulfillOrder(order.id);
    } else {
      await sendOrderNotification(order.id, false);
    }

    return NextResponse.json(
      {
        message: isFreeOrder
          ? 'Order created and paid successfully'
          : 'Order created successfully and is awaiting manual verification',
        orderId: order.id,
        orderNumber: order.orderNumber,
        netAmount: order.netAmount,
        status: isFreeOrder ? 'COMPLETED' : 'PENDING',
        downloads: isFreeOrder ? await getOrderDownloads(order.id, authPayload.id) : [],
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Order creation API error:', err);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
