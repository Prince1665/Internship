import { randomUUID } from 'crypto';
import path from 'path';
import { promises as fs } from 'fs';
import { eq } from 'drizzle-orm';
import { db } from './db';
import { documents as documentsTable } from './schema';
import type { Document } from './context';
import { getDocumentTypeDefinition, getDocumentTypeFromFileName, isSupportedDocumentFile } from './document-types';

const docsDir = path.join(process.cwd(), 'docs');
const filesDir = path.join(docsDir, 'files');

function normalizeFileName(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function inferDocumentIcon(fileName: string): Document['icon'] {
  const type = getDocumentTypeFromFileName(fileName);
  return type ? (getDocumentTypeDefinition(type)?.icon ?? 'file') : 'file';
}

function inferMimeType(fileName: string) {
  const type = getDocumentTypeFromFileName(fileName);
  return type ? (getDocumentTypeDefinition(type)?.mimeType ?? 'application/octet-stream') : 'application/octet-stream';
}

function toDocument(row: typeof documentsTable.$inferSelect): Document {
  return {
    id: row.id,
    accountName: row.account_name,
    specifier: row.specifier,
    sku: row.sku,
    date: row.date,
    status: row.status as Document['status'],
    icon: row.icon as Document['icon'],
    fileName: row.file_name ?? undefined,
    mimeType: row.mime_type ?? undefined,
    uploadedBy: row.uploaded_by ?? undefined,
    notes: row.notes ?? undefined,
  };
}

export async function getDocuments(): Promise<Document[]> {
  const rows = await db.select().from(documentsTable);
  return rows.map(toDocument);
}

export async function saveDocumentFromUpload(formData: FormData) {
  const file = formData.get('file');
  const accountName = String(formData.get('accountName') ?? '').trim();
  const sku = String(formData.get('sku') ?? '').trim();
  const specifier = String(formData.get('specifier') ?? '').trim();
  const uploadedBy = String(formData.get('uploadedBy') ?? '').trim() || undefined;
  const notes = String(formData.get('notes') ?? '').trim() || undefined;

  if (!(file instanceof File) || !accountName || !sku || !specifier) {
    throw new Error('Missing required document fields.');
  }

  if (!isSupportedDocumentFile(file.name)) {
    throw new Error('Unsupported file type. Please upload a supported document, image, or CSV.');
  }

  const extension = path.extname(file.name).toLowerCase();
  const fileName = `${normalizeFileName(accountName)}-${normalizeFileName(specifier)}-${randomUUID().slice(0, 8)}${extension}`;
  const filePath = path.join(filesDir, fileName);
  const buffer = Buffer.from(await file.arrayBuffer());

  await fs.mkdir(filesDir, { recursive: true });
  await fs.writeFile(filePath, buffer);

  const nextDocument: Document = {
    id: randomUUID(),
    accountName,
    sku,
    specifier,
    date: new Date().toISOString().split('T')[0],
    status: 'Active',
    icon: inferDocumentIcon(file.name),
    fileName,
    mimeType: inferMimeType(file.name),
    uploadedBy,
    notes,
  };

  await db.insert(documentsTable).values({
    id: nextDocument.id,
    account_name: nextDocument.accountName,
    specifier: nextDocument.specifier,
    sku: nextDocument.sku,
    date: nextDocument.date,
    status: nextDocument.status,
    icon: nextDocument.icon,
    file_name: nextDocument.fileName ?? null,
    mime_type: nextDocument.mimeType ?? null,
    uploaded_by: nextDocument.uploadedBy ?? null,
    notes: nextDocument.notes ?? null,
  });

  return nextDocument;
}

export async function updateDocumentInStore(id: string, updates: Partial<Pick<Document, 'accountName' | 'specifier' | 'sku' | 'status' | 'notes'>>) {
  const dbUpdates: Record<string, unknown> = {};
  if (updates.accountName !== undefined) dbUpdates.account_name = updates.accountName;
  if (updates.specifier !== undefined) dbUpdates.specifier = updates.specifier;
  if (updates.sku !== undefined) dbUpdates.sku = updates.sku;
  if (updates.status !== undefined) dbUpdates.status = updates.status;
  if (updates.notes !== undefined) dbUpdates.notes = updates.notes;

  if (Object.keys(dbUpdates).length === 0) {
    return getDocumentById(id);
  }

  const [updated] = await db
    .update(documentsTable)
    .set(dbUpdates as any)
    .where(eq(documentsTable.id, id))
    .returning();

  return updated ? toDocument(updated) : null;
}

export async function getDocumentById(id: string) {
  const [row] = await db.select().from(documentsTable).where(eq(documentsTable.id, id));
  return row ? toDocument(row) : null;
}

export async function getDocumentDownload(id: string) {
  const document = await getDocumentById(id);
  if (!document) return null;
  const filePath = document.fileName ? path.join(filesDir, document.fileName) : null;
  return { document, filePath };
}

export async function createFallbackDownload(document: Document) {
  const content = [
    `Document: ${document.accountName}`,
    `Title: ${document.specifier}`,
    `SKU: ${document.sku}`,
    `Status: ${document.status}`,
    `Updated: ${document.date}`,
    '',
    'This is a generated fallback download for the seeded document record.',
  ].join('\n');

  return Buffer.from(content, 'utf8');
}

export { docsDir, filesDir };
