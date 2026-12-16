import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/jwt';

/** All custom order requests, newest first, with the customer's name and email. */
export async function GET(request: Request) {
  if (!(await requireAdmin(request))) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }
  const orders = await prisma.customOrder.findMany({
    orderBy: { createdAt: 'desc' },
    include: { user: { select: { fullName: true, email: true } } },
  });
  return NextResponse.json({ orders });
}
