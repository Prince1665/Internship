import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { modificationRequests } from '@/lib/schema';
import { and, eq } from 'drizzle-orm';

export async function GET() {
  const requests = await db.select().from(modificationRequests);
  return NextResponse.json(
    requests.map((request) => ({
      id: request.id,
      documentId: request.document_id,
      date: request.date,
      employee: request.employee,
      account: request.account,
      requestDetails: request.request_details,
      status: request.status,
    }))
  );
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (body.documentId && body.employee) {
      const existing = await db
        .select()
        .from(modificationRequests)
        .where(
          and(
            eq(modificationRequests.document_id, body.documentId),
            eq(modificationRequests.employee, body.employee)
          )
        );

      if (existing.length > 0) {
        return NextResponse.json(
          { error: 'You have already requested an edit for this document.' },
          { status: 400 }
        );
      }
    }

    await db.insert(modificationRequests).values({
      id: body.id,
      document_id: body.documentId,
      date: body.date,
      employee: body.employee,
      account: body.account,
      request_details: body.requestDetails ?? body.request_details,
      status: body.status,
    } as any);
    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to save request';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
