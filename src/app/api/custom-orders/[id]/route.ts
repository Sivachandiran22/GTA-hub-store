import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthUser } from '@/lib/jwt';
import { notifyAdmins } from '@/lib/notifications';

/**
 * Customer actions on their own request:
 *  { action: 'accept' } — accept the quote (QUOTED -> ACCEPTED)
 *  { action: 'cancel' } — cancel before work starts (NEW/QUOTED -> CANCELLED)
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = getAuthUser(request);
    if (!auth) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const { action } = await request.json();
    const order = await prisma.customOrder.findUnique({ where: { id } });
    if (!order || order.userId !== auth.id) {
      return NextResponse.json({ message: 'Request not found' }, { status: 404 });
    }

    let status: string;
    if (action === 'accept' && order.status === 'QUOTED') status = 'ACCEPTED';
    else if (action === 'cancel' && ['NEW', 'QUOTED'].includes(order.status)) status = 'CANCELLED';
    else return NextResponse.json({ message: 'That action is not possible right now.' }, { status: 400 });

    const updated = await prisma.customOrder.update({ where: { id }, data: { status } });
    await notifyAdmins(
      `Custom order #${order.requestNumber}: customer ${action === 'accept' ? 'ACCEPTED the quote' : 'cancelled'}`,
      [`Customer: ${auth.email}`, `Title: ${order.title}`, order.quoteUsd ? `Quote: $${order.quoteUsd}` : ''].filter(Boolean)
    );

    return NextResponse.json({ order: updated });
  } catch (err) {
    console.error('Custom order update error:', err);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
