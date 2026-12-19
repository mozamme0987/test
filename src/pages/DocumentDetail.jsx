import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Download, FilePen, PenLine, Loader2, FileQuestion } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageViewer from '@/components/document/PageViewer';
import StatusBadge from '@/components/document/StatusBadge';
import { Button } from '@/components/ui/button';
import { downloadBlob } from '@/lib/pdfUtils';
import { formatBytes, formatPages, loadDocumentBytes, logActivity } from '@/lib/documentLibrary';

export default function DocumentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doc, setDoc] = useState(null);
  const [bytes, setBytes] = useState(null);
  const [state, setState] = useState('loading');

  useEffect(() => {
    let cancelled = false;
    setState('loading');

    (async () => {
      try {
        const record = await base44.entities.PdfDocument.get(id);
        if (cancelled) return;
        setDoc(record);

        const data = await loadDocumentBytes(record);
        if (cancelled) return;
        setBytes(data);
        setState('ready');
        logActivity(record, 'viewed').catch(() => {});
      } catch {
        if (!cancelled) setState('missing');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (state !== 'missing') return;
    const meta = document.createElement('meta');
    meta.name = 'prerender-status-code';
    meta.content = '404';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [state]);

  const toFile = () => new File([bytes], `${doc.title}.pdf`, { type: 'application/pdf' });

  const openEditor = (target) => {
    navigate(target === 'edit' ? '/edit' : '/sign', {
      state: { droppedFile: toFile(), documentId: doc.id },
    });
  };

  const handleDownload = () => {
    downloadBlob(bytes, `${doc.title}.pdf`);
    logActivity(doc, 'downloaded').catch(() => {});
  };

  if (state === 'loading') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (state === 'missing') {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <FileQuestion className="h-7 w-7" />
        </span>
        <h1 className="mt-5 font-display text-2xl font-semibold">Document not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          It may have been deleted, or it belongs to another account.
        </p>
        <Button asChild className="mt-6">
          <Link to="/">Back to dashboard</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-8 sm:px-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Dashboard
      </Link>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="break-words font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              {doc.title}
            </h1>
            <StatusBadge status={doc.status} />
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {formatPages(doc.page_count)} · {formatBytes(doc.file_size)} · stored privately
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={handleDownload}>
            <Download className="mr-2 h-4 w-4" /> Download
          </Button>
          <Button variant="outline" onClick={() => openEditor('edit')}>
            <FilePen className="mr-2 h-4 w-4" /> Edit
          </Button>
          <Button onClick={() => openEditor('sign')}>
            <PenLine className="mr-2 h-4 w-4" /> Sign
          </Button>
        </div>
      </div>

      <div className="mt-6">
        <PageViewer bytes={bytes} pageCount={doc.page_count} />
      </div>
    </div>
  );
}