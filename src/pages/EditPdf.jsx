import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Download, ChevronLeft, ChevronRight, Type, Image as ImageIcon, Trash2, FileText } from 'lucide-react';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import FileDropzone from '@/components/FileDropzone';
import PdfPageView from '@/components/PdfPageView';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { downloadBlob, fileToBytes } from '@/lib/pdfUtils';
import { savePdfVersion } from '@/lib/documentLibrary';

function hexToRgb(hex) {
  const m = hex.replace('#', '');
  const n = parseInt(m, 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

let idSeq = 1;

export default function EditPdf() {
  const [file, setFile] = useState(null);
  const [bytes, setBytes] = useState(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [items, setItems] = useState([]);
  const [mode, setMode] = useState('none');
  const [text, setText] = useState('');
  const [fontSize, setFontSize] = useState(18);
  const [color, setColor] = useState('#e5484d');
  const [imgData, setImgData] = useState(null);
  const [imgWidth, setImgWidth] = useState(30);
  const [busy, setBusy] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const [documentId, setDocumentId] = useState(location.state?.documentId);
  const loadedInitial = useRef(false);

  const onFiles = async ([f]) => {
    setFile(f);
    const b = await fileToBytes(f);
    setBytes(b);
    const doc = await PDFDocument.load(b.slice(0));
    setTotal(doc.getPageCount());
    setPage(1);
    setItems([]);
  };

  useEffect(() => {
    if (loadedInitial.current) return;
    loadedInitial.current = true;
    const f = location.state?.droppedFile;
    if (f) onFiles([f]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reset = () => { setFile(null); setBytes(null); setItems([]); setDocumentId(null); };

  const onImageUpload = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setImgData(reader.result);
    reader.readAsDataURL(f);
    e.target.value = '';
  };

  const handlePlace = ({ xFrac, yFrac }) => {
    if (mode === 'text' && text.trim()) {
      setItems((prev) => [...prev, { id: idSeq++, type: 'text', page, xFrac, yFrac, content: text, fontSize, color }]);
    } else if (mode === 'image' && imgData) {
      setItems((prev) => [...prev, { id: idSeq++, type: 'image', page, xFrac, yFrac, dataUrl: imgData, widthFrac: imgWidth }]);
    }
  };

  const removeItem = (id) => setItems((prev) => prev.filter((i) => i.id !== id));

  const download = async () => {
    setBusy(true);
    try {
      const doc = await PDFDocument.load(bytes.slice(0));
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const pages = doc.getPages();
      for (const it of items) {
        const target = pages[it.page - 1];
        if (!target) continue;
        const pw = target.getWidth();
        const ph = target.getHeight();
        const x = it.xFrac * pw;
        const y = ph - it.yFrac * ph;
        if (it.type === 'text') {
          target.drawText(it.content, {
            x,
            y: y - it.fontSize,
            size: it.fontSize,
            font,
            color: hexToRgb(it.color),
          });
        } else {
          const isPng = it.dataUrl.startsWith('data:image/png');
          const img = isPng ? await doc.embedPng(it.dataUrl) : await doc.embedJpg(it.dataUrl);
          const w = (it.widthFrac / 100) * pw;
          const h = (w * img.height) / img.width;
          target.drawImage(img, { x: x - w / 2, y: y - h / 2, width: w, height: h });
        }
      }
      const out = await doc.save();
      downloadBlob(out, file.name.replace(/\.pdf$/i, '') + '-edited.pdf');
      if (documentId) {
        await savePdfVersion(documentId, out, { action: 'edited', pageCount: doc.getPageCount() });
        navigate(`/document/${documentId}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const pageItems = items.filter((i) => i.page === page);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold">Edit PDF</h1>
        <p className="text-sm text-muted-foreground">Add text and images on top of your pages. Pick a tool, then click on the page to place it.</p>
      </div>

      {!file ? (
        <FileDropzone onFiles={onFiles} label="Drop a PDF here or click to upload" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium">Page {page} of {total}</span>
              <div className="flex gap-1">
                <Button variant="outline" size="icon" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" disabled={page >= total} onClick={() => setPage((p) => p + 1)}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="flex justify-center rounded-xl bg-muted/40 p-4 overflow-auto">
              <PdfPageView bytes={bytes} pageNumber={page} onClick={handlePlace}>
                {pageItems.map((it) =>
                  it.type === 'text' ? (
                    <span
                      key={it.id}
                      style={{
                        position: 'absolute',
                        left: `${it.xFrac * 100}%`,
                        top: `${it.yFrac * 100}%`,
                        transform: 'translate(-50%, -100%)',
                        fontSize: `${it.fontSize * 1.4}px`,
                        color: it.color,
                        whiteSpace: 'nowrap',
                        pointerEvents: 'none',
                        fontFamily: 'Helvetica, Arial, sans-serif',
                      }}
                    >
                      {it.content}
                    </span>
                  ) : (
                    <img
                      key={it.id}
                      src={it.dataUrl}
                      alt="overlay"
                      style={{
                        position: 'absolute',
                        left: `${it.xFrac * 100}%`,
                        top: `${it.yFrac * 100}%`,
                        width: `${it.widthFrac}%`,
                        transform: 'translate(-50%, -50%)',
                        pointerEvents: 'none',
                      }}
                    />
                  )
                )}
              </PdfPageView>
            </div>
            {mode !== 'none' && <p className="mt-3 text-center text-xs text-muted-foreground">Click on the page to place your {mode}.</p>}
          </div>

          <div className="space-y-5">
            <div className="rounded-xl border border-border bg-card p-4 space-y-3">
              <h3 className="text-sm font-semibold">Add text</h3>
              <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your text" />
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground w-12">Size</span>
                <Slider value={[fontSize]} onValueChange={(v) => setFontSize(v[0])} min={8} max={72} className="flex-1" />
                <span className="text-xs w-8 text-right">{fontSize}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground w-12">Color</span>
                <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-8 w-12 rounded border border-border" />
              </div>
              <Button
                variant={mode === 'text' ? 'default' : 'outline'}
                className="w-full"
                onClick={() => setMode(mode === 'text' ? 'none' : 'text')}
                disabled={!text.trim()}
              >
                <Type className="h-4 w-4 mr-2" /> {mode === 'text' ? 'Click page to place' : 'Place text'}
              </Button>
              {!text.trim() && <p className="text-xs text-muted-foreground">Type text above to enable placing.</p>}
            </div>

            <div className="rounded-xl border border-border bg-card p-4 space-y-3">
              <h3 className="text-sm font-semibold">Add image</h3>
              <label className="flex items-center justify-center gap-2 rounded-md border border-dashed border-border py-3 cursor-pointer hover:bg-muted/50 text-sm">
                <ImageIcon className="h-4 w-4" /> {imgData ? 'Image loaded' : 'Upload image'}
                <input type="file" accept="image/png,image/jpeg" className="hidden" onChange={onImageUpload} />
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground w-12">Width</span>
                <Slider value={[imgWidth]} onValueChange={(v) => setImgWidth(v[0])} min={10} max={80} className="flex-1" />
                <span className="text-xs w-8 text-right">{imgWidth}%</span>
              </div>
              <Button
                variant={mode === 'image' ? 'default' : 'outline'}
                className="w-full"
                onClick={() => setMode(mode === 'image' ? 'none' : 'image')}
                disabled={!imgData}
              >
                <ImageIcon className="h-4 w-4 mr-2" /> {mode === 'image' ? 'Click page to place' : 'Place image'}
              </Button>
              {!imgData && <p className="text-xs text-muted-foreground">Upload an image above to enable placing.</p>}
            </div>

            {items.length > 0 && (
              <div className="rounded-xl border border-border bg-card p-4">
                <h3 className="mb-2 text-sm font-semibold">Annotations ({items.length})</h3>
                <ul className="space-y-1.5 max-h-40 overflow-auto">
                  {items.map((it) => (
                    <li key={it.id} className="flex items-center gap-2 text-xs">
                      <span className="flex-1 truncate">
                        {it.type === 'text' ? <Type className="inline h-3 w-3 mr-1" /> : <ImageIcon className="inline h-3 w-3 mr-1" />}
                        {it.type === 'text' ? it.content : 'Image'} · p{it.page}
                      </span>
                      <button onClick={() => removeItem(it.id)} className="text-muted-foreground hover:text-destructive">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <Button onClick={download} disabled={busy || items.length === 0} className="w-full">
              <Download className="h-4 w-4 mr-2" />
              {busy ? 'Saving…' : 'Download edited PDF'}
            </Button>
            <Button variant="ghost" onClick={reset} className="w-full">
              <FileText className="h-4 w-4 mr-2" /> Choose different file
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}