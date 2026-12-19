import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadCloud, Eye, FilePen, PenLine, Loader2, RotateCcw, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import PdfPageView from '@/components/PdfPageView';
import { fileToBytes } from '@/lib/pdfUtils';
import { MAX_PDF_BYTES, formatBytes, formatPages, uploadPdfToLibrary } from '@/lib/documentLibrary';
import { cn } from '@/lib/utils';

export default function UploadPanel({ onUploaded }) {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [session, setSession] = useState(null);

  const pick = async (fileList) => {
    const file = Array.from(fileList || []).find(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );
    if (!file) {
      setError('Please choose a PDF file.');
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setError(`That file is ${formatBytes(file.size)}. The limit is 10 MB.`);
      return;
    }

    setError('');
    setBusy(true);
    try {
      const bytes = await fileToBytes(file);
      const doc = await uploadPdfToLibrary(file);
      setSession({ doc, file, bytes });
      onUploaded?.();
    } catch (e) {
      setError(e.message || 'Upload failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const open = (action) => {
    if (!session) return;
    if (action === 'view') {
      navigate(`/document/${session.doc.id}`);
      return;
    }
    navigate(action === 'edit' ? '/edit' : '/sign', {
      state: { droppedFile: session.file, documentId: session.doc.id },
    });
  };

  if (session) {
    return (
      <div className="rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-6">
        <div className="grid items-start gap-6 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)]">
          <div className="flex max-h-[420px] justify-center overflow-auto rounded-2xl bg-muted/50 p-3">
            <PdfPageView bytes={session.bytes} pageNumber={1} scale={1.1} />
          </div>

          <div className="md:py-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
              <Check className="h-3.5 w-3.5" /> Uploaded
            </span>
            <h2 className="mt-3 break-words font-heading text-xl font-semibold">{session.doc.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {formatBytes(session.doc.file_size)} · {formatPages(session.doc.page_count)} · stored privately
            </p>

            <div className="mt-6 space-y-2">
              <Button className="w-full" onClick={() => open('view')}>
                <Eye className="mr-2 h-4 w-4" /> View
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" onClick={() => open('edit')}>
                  <FilePen className="mr-2 h-4 w-4" /> Edit
                </Button>
                <Button variant="outline" onClick={() => open('sign')}>
                  <PenLine className="mr-2 h-4 w-4" /> Sign
                </Button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setSession(null);
                setError('');
              }}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Upload a different file
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        pick(e.dataTransfer.files);
      }}
      className={cn(
        'rounded-3xl border border-dashed bg-card/70 p-8 text-center transition-colors sm:p-12',
        dragging ? 'border-primary bg-primary/5' : 'border-border'
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(e) => {
          pick(e.target.files);
          e.target.value = '';
        }}
      />

      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/70 text-primary-foreground shadow-lg shadow-primary/25">
        {busy ? <Loader2 className="h-7 w-7 animate-spin" /> : <UploadCloud className="h-7 w-7" />}
      </div>
      <h2 className="mt-5 font-heading text-xl font-semibold">Upload a PDF</h2>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
        Drag and drop your file here, or browse. PDF only, up to 10 MB.
      </p>
      <Button className="mt-5" onClick={() => inputRef.current?.click()} disabled={busy}>
        {busy ? 'Uploading…' : 'Choose file'}
      </Button>
      {error && <p className="mt-4 text-sm font-medium text-destructive">{error}</p>}
    </div>
  );
}