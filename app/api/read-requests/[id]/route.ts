import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { readAccessRequests } from '@/lib/schema';
import { eq } from 'drizzle-orm';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    await db
      .update(readAccessRequests)
      .set({ status: body.status })
      .where(eq(readAccessRequests.id, id));
    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to update';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await db.delete(readAccessRequests).where(eq(readAccessRequests.id, id));
    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to delete request';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
