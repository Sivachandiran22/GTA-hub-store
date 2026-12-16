import { randomBytes } from 'crypto';
import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { newDownloadToken } from '@/lib/tokens';
import { getAuthUser } from '@/lib/jwt';
import { BRAND } from '@/lib/brand';
import { sendOrderNotification } from '@/lib/notifications';

export async function POST(request: Request) {
  try {
    const authPayload = getAuthUser(request);
    if (!authPayload) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { productIdList, couponCode, paymentMethod, paymentIntentId } = body;

    if (!productIdList || !Array.isArray(productIdList) || productIdList.length === 0) {
      return NextResponse.json({ message: 'No products in order' }, { status: 400 });
    }

    // Load products
    const products = await prisma.product.findMany({
      where: { id: { in: productIdList } },
    });

    if (products.length === 0) {
      return NextResponse.json({ message: 'Products not found' }, { status: 404 });
    }

    // Calculate subtotal
    const subtotal = products.reduce((sum, p) => {
      const isFreeProduct = p.isFree || p.price === 0;
      const price = isFreeProduct ? 0 : (p.salePrice !== null ? p.salePrice : p.price);
      return sum + price;
    }, 0);

    // Apply coupon if valid
    let discountAmount = 0;
    let coupon = null;
    if (couponCode) {
      coupon = await prisma.coupon.findUnique({
        where: { code: couponCode.toUpperCase() },
      });
      if (coupon && coupon.active && (!coupon.expiresAt || new Date() < coupon.expiresAt)) {
        discountAmount = (subtotal * coupon.discountPercentage) / 100;
      }
    }

    const netBase = Math.max(0, subtotal - discountAmount);
    const taxAmount = netBase > 0 ? netBase * 0.08 : 0; // 8% sales tax only for paid orders
    const totalAmount = netBase + taxAmount;

    // Generate random order number
    const orderNumber = `${BRAND.orderPrefix}-${Math.floor(100000 + Math.random() * 900000)}-${Math.random()
      .toString(36)
      .substring(2, 5)
      .toUpperCase()}`;

    const isFreeOrder = totalAmount <= 0.001;

    // Only free orders may complete instantly. Every paid order must use a
    // supported manual method and waits for admin approval; any other method
    // (e.g. a crafted "CARD" request) is rejected instead of being auto-completed.
    const MANUAL_METHODS = ['UPI', 'USDT'];
    if (!isFreeOrder && !MANUAL_METHODS.includes(paymentMethod)) {
      return NextResponse.json({ message: 'Unsupported payment method.' }, { status: 400 });
    }

    const finalPaymentMethod = isFreeOrder ? 'FREE' : paymentMethod;
    const isManual = !isFreeOrder;
    const initialStatus = isManual ? 'PENDING' : 'COMPLETED';
    const refId = isManual ? String(paymentIntentId ?? '').trim() : `free_${randomBytes(6).toString('hex')}`;

    if (isManual && !refId) {
      return NextResponse.json({ message: 'Payment transaction reference (UTR/TxID) is required.' }, { status: 400 });
    }

    // Create order inside a database transaction
    const order = await prisma.$transaction(async (tx) => {
      // 1. Create order
      const newOrder = await tx.order.create({
        data: {
          userId: authPayload.id,
          orderNumber,
          totalAmount,
          discountAmount,
          taxAmount,
          netAmount: totalAmount,
          status: initialStatus,
          paymentMethod: finalPaymentMethod,
          paymentIntentId: refId,
        },
      });

      // 2. Create order items and increment product downloadsCount (only if instant completed)
      for (const p of products) {
        const isFreeProduct = p.isFree || p.price === 0;
        const itemPrice = isFreeProduct ? 0 : (p.salePrice !== null ? p.salePrice : p.price);
        await tx.orderItem.create({
          data: {
            orderId: newOrder.id,
            productId: p.id,
            price: itemPrice,
          },
        });

        if (!isManual) {
          // Increment product downloads stats
          await tx.product.update({
            where: { id: p.id },
            data: { downloadsCount: { increment: 1 } },
          });

          // 3. Generate secure download token (expires in 6 hours)
          const expiry = new Date();
          expiry.setHours(expiry.getHours() + 6);

          await tx.downloadToken.create({
            data: {
              userId: authPayload.id,
              productId: p.id,
              token: newDownloadToken(),
              expiresAt: expiry,
            },
          });
        }
      }

      return newOrder;
    });

    if (isManual) {
      await sendOrderNotification(order.id, false);
    }

    // Load download tokens to return
    let downloadsResponse: any[] = [];
    if (!isManual) {
      const downloadTokens = await prisma.downloadToken.findMany({
        where: {
          userId: authPayload.id,
          productId: { in: productIdList },
        },
        include: {
          product: {
            select: { title: true, slug: true },
          },
        },
      });
      downloadsResponse = downloadTokens.map((t) => ({
        title: t.product.title,
        slug: t.product.slug,
        token: t.token,
        expiresAt: t.expiresAt,
      }));
    }

    return NextResponse.json(
      {
        message: isManual
          ? 'Order created successfully and is awaiting manual verification'
          : 'Order created and paid successfully',
        orderId: order.id,
        orderNumber: order.orderNumber,
        netAmount: order.netAmount,
        status: order.status,
        downloads: downloadsResponse,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Order creation API error:', err);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
