import { NextResponse } from 'next/server';
import { createHash } from 'crypto';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/db';
import { passwordProblem } from '@/lib/password';

/** Sets a new password from a one-time link sent by /api/auth/forgot-password. */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const token = typeof body?.token === 'string' ? body.token : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const invalid = NextResponse.json(
      { message: 'This reset link has expired or was already used. Ask for a new one.' },
      { status: 400 }
    );
    if (!token) return invalid;

    const reset = await prisma.passwordReset.findUnique({
      where: { tokenHash: createHash('sha256').update(token).digest('hex') },
      include: { user: { select: { id: true, email: true, fullName: true } } },
    });
    if (!reset || reset.usedAt || reset.expiresAt < new Date()) return invalid;

    const weak = passwordProblem(password, reset.user.email, reset.user.fullName);
    if (weak) return NextResponse.json({ message: weak }, { status: 400 });

    const passwordHash = await bcrypt.hash(password, await bcrypt.genSalt(10));
    await prisma.$transaction([
      prisma.user.update({ where: { id: reset.userId }, data: { passwordHash } }),
      prisma.passwordReset.update({ where: { id: reset.id }, data: { usedAt: new Date() } }),
      // any other links sent earlier stop working
      prisma.passwordReset.deleteMany({ where: { userId: reset.userId, usedAt: null } }),
    ]);
    return NextResponse.json({ message: 'Your password is changed. Sign in with the new one.' });
  } catch (err) {
    console.error('Reset password error:', err);
    return NextResponse.json({ message: 'Could not change the password. Please try again.' }, { status: 500 });
  }
}
