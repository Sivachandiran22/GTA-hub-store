import jwt from 'jsonwebtoken';
import prisma from '@/lib/db';

export interface TokenPayload {
  id: string;
  email: string;
  role: 'CUSTOMER' | 'ADMIN';
}

// The signing secret must come from the environment. There is deliberately no
// fallback: a default secret in a public repo lets anyone forge admin tokens.
function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET is missing or shorter than 32 characters. Set it in your environment.');
  }
  return secret;
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, getSecret(), { expiresIn: '7d', algorithm: 'HS256' });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, getSecret(), { algorithms: ['HS256'] }) as TokenPayload;
  } catch {
    return null;
  }
}

export function getAuthUser(request: Request): TokenPayload | null {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return verifyToken(authHeader.slice(7));
}

/**
 * Returns the caller only if they are an admin *right now* in the database,
 * so a demoted admin's still-valid token stops working immediately.
 */
export async function requireAdmin(request: Request): Promise<TokenPayload | null> {
  const payload = getAuthUser(request);
  if (!payload || payload.role !== 'ADMIN') return null;
  const user = await prisma.user.findUnique({ where: { id: payload.id }, select: { role: true } });
  return user?.role === 'ADMIN' ? payload : null;
}
