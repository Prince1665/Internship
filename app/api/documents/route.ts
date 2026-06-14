import { NextResponse } from 'next/server';
import { getDocuments, saveDocumentFromUpload } from '@/lib/documents-store';

export async function GET() {
  const documents = await getDocuments();
  return NextResponse.json(documents);
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const document = await saveDocumentFromUpload(formData);
    return NextResponse.json(document, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to upload document.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
