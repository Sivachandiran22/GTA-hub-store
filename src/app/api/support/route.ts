import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthUser } from '@/lib/jwt';

export async function POST(request: Request) {
  try {
    const authPayload = getAuthUser(request);
    if (!authPayload) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { subject, message } = body;

    if (!subject || !message) {
      return NextResponse.json({ message: 'Missing subject or message' }, { status: 400 });
    }

    const ticket = await prisma.supportTicket.create({
      data: {
        userId: authPayload.id,
        subject,
        message,
        status: 'OPEN',
      },
    });

    return NextResponse.json({ message: 'Support ticket submitted successfully', ticket }, { status: 201 });
  } catch (err) {
    console.error('Support API error:', err);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
