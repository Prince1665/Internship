import { NextResponse } from 'next/server';
import { updateDocumentInStore } from '@/lib/documents-store';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();

    const updates: Parameters<typeof updateDocumentInStore>[1] = {};
    if (body.accountName !== undefined) updates.accountName = body.accountName;
    if (body.specifier !== undefined) updates.specifier = body.specifier;
    if (body.sku !== undefined) updates.sku = body.sku;
    if (body.status !== undefined) updates.status = body.status;
    if (body.notes !== undefined) updates.notes = body.notes;

    const updated = await updateDocumentInStore(id, updates);

    if (!updated) {
      return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, document: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to update document';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
