import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { checkUnsubscribe } from '@/lib/marketing';

/**
 * Stops news emails for one person. Used by the /unsubscribe page and by mail apps'
 * one-click unsubscribe (RFC 8058), which POST to the address in the List-Unsubscribe header.
 */
export async function POST(request: Request) {
  const url = new URL(request.url);
  let userId = url.searchParams.get('u') || '';
  let sig = url.searchParams.get('s') || '';
  if (!userId || !sig) {
    const body = await request.json().catch(() => ({}));
    userId = typeof body?.u === 'string' ? body.u : '';
    sig = typeof body?.s === 'string' ? body.s : '';
  }
  if (!checkUnsubscribe(userId, sig)) {
    return NextResponse.json({ message: 'This unsubscribe link is not valid.' }, { status: 400 });
  }
  await prisma.user.updateMany({ where: { id: userId }, data: { marketingOptOut: true } });
  return NextResponse.json({ message: 'You are unsubscribed from news emails.' });
}
