import prisma from '@/lib/db';
import { newDownloadToken } from '@/lib/tokens';
import { notifyAdmins } from '@/lib/notifications';
import { sendOrderConfirmation } from '@/lib/email';

const DOWNLOAD_HOURS = 6;

/**
 * Marks an order paid and issues download tokens. Safe to call more than once
 * (browser confirmation and webhook can both arrive): only the first call
 * issues tokens. Returns true if this call completed the order.
 */
export async function fulfillOrder(
  orderId: string,
  payment?: { ref?: string; amount?: number; currency?: string }
): Promise<boolean> {
  const completed = await prisma.$transaction(async (tx) => {
    const res = await tx.order.updateMany({
      where: { id: orderId, status: { in: ['PENDING', 'AWAITING_PAYMENT', 'CANCELLED'] } },
      data: {
        status: 'COMPLETED',
        ...(payment?.ref ? { paymentRef: payment.ref } : {}),
        ...(payment?.amount !== undefined ? { paidAmount: payment.amount } : {}),
        ...(payment?.currency ? { paidCurrency: payment.currency } : {}),
      },
    });
    if (res.count === 0) return false;

    const order = await tx.order.findUnique({ where: { id: orderId }, include: { orderItems: true } });
    if (!order) return false;

    const expiresAt = new Date(Date.now() + DOWNLOAD_HOURS * 3600 * 1000);
    for (const item of order.orderItems) {
      await tx.downloadToken.create({
        data: { userId: order.userId, productId: item.productId, token: newDownloadToken(), expiresAt },
      });
      await tx.product.update({ where: { id: item.productId }, data: { downloadsCount: { increment: 1 } } });
    }
    return true;
  });

  if (completed) {
    await sendOrderConfirmation(orderId);
  }

  if (completed && payment) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { user: { select: { fullName: true, email: true } } },
    });
    if (order) {
      await notifyAdmins(`💰 Paid order #${order.orderNumber}`, [
        `Amount: $${order.netAmount.toFixed(2)}${order.paidCurrency && order.paidCurrency !== 'USD' ? ` (charged ${order.paidAmount} ${order.paidCurrency})` : ''}`,
        `Method: ${order.paymentMethod}`,
        `Customer: ${order.user?.fullName ?? ''} <${order.user?.email ?? ''}>`,
        `Payment ID: ${order.paymentRef ?? '-'}`,
        'Downloads were delivered automatically.',
      ]).catch((err) => console.error('Paid order notification failed:', err));
    }
  }
  return completed;
}

/** The newest download links for every product in an order. */
export async function getOrderDownloads(orderId: string, userId: string) {
  const items = await prisma.orderItem.findMany({ where: { orderId }, select: { productId: true } });
  const tokens = await prisma.downloadToken.findMany({
    where: { userId, productId: { in: items.map((i) => i.productId) }, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
    include: { product: { select: { title: true, slug: true } } },
  });
  const seen = new Set<string>();
  return tokens
    .filter((t) => (seen.has(t.productId) ? false : (seen.add(t.productId), true)))
    .map((t) => ({ title: t.product.title, slug: t.product.slug, token: t.token, expiresAt: t.expiresAt }));
}
