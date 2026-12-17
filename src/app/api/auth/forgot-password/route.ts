import { NextResponse } from 'next/server';
import { createHash, randomBytes } from 'crypto';
import prisma from '@/lib/db';
import { BRAND } from '@/lib/brand';
import { sendPasswordResetEmail } from '@/lib/email';

const LINK_MINUTES = 30;

/**
 * Emails a one-time reset link. The answer is the same whether or not the email has an
 * account, so this cannot be used to find out who is a customer.
 */
export async function POST(request: Request) {
  const done = NextResponse.json({ message: 'If an account uses that email, a reset link is on its way.' });
  try {
    const body = await request.json().catch(() => ({}));
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ message: 'Enter a valid email address.' }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
      select: { id: true, email: true, fullName: true },
    });
    if (!user) return done;

    // At most one email a minute and five an hour per account.
    const recent = await prisma.passwordReset.findMany({
      where: { userId: user.id, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } },
      select: { createdAt: true },
    });
    if (recent.length >= 5 || recent.some((r) => r.createdAt.getTime() > Date.now() - 60 * 1000)) return done;

    const token = randomBytes(32).toString('base64url');
    await prisma.passwordReset.create({
      data: {
        userId: user.id,
        tokenHash: createHash('sha256').update(token).digest('hex'),
        expiresAt: new Date(Date.now() + LINK_MINUTES * 60 * 1000),
      },
    });

    const site = BRAND.siteUrl.replace(/\/$/, '');
    await sendPasswordResetEmail(user.email, user.fullName, `${site}/reset-password?token=${token}`);
    return done;
  } catch (err) {
    console.error('Forgot password error:', err);
    return done;
  }
}
