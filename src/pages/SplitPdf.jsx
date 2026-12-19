import { useState } from 'react';
import { Download, FileText, Layers3, Scissors } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import FileDropzone from '@/components/FileDropzone';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { downloadBlob } from '@/lib/pdfUtils';

function parseRanges(text, total) {
  const result = [];
  text.split(',').forEach((part) => {
    const t = part.trim();
    if (!t) return;
    if (t.includes('-')) {
      let [a, b] = t.split('-').map((n) => parseInt(n.trim(), 10));
      if (isNaN(a)) return;
      if (isNaN(b)) b = a;
      for (let i = a; i <= b; i++) if (i >= 1 && i <= total) result.push(i);
    } else {
      const n = parseInt(t, 10);
      if (!isNaN(n) && n >= 1 && n <= total) result.push(n);
    }
  });
  return result;
}

export default function SplitPdf() {
  const [file, setFile] = useState(null);
  const [bytes, setBytes] = useState(null);
  const [total, setTotal] = useState(0);
  const [mode, setMode] = useState('ranges');
  const [rangeText, setRangeText] = useState('1');
  const [busy, setBusy] = useState(false);

  const onFiles = async ([f]) => {
    setFile(f);
    const buf = await f.arrayBuffer();
    setBytes(new Uint8Array(buf));
    const doc = await PDFDocument.load(buf);
    setTotal(doc.getPageCount());
    setRangeText(`1-${doc.getPageCount()}`);
  };

  const reset = () => { setFile(null); setBytes(null); setTotal(0); };

  const run = async () => {
    setBusy(true);
    try {
      const src = await PDFDocument.load(bytes.slice(0));
      const groups = [];
      if (mode === 'ranges') {
        const pages = parseRanges(rangeText, total);
        if (!pages.length) return;
        groups.push([...new Set(pages)]);
      } else {
        for (let i = 1; i <= total; i++) groups.push([i]);
      }

      const results = [];
      for (const group of groups) {
        const out = await PDFDocument.create();
        const copied = await out.copyPages(src, group.map((p) => p - 1));
        copied.forEach((p) => out.addPage(p));
        const data = await out.save();
        results.push({ name: group.length === 1 ? `page-${group[0]}.pdf` : `pages-${group[0]}-${group[group.length - 1]}.pdf`, data });
      }

      if (results.length === 1) {
        downloadBlob(results[0].data, results[0].name);
      } else {
        const zip = new JSZip();
        results.forEach((r) => zip.file(r.name, r.data));
        const blob = await zip.generateAsync({ type: 'arraybuffer' });
        downloadBlob(new Uint8Array(blob), `${file.name.replace(/\.pdf$/i, '')}-split.zip`, 'application/zip');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold">Split PDF</h1>
        <p className="text-sm text-muted-foreground">Extract pages or split into individual files.</p>
      </div>

      {!file ? (
        <FileDropzone onFiles={onFiles} label="Drop a PDF here or click to upload" />
      ) : (
        <div className="space-y-6">
          <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
            <FileText className="h-8 w-8 text-primary" />
            <div className="flex-1 min-w-0">
              <p className="truncate text-sm font-medium">{file.name}</p>
              <p className="text-xs text-muted-foreground">{total} pages</p>
            </div>
            <Button variant="ghost" size="sm" onClick={reset}>Change</Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              onClick={() => setMode('ranges')}
              className={`rounded-lg border p-4 text-left ${mode === 'ranges' ? 'border-primary bg-primary/5' : 'border-border'}`}
            >
              <Layers3 className="h-5 w-5 text-primary" />
              <h3 className="mt-2 font-semibold text-sm">Extract pages</h3>
              <p className="text-xs text-muted-foreground">e.g. 1-3, 5, 8-10</p>
            </button>
            <button
              onClick={() => setMode('each')}
              className={`rounded-lg border p-4 text-left ${mode === 'each' ? 'border-primary bg-primary/5' : 'border-border'}`}
            >
              <Scissors className="h-5 w-5 text-primary" />
              <h3 className="mt-2 font-semibold text-sm">Split every page</h3>
              <p className="text-xs text-muted-foreground">One file per page (zip)</p>
            </button>
          </div>

          {mode === 'ranges' && (
            <div>
              <label className="text-sm font-medium">Page ranges</label>
              <Input value={rangeText} onChange={(e) => setRangeText(e.target.value)} placeholder="1-3, 5, 8-10" className="mt-1.5" />
            </div>
          )}

          <div className="flex justify-end">
            <Button onClick={run} disabled={busy}>
              <Download className="h-4 w-4 mr-2" />
              {busy ? 'Splitting…' : mode === 'each' ? 'Split & download (zip)' : 'Extract & download'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}