import { NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import prisma from '@/lib/db';
import { getAuthUser } from '@/lib/jwt';
import { BRAND } from '@/lib/brand';
import { GAMES } from '@/lib/catalog';
import { ASSET_TYPES } from '@/lib/custom-orders';
import { notifyAdmins } from '@/lib/notifications';

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** The logged-in customer's own custom order requests. */
export async function GET(request: Request) {
  const auth = getAuthUser(request);
  if (!auth) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

  const orders = await prisma.customOrder.findMany({
    where: { userId: auth.id },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json({ orders });
}

/** Submit a new custom order request. */
export async function POST(request: Request) {
  try {
    const auth = getAuthUser(request);
    if (!auth) return NextResponse.json({ message: 'Please log in to request a custom order.' }, { status: 401 });

    // Simple flood guard: at most 5 open requests per customer.
    const open = await prisma.customOrder.count({
      where: { userId: auth.id, status: { in: ['NEW', 'QUOTED'] } },
    });
    if (open >= 5) {
      return NextResponse.json({ message: 'You already have 5 open requests. Please wait for a reply.' }, { status: 429 });
    }

    const body = await request.json();
    const title = str(body.title, 120);
    const description = str(body.description, 5000);
    const assetType = str(body.assetType, 60);
    const game = str(body.game, 30);
    const referenceLinks = str(body.referenceLinks, 2000) || null;
    const budget = Number(body.budgetUsd);
    const deadline = body.deadline ? new Date(body.deadline) : null;

    if (title.length < 3 || description.length < 20) {
      return NextResponse.json({ message: 'Please add a title and a description of at least 20 characters.' }, { status: 400 });
    }
    if (!(ASSET_TYPES as readonly string[]).includes(assetType)) {
      return NextResponse.json({ message: 'Please choose what you need made.' }, { status: 400 });
    }
    if (!GAMES.some((g) => g.id === game)) {
      return NextResponse.json({ message: 'Please choose a game or asset type.' }, { status: 400 });
    }

    const order = await prisma.customOrder.create({
      data: {
        requestNumber: `${BRAND.orderPrefix}-C${randomBytes(3).toString('hex').toUpperCase()}`,
        userId: auth.id,
        title,
        description,
        assetType,
        game,
        referenceLinks,
        budgetUsd: Number.isFinite(budget) && budget > 0 ? Math.min(budget, 100000) : null,
        deadline: deadline && !isNaN(deadline.getTime()) ? deadline : null,
      },
    });

    await notifyAdmins(`New custom order request #${order.requestNumber}`, [
      `Customer: ${auth.email}`,
      `What: ${assetType} for ${game}`,
      `Title: ${title}`,
      `Budget: ${order.budgetUsd ? `$${order.budgetUsd}` : 'not given'}`,
      'Open Admin > Custom Orders to send a quote.',
    ]);

    return NextResponse.json({ message: 'Request sent', order }, { status: 201 });
  } catch (err) {
    console.error('Custom order create error:', err);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
