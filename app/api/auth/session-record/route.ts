import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { sessions } from '@/lib/schema';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'crypto';

function getIpAddress(req: Request) {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]?.trim() || null;
  const realIp = req.headers.get('x-real-ip');
  return realIp?.trim() || null;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const token = String(body.token ?? '').trim();
    const userId = String(body.userId ?? '').trim();

    if (!token || !userId) {
      return NextResponse.json({ error: 'token and userId are required' }, { status: 400 });
    }

    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const ipAddress = getIpAddress(req);
    const userAgent = req.headers.get('user-agent');

    await db.delete(sessions).where(eq(sessions.token, token));

    await db.insert(sessions).values({
      id: randomUUID(),
      expiresAt,
      token,
      ipAddress,
      userAgent,
      userId,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to create session record';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const token = String(body.token ?? '').trim();

    if (!token) {
      return NextResponse.json({ error: 'token is required' }, { status: 400 });
    }

    await db.delete(sessions).where(eq(sessions.token, token));
    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to delete session record';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function GET(req: Request) {
  try {
    const token = req.headers.get('x-session-token')?.trim() || new URL(req.url).searchParams.get('token')?.trim();

    if (!token) {
      return NextResponse.json({ error: 'token is required' }, { status: 400 });
    }

    const matches = await db.select().from(sessions).where(eq(sessions.token, token));
    const session = matches[0];

    if (!session) {
      return NextResponse.json({ active: false }, { status: 404 });
    }

    const active = new Date(session.expiresAt) > new Date();
    return NextResponse.json({
      active,
      expiresAt: session.expiresAt,
      userId: session.userId,
      token: session.token,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to read session record';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
