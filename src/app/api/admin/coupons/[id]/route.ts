import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/jwt';
import { cleanCouponInput } from '@/lib/coupons';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin(request))) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  const result = cleanCouponInput(await request.json().catch(() => ({})), false);
  if ('error' in result) return NextResponse.json({ message: result.error }, { status: 400 });

  if (result.data.code) {
    const clash = await prisma.coupon.findUnique({ where: { code: result.data.code } });
    if (clash && clash.id !== id) return NextResponse.json({ message: `Code ${result.data.code} already exists` }, { status: 409 });
  }

  const coupon = await prisma.coupon.update({ where: { id }, data: result.data });
  return NextResponse.json({ coupon });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin(request))) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  await prisma.coupon.delete({ where: { id } });
  return NextResponse.json({ message: 'Deleted' });
}
