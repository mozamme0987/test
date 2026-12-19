import { useState } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { GripVertical, Trash2, Download, FileText } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import FileDropzone from '@/components/FileDropzone';
import { Button } from '@/components/ui/button';
import { downloadBlob } from '@/lib/pdfUtils';

export default function MergePdf() {
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [counts, setCounts] = useState({});

  const addFiles = (incoming) => {
    setFiles((prev) => [...prev, ...incoming]);
    incoming.forEach(async (f) => {
      const buf = await f.arrayBuffer();
      const doc = await PDFDocument.load(buf);
      setCounts((c) => ({ ...c, [f.name + f.size]: doc.getPageCount() }));
    });
  };

  const remove = (i) => setFiles((prev) => prev.filter((_, idx) => idx !== i));

  const onDragEnd = (r) => {
    if (!r.destination) return;
    setFiles((prev) => {
      const next = [...prev];
      const [m] = next.splice(r.source.index, 1);
      next.splice(r.destination.index, 0, m);
      return next;
    });
  };

  const merge = async () => {
    setBusy(true);
    try {
      const out = await PDFDocument.create();
      for (const f of files) {
        const buf = await f.arrayBuffer();
        const src = await PDFDocument.load(buf);
        const pages = await out.copyPages(src, src.getPageIndices());
        pages.forEach((p) => out.addPage(p));
      }
      const bytes = await out.save();
      downloadBlob(bytes, 'merged.pdf');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold">Merge PDF</h1>
        <p className="text-sm text-muted-foreground">Combine multiple PDFs into one. Drag to reorder.</p>
      </div>

      <FileDropzone onFiles={addFiles} multiple label="Drop PDFs here or click to upload" />

      {files.length > 0 && (
        <div className="mt-6">
          <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="files">
              {(provided) => (
                <ul ref={provided.innerRef} {...provided.droppableProps} className="space-y-2">
                  {files.map((f, i) => (
                    <Draggable key={f.name + f.size + i} draggableId={f.name + f.size + i} index={i}>
                      {(p) => (
                        <li
                          ref={p.innerRef}
                          {...p.draggableProps}
                          {...p.dragHandleProps}
                          className="flex items-center gap-3 rounded-lg border border-border bg-card p-3"
                        >
                          <GripVertical className="h-5 w-5 text-muted-foreground" />
                          <FileText className="h-5 w-5 text-primary" />
                          <span className="flex-1 truncate text-sm font-medium">{f.name}</span>
                          <span className="text-xs text-muted-foreground">{counts[f.name + f.size] ?? '…'} pages</span>
                          <button onClick={() => remove(i)} className="text-muted-foreground hover:text-destructive">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </li>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </ul>
              )}
            </Droppable>
          </DragDropContext>

          <div className="mt-6 flex justify-end">
            <Button onClick={merge} disabled={busy || files.length < 2}>
              <Download className="h-4 w-4 mr-2" />
              {busy ? 'Merging…' : `Merge ${files.length} files`}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}