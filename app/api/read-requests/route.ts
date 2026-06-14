import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { readAccessRequests } from '@/lib/schema';
import { randomUUID } from 'crypto';

export async function GET() {
  try {
    const rows = await db.select().from(readAccessRequests);
    return NextResponse.json(
      rows.map((r) => ({
        id: r.id,
        documentId: r.document_id,
        requestedBy: r.requested_by,
        requestedAt: r.requested_at,
        status: r.status,
      }))
    );
  } catch {
    return NextResponse.json([]);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const id = body.id ?? randomUUID();
    await db.insert(readAccessRequests).values({
      id,
      document_id: body.documentId,
      requested_by: body.requestedBy,
      requested_at: body.requestedAt ?? new Date().toISOString(),
      status: 'pending',
    } as any);
    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to save request';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
