import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/jwt';
import { cleanCouponInput } from '@/lib/coupons';

/** All coupons for the admin page. */
export async function GET(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  const coupons = await prisma.coupon.findMany({ orderBy: { code: 'asc' } });
  return NextResponse.json({ coupons });
}

export async function POST(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  const result = cleanCouponInput(await request.json().catch(() => ({})), true);
  if ('error' in result) return NextResponse.json({ message: result.error }, { status: 400 });
  const { code, discountPercentage, ...rest } = result.data;

  const existing = await prisma.coupon.findUnique({ where: { code: code! } });
  if (existing) return NextResponse.json({ message: `Code ${code} already exists` }, { status: 409 });

  const coupon = await prisma.coupon.create({ data: { ...rest, code: code!, discountPercentage: discountPercentage! } });
  return NextResponse.json({ coupon }, { status: 201 });
}
