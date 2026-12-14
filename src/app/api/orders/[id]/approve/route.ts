import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/jwt';
import prisma from '@/lib/db';
import { newDownloadToken } from '@/lib/tokens';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    // 1. Authorize user is admin
    const authUser = await requireAdmin(request);
    if (!authUser || authUser.role !== 'ADMIN') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const resolvedParams = await params;
    const { id } = resolvedParams;

    // 2. Fetch order with items
    const order = await prisma.order.findUnique({
      where: { id },
      include: { orderItems: true }
    });

    if (!order) {
      return NextResponse.json({ message: 'Order not found' }, { status: 404 });
    }

    if (order.status === 'COMPLETED') {
      return NextResponse.json({ message: 'Order is already approved' }, { status: 400 });
    }

    // 3. Update order inside transaction & generate tokens
    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id },
        data: { status: 'COMPLETED' }
      });

      const expiry = new Date();
      expiry.setHours(expiry.getHours() + 6); // Exactly 6 hours download validity limit

      for (const item of order.orderItems) {
        await tx.downloadToken.create({
          data: {
            userId: order.userId,
            productId: item.productId,
            token: newDownloadToken(),
            expiresAt: expiry
          }
        });

        // Increment downloads count on the product model immediately
        await tx.product.update({
          where: { id: item.productId },
          data: { downloadsCount: { increment: 1 } }
        });
      }
    });

    return NextResponse.json({ message: 'Order approved and download tokens issued successfully' });
  } catch (err) {
    console.error('Order approval API error:', err);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

