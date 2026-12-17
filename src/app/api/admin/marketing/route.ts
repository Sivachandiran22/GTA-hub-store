import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/jwt';
import { sendMarketing, type MailProduct } from '@/lib/marketing';

// Sending to many people takes a while.
export const maxDuration = 300;

const productFields = {
  id: true, title: true, slug: true, shortDescription: true, price: true, salePrice: true,
  priceInr: true, salePriceInr: true, isFree: true, updatedAt: true, createdAt: true,
} as const;

/** Audience size, products to pick from and past sends. */
export async function GET(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  const [subscribed, unsubscribed, products, campaigns] = await Promise.all([
    prisma.user.count({ where: { marketingOptOut: false } }),
    prisma.user.count({ where: { marketingOptOut: true } }),
    prisma.product.findMany({ where: { isVisible: true }, orderBy: { createdAt: 'desc' }, select: productFields }),
    prisma.marketingCampaign.findMany({ orderBy: { createdAt: 'desc' }, take: 20 }),
  ]);
  return NextResponse.json({ subscribed, unsubscribed, products, campaigns });
}

/** Sends a news email. `test: true` sends it only to the admin who clicked. */
export async function POST(request: Request) {
  const me = await requireAdmin(request);
  if (!me) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const subject = typeof body?.subject === 'string' ? body.subject.trim() : '';
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  const ids: string[] = Array.isArray(body?.productIds) ? body.productIds.filter((v: unknown) => typeof v === 'string') : [];
  const test = body?.test === true;

  if (subject.length < 3 || subject.length > 150) return NextResponse.json({ message: 'Write a subject of 3 to 150 characters.' }, { status: 400 });
  if (!message || message.length > 5000) return NextResponse.json({ message: 'Write a message (up to 5,000 characters).' }, { status: 400 });
  if (ids.length > 8) return NextResponse.json({ message: 'Pick at most 8 mods for one email.' }, { status: 400 });

  const found = await prisma.product.findMany({ where: { id: { in: ids }, isVisible: true }, select: productFields });
  // keep the order the admin picked
  const products = ids.map((id) => found.find((p) => p.id === id)).filter(Boolean) as MailProduct[];

  const recipients = test
    ? await prisma.user.findMany({ where: { id: me.id }, select: { id: true, email: true, fullName: true } })
    : await prisma.user.findMany({ where: { marketingOptOut: false }, select: { id: true, email: true, fullName: true } });
  if (recipients.length === 0) return NextResponse.json({ message: 'Nobody to send to.' }, { status: 400 });

  try {
    const result = await sendMarketing(test ? `[Test] ${subject}` : subject, message, products, recipients);
    if (!test) {
      await prisma.marketingCampaign.create({
        data: { subject, message, productIds: products.map((p) => p.id), sentCount: result.sent, failedCount: result.failed, sentBy: me.email },
      });
    }
    if (result.sent === 0) {
      return NextResponse.json({ message: `Sending failed: ${result.lastError || 'unknown error'}`, ...result }, { status: 502 });
    }
    return NextResponse.json({
      ...result,
      message: test
        ? `Test sent to ${recipients[0].email}.`
        : `Sent to ${result.sent} ${result.sent === 1 ? 'person' : 'people'}${result.failed ? `; ${result.failed} failed (${result.lastError})` : ''}.`,
    });
  } catch (err) {
    return NextResponse.json({ message: (err as Error).message }, { status: 503 });
  }
}
