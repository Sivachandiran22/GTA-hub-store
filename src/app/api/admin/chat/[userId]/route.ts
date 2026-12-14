import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/jwt';
import prisma from '@/lib/db';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ userId: string }> | { userId: string } }
) {
  try {
    const authUser = await requireAdmin(request);
    if (!authUser || authUser.role !== 'ADMIN') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const resolvedParams = await params;
    const { userId } = resolvedParams;

    // 1. Reactive Auto-erasure: Delete messages older than 30 days
    const pruneThreshold = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    await prisma.chatMessage.deleteMany({
      where: {
        createdAt: { lt: pruneThreshold }
      }
    });

    // 2. Fetch full conversation thread
    const messages = await prisma.chatMessage.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' }
    });

    return NextResponse.json({ messages });
  } catch (err) {
    console.error('Admin chat thread GET error:', err);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ userId: string }> | { userId: string } }
) {
  try {
    const authUser = await requireAdmin(request);
    if (!authUser || authUser.role !== 'ADMIN') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const resolvedParams = await params;
    const { userId } = resolvedParams;

    const body = await request.json();
    const { message } = body;

    if (!message || !message.trim()) {
      return NextResponse.json({ message: 'Message content is empty' }, { status: 400 });
    }

    // 1. Reactive Auto-erasure before saving
    const pruneThreshold = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    await prisma.chatMessage.deleteMany({
      where: {
        createdAt: { lt: pruneThreshold }
      }
    });

    // 2. Create admin reply
    const newMessage = await prisma.chatMessage.create({
      data: {
        userId,
        isAdmin: true,
        message: message.trim()
      }
    });

    return NextResponse.json({ message: newMessage });
  } catch (err) {
    console.error('Admin chat thread POST error:', err);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

