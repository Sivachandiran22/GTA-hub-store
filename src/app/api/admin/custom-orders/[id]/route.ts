import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { requireAdmin } from '@/lib/jwt';
import { STATUS_IDS } from '@/lib/custom-orders';

/** Admin updates a request: { status?, quoteUsd?, adminNote?, deliveryNote? } */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!(await requireAdmin(request))) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }
    const { id } = await params;
    const body = await request.json();
    const data: { status?: string; quoteUsd?: number | null; adminNote?: string | null; deliveryNote?: string | null } = {};

    if (body.status !== undefined) {
      if (!STATUS_IDS.includes(body.status)) return NextResponse.json({ message: 'Unknown status' }, { status: 400 });
      data.status = body.status;
    }
    if (body.quoteUsd !== undefined) {
      const q = body.quoteUsd === null || body.quoteUsd === '' ? null : Number(body.quoteUsd);
      if (q !== null && (!Number.isFinite(q) || q < 0)) return NextResponse.json({ message: 'Invalid quote' }, { status: 400 });
      data.quoteUsd = q;
    }
    if (typeof body.adminNote === 'string') data.adminNote = body.adminNote.slice(0, 5000) || null;
    if (typeof body.deliveryNote === 'string') data.deliveryNote = body.deliveryNote.slice(0, 5000) || null;

    const order = await prisma.customOrder.update({ where: { id }, data });
    return NextResponse.json({ order });
  } catch (err) {
    console.error('Admin custom order update error:', err);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
