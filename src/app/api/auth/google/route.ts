import { NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/db';
import { signToken } from '@/lib/jwt';
import { googleClientId, verifyGoogleIdToken } from '@/lib/google-auth';

/**
 * Sign in with Google. The browser sends the ID token Google gave it; we check it
 * ourselves, then sign the person in to the matching account:
 *  - an account already linked to this Google ID, or
 *  - an account with the same (Google-verified) email, which gets linked now, or
 *  - a new customer account, with an unusable random password.
 */
export async function POST(request: Request) {
  try {
    if (!googleClientId()) {
      return NextResponse.json({ message: 'Google sign-in is not set up' }, { status: 503 });
    }
    const { credential } = await request.json().catch(() => ({}));
    if (typeof credential !== 'string' || credential.length > 4096) {
      return NextResponse.json({ message: 'Missing Google credential' }, { status: 400 });
    }

    const profile = await verifyGoogleIdToken(credential);
    if (!profile) {
      return NextResponse.json({ message: 'Google sign-in could not be verified' }, { status: 401 });
    }

    let user = await prisma.user.findFirst({ where: { googleId: profile.sub } });

    if (!user) {
      const byEmail = await prisma.user.findFirst({
        where: { email: { equals: profile.email, mode: 'insensitive' } },
      });
      if (byEmail) {
        if (byEmail.googleId && byEmail.googleId !== profile.sub) {
          return NextResponse.json({ message: 'This email is linked to a different Google account' }, { status: 409 });
        }
        user = await prisma.user.update({ where: { id: byEmail.id }, data: { googleId: profile.sub } });
      } else {
        const unusable = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
        user = await prisma.user.create({
          data: {
            email: profile.email,
            fullName: profile.name.slice(0, 100),
            passwordHash: unusable,
            googleId: profile.sub,
            role: 'CUSTOMER',
          },
        });
      }
    }

    const token = signToken({ id: user.id, email: user.email, role: user.role as 'CUSTOMER' | 'ADMIN' });
    return NextResponse.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        twoFactorEnabled: user.twoFactorEnabled,
      },
    });
  } catch (err) {
    console.error('Google sign-in error:', err);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
