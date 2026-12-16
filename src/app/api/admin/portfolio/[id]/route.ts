import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/jwt';
import { cleanPortfolioInput } from '@/lib/portfolio';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin(request))) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  const result = cleanPortfolioInput(await request.json(), false);
  if ('error' in result) return NextResponse.json({ message: result.error }, { status: 400 });
  const item = await prisma.portfolioItem.update({ where: { id }, data: result.data });
  return NextResponse.json({ item });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin(request))) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  await prisma.portfolioItem.delete({ where: { id } });
  return NextResponse.json({ message: 'Deleted' });
}
