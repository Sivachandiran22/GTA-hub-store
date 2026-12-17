import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import crypto from 'crypto';
import { isBot } from '@/lib/stats';

/**
 * Records one page visit. A visit is one person opening one page: the same
 * person reloading the same page within 30 minutes is not counted again, and
 * bots, link previews and the admin pages are never counted.
 */
export async function POST(request: Request) {
  try {
    const { path } = await request.json();
    if (typeof path !== 'string' || !path.startsWith('/') || path.length > 200) {
      return NextResponse.json({ message: 'Path is required' }, { status: 400 });
    }
    if (path.startsWith('/admin') || path.startsWith('/api')) {
      return NextResponse.json({ success: true, counted: false });
    }

    const userAgent = request.headers.get('user-agent');
    if (isBot(userAgent)) {
      return NextResponse.json({ success: true, counted: false });
    }

    const ip = (request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '127.0.0.1').split(',')[0].trim();
    // One-way hash: counts unique visitors without storing their IP address.
    const ipHash = crypto.createHash('sha256').update(ip).digest('hex').substring(0, 16);

    const recent = await prisma.visitorLog.findFirst({
      where: { ipHash, path, createdAt: { gte: new Date(Date.now() - 30 * 60 * 1000) } },
      select: { id: true },
    });
    if (recent) {
      return NextResponse.json({ success: true, counted: false });
    }

    await prisma.visitorLog.create({
      data: { ipHash, path, userAgent: userAgent?.slice(0, 300) ?? null },
    });

    return NextResponse.json({ success: true, counted: true });
  } catch (err) {
    console.error('Analytics track error:', err);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
