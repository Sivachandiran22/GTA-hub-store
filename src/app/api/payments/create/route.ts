import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthUser } from '@/lib/jwt';
import { BRAND } from '@/lib/brand';
import { itemPrice, newOrderNumber, priceCart } from '@/lib/pricing';
import { getUsdRates } from '@/lib/rates';
import { createRazorpayOrder, getRazorpayConfig } from '@/lib/razorpay';
import { createPaypalOrder, getPaypalConfig } from '@/lib/paypal';

/**
 * Starts an automatic payment: saves the order as AWAITING_PAYMENT and opens a
 * matching order at Razorpay (charged in INR) or PayPal (charged in USD).
 */
export async function POST(request: Request) {
  const auth = getAuthUser(request);
  if (!auth) return NextResponse.json({ message: 'Please log in to pay.' }, { status: 401 });

  try {
    const { productIdList, couponCode, provider } = await request.json();
    if (provider !== 'RAZORPAY' && provider !== 'PAYPAL') {
      return NextResponse.json({ message: 'Unsupported payment method.' }, { status: 400 });
    }
    const rzp = provider === 'RAZORPAY' ? getRazorpayConfig() : null;
    const pp = provider === 'PAYPAL' ? getPaypalConfig() : null;
    if (!rzp && !pp) return NextResponse.json({ message: 'This payment method is not available yet.' }, { status: 503 });

    const rates = rzp ? await getUsdRates() : null;
    const priced = await priceCart(productIdList, couponCode, rates?.INR);
    if ('error' in priced) return NextResponse.json({ message: priced.error }, { status: priced.status });
    const { products, discountAmount, taxAmount, totalAmount, totalInr } = priced;
    if (totalAmount <= 0) return NextResponse.json({ message: 'Free orders do not need payment.' }, { status: 400 });

    let paidAmount = totalAmount;
    let paidCurrency = 'USD';
    if (rzp) {
      // Rupees, 2 decimals: the admin's INR prices where set, else converted from USD.
      paidAmount = totalInr ?? 0;
      paidCurrency = 'INR';
      if (paidAmount < 1) return NextResponse.json({ message: 'The rupee amount is too small to charge.' }, { status: 400 });
    }

    const order = await prisma.order.create({
      data: {
        userId: auth.id,
        orderNumber: newOrderNumber(),
        totalAmount,
        discountAmount,
        taxAmount,
        netAmount: totalAmount,
        status: 'AWAITING_PAYMENT',
        paymentMethod: provider,
        paidAmount,
        paidCurrency,
        orderItems: { create: products.map((p) => ({ productId: p.id, price: itemPrice(p) })) },
      },
    });

    const description = `${BRAND.name} order ${order.orderNumber}`;

    if (rzp) {
      const amountPaise = Math.round(paidAmount * 100);
      const rzpOrder = await createRazorpayOrder(rzp, amountPaise, order.orderNumber, { orderId: order.id });
      await prisma.order.update({ where: { id: order.id }, data: { paymentIntentId: rzpOrder.id } });
      return NextResponse.json({
        orderId: order.id,
        orderNumber: order.orderNumber,
        netAmount: totalAmount,
        razorpay: { keyId: rzp.keyId, orderId: rzpOrder.id, amount: amountPaise, currency: 'INR', description },
      });
    }

    const ppOrder = await createPaypalOrder(pp!, totalAmount, order.id, order.orderNumber, description);
    await prisma.order.update({ where: { id: order.id }, data: { paymentIntentId: ppOrder.id } });
    return NextResponse.json({ orderId: order.id, orderNumber: order.orderNumber, netAmount: totalAmount, paypalOrderId: ppOrder.id });
  } catch (err) {
    console.error('Payment create error:', err);
    return NextResponse.json({ message: 'Could not start the payment. Please try again.' }, { status: 502 });
  }
}
