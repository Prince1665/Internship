import { NextResponse } from 'next/server';
import { createReadStream } from 'fs';
import { promises as fs } from 'fs';
import { basename } from 'path';
import { Readable } from 'stream';
import { createFallbackDownload, getDocumentDownload } from '@/lib/documents-store';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const download = await getDocumentDownload(id);

  if (!download) {
    return NextResponse.json({ error: 'Document not found.' }, { status: 404 });
  }

  const { document, filePath } = download;
  const downloadName = document.fileName ?? `${document.accountName}-${document.sku}.txt`;

  if (filePath) {
    try {
      await fs.access(filePath);
      const stream = createReadStream(filePath);
      return new NextResponse(Readable.toWeb(stream) as unknown as BodyInit, {
        headers: {
          'Content-Type': document.mimeType ?? 'application/octet-stream',
          'Content-Disposition': `attachment; filename="${basename(downloadName)}"`,
        },
      });
    } catch {
      // Fall through to the generated download content.
    }
  }

  const fallbackBuffer = await createFallbackDownload(document);
  return new NextResponse(fallbackBuffer, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Disposition': `attachment; filename="${downloadName.replace(/\.[^.]+$/, '')}.txt"`,
    },
  });
}