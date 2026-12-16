import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/jwt';
import { cleanPortfolioInput } from '@/lib/portfolio';

/** All portfolio items (including hidden ones) for the admin page. */
export async function GET(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  const items = await prisma.portfolioItem.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }] });
  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  const result = cleanPortfolioInput(await request.json(), true);
  if ('error' in result) return NextResponse.json({ message: result.error }, { status: 400 });
  const { title, imageUrl, ...rest } = result.data;
  // cleanPortfolioInput(…, true) guarantees title and imageUrl are set.
  const item = await prisma.portfolioItem.create({ data: { ...rest, title: title!, imageUrl: imageUrl! } });
  return NextResponse.json({ item }, { status: 201 });
}
