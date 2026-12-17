import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/jwt';

/** Takes admin rights away; the account stays as a normal customer account. */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await requireAdmin(request);
  if (!me) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  const { id } = await params;

  if (id === me.id) return NextResponse.json({ message: 'You cannot remove your own admin rights.' }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { id }, select: { role: true, email: true } });
  if (!user || user.role !== 'ADMIN') return NextResponse.json({ message: 'That person is not an admin.' }, { status: 404 });

  const adminCount = await prisma.user.count({ where: { role: 'ADMIN' } });
  if (adminCount <= 1) return NextResponse.json({ message: 'The store needs at least one admin.' }, { status: 400 });

  await prisma.user.update({ where: { id }, data: { role: 'CUSTOMER' } });
  console.info(`Admin rights removed from ${user.email} by ${me.email}`);
  return NextResponse.json({ ok: true });
}
