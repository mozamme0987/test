import { base44 } from '@/api/base44Client';
import { fileToBytes, getPageCount } from '@/lib/pdfUtils';

export const MAX_PDF_BYTES = 10 * 1024 * 1024;

export function formatBytes(bytes) {
  if (typeof bytes !== 'number' || Number.isNaN(bytes)) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatPages(count) {
  if (!count) return '—';
  return `${count} page${count === 1 ? '' : 's'}`;
}

export async function logActivity(record, action, detail) {
  return base44.entities.PdfActivity.create({
    document_id: record.id,
    document_title: record.title,
    action,
    detail: detail || '',
  });
}

export async function uploadPdfToLibrary(file) {
  const bytes = await fileToBytes(file);
  let pageCount = 0;
  try {
    pageCount = await getPageCount(bytes);
  } catch {
    pageCount = 0;
  }

  const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
  const doc = await base44.entities.PdfDocument.create({
    title: file.name.replace(/\.pdf$/i, '') || 'Untitled document',
    file_uri,
    file_size: file.size,
    page_count: pageCount,
    status: 'draft',
  });

  await logActivity(doc, 'uploaded', `${formatBytes(file.size)} · ${formatPages(pageCount)}`);
  return doc;
}

export async function loadDocumentBytes(doc) {
  const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: doc.file_uri });
  const res = await fetch(signed_url);
  if (!res.ok) throw new Error('This file could not be opened.');
  return new Uint8Array(await res.arrayBuffer());
}

export async function savePdfVersion(documentId, bytes, { action = 'edited', pageCount } = {}) {
  const doc = await base44.entities.PdfDocument.get(documentId);
  const file = new File([bytes], `${doc.title || 'document'}.pdf`, { type: 'application/pdf' });
  const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });

  const updated = await base44.entities.PdfDocument.update(documentId, {
    file_uri,
    file_size: bytes.length,
    page_count: pageCount || doc.page_count || 0,
    status: action === 'signed' ? 'signed' : 'edited',
  });

  await logActivity(updated, action, formatBytes(bytes.length));
  return updated;
}