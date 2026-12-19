import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, FilePen, PenLine, FileText, Trash2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import StatusBadge from '@/components/document/StatusBadge';
import { base44 } from '@/api/base44Client';
import { formatBytes, formatPages, loadDocumentBytes } from '@/lib/documentLibrary';

export default function DocumentCard({ doc, onChanged }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const openIn = async (target) => {
    if (target === 'view') {
      navigate(`/document/${doc.id}`);
      return;
    }
    setBusy(true);
    try {
      const bytes = await loadDocumentBytes(doc);
      const file = new File([bytes], `${doc.title}.pdf`, { type: 'application/pdf' });
      navigate(target === 'edit' ? '/edit' : '/sign', {
        state: { droppedFile: file, documentId: doc.id },
      });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    await base44.entities.PdfActivity.deleteMany({ document_id: doc.id });
    await base44.entities.PdfDocument.delete(doc.id);
    onChanged?.();
  };

  return (
    <div className="group rounded-2xl border border-border bg-card p-4 transition-shadow hover:shadow-md">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <FileText className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium leading-tight" title={doc.title}>
            {doc.title}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {formatPages(doc.page_count)} · {formatBytes(doc.file_size)}
          </p>
        </div>
        <StatusBadge status={doc.status} />
      </div>

      <div className="mt-4 flex items-center gap-1.5">
        <Button size="sm" variant="secondary" className="flex-1" onClick={() => openIn('view')}>
          <Eye className="mr-1.5 h-3.5 w-3.5" /> View
        </Button>
        <Button size="sm" variant="outline" onClick={() => openIn('edit')} disabled={busy} aria-label="Edit document">
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FilePen className="h-3.5 w-3.5" />}
        </Button>
        <Button size="sm" variant="outline" onClick={() => openIn('sign')} disabled={busy} aria-label="Sign document">
          <PenLine className="h-3.5 w-3.5" />
        </Button>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              size="sm"
              variant="ghost"
              className="text-muted-foreground hover:text-destructive"
              aria-label="Delete document"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this document?</AlertDialogTitle>
              <AlertDialogDescription>
                “{doc.title}” and its history will be removed from your library. This cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep it</AlertDialogCancel>
              <AlertDialogAction onClick={remove}>Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}