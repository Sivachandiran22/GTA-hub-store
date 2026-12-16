import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/jwt';
import prisma from '@/lib/db';
import { fulfillOrder } from '@/lib/fulfill';

/** Admin approval of a manual (UPI / USDT) payment. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await requireAdmin(request);
    if (!authUser) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) {
      return NextResponse.json({ message: 'Order not found' }, { status: 404 });
    }
    if (order.status === 'COMPLETED') {
      return NextResponse.json({ message: 'Order is already approved' }, { status: 400 });
    }

    await fulfillOrder(id);
    return NextResponse.json({ message: 'Order approved and download tokens issued successfully' });
  } catch (err) {
    console.error('Order approval API error:', err);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
