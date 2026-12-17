import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/jwt';

const adminSelect = { id: true, email: true, fullName: true, createdAt: true, googleId: true } as const;

const toRow = (u: { id: string; email: string; fullName: string; createdAt: Date; googleId: string | null }) => ({
  id: u.id,
  email: u.email,
  fullName: u.fullName,
  createdAt: u.createdAt,
  signIn: u.googleId ? 'Google' : 'Email and password',
});

/** Everyone who can open the admin panel. */
export async function GET(request: Request) {
  const me = await requireAdmin(request);
  if (!me) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  const admins = await prisma.user.findMany({ where: { role: 'ADMIN' }, orderBy: { createdAt: 'asc' }, select: adminSelect });
  return NextResponse.json({ admins: admins.map(toRow), meId: me.id });
}

/** Makes an existing account an admin. The person signs up first, with their own password or Google. */
export async function POST(request: Request) {
  const me = await requireAdmin(request);
  if (!me) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ message: 'Enter a valid email address.' }, { status: 400 });
  }

  const user = await prisma.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' } }, select: { ...adminSelect, role: true } });
  if (!user) {
    return NextResponse.json({ message: `No account uses ${email}. Ask them to sign up on the site first, then add them here.` }, { status: 404 });
  }
  if (user.role === 'ADMIN') return NextResponse.json({ message: `${user.email} is already an admin.` }, { status: 409 });

  const updated = await prisma.user.update({ where: { id: user.id }, data: { role: 'ADMIN' }, select: adminSelect });
  console.info(`Admin rights given to ${updated.email} by ${me.email}`);
  return NextResponse.json({ admin: toRow(updated) }, { status: 201 });
}
