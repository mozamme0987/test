import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Download, ChevronLeft, ChevronRight, FileText, MousePointerClick } from 'lucide-react';
import { PDFDocument, rgb } from 'pdf-lib';
import FileDropzone from '@/components/FileDropzone';
import PdfPageView from '@/components/PdfPageView';
import SignaturePad from '@/components/SignaturePad';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { downloadBlob, fileToBytes } from '@/lib/pdfUtils';
import { savePdfVersion } from '@/lib/documentLibrary';

export default function SignPdf() {
  const location = useLocation();
  const navigate = useNavigate();
  const [documentId, setDocumentId] = useState(location.state?.documentId);
  const loadedInitial = useRef(false);
  const [file, setFile] = useState(null);
  const [bytes, setBytes] = useState(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [sigData, setSigData] = useState(null);
  const [place, setPlace] = useState(null);
  const [size, setSize] = useState(25);
  const [busy, setBusy] = useState(false);

  const onFiles = async ([f]) => {
    setFile(f);
    const b = await fileToBytes(f);
    setBytes(b);
    const doc = await PDFDocument.load(b.slice(0));
    setTotal(doc.getPageCount());
    setPage(1);
    setPlace(null);
  };

  useEffect(() => {
    if (loadedInitial.current) return;
    loadedInitial.current = true;
    const f = location.state?.droppedFile;
    if (f) onFiles([f]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reset = () => { setFile(null); setBytes(null); setPlace(null); setDocumentId(null); };

  const handlePlace = ({ xFrac, yFrac }) => {
    if (!sigData) return;
    setPlace({ xFrac, yFrac });
  };

  const download = async () => {
    if (!place || !sigData) return;
    setBusy(true);
    try {
      const doc = await PDFDocument.load(bytes.slice(0));
      const pages = doc.getPages();
      const target = pages[page - 1];
      const png = await doc.embedPng(sigData);
      const pageW = target.getWidth();
      const pageH = target.getHeight();
      const w = (size / 100) * pageW;
      const h = (w * png.height) / png.width;
      const x = place.xFrac * pageW;
      const y = pageH - place.yFrac * pageH - h;
      target.drawImage(png, { x, y, width: w, height: h });
      const out = await doc.save();
      downloadBlob(out, file.name.replace(/\.pdf$/i, '') + '-signed.pdf');
      if (documentId) {
        await savePdfVersion(documentId, out, { action: 'signed', pageCount: doc.getPageCount() });
        navigate(`/document/${documentId}`);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold">Sign PDF</h1>
        <p className="text-sm text-muted-foreground">Draw your signature, click on the page to place it, then download.</p>
      </div>

      {!file ? (
        <FileDropzone onFiles={onFiles} label="Drop a PDF here or click to upload" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium">Page {page} of {total}</span>
              <div className="flex gap-1">
                <Button variant="outline" size="icon" disabled={page <= 1} onClick={() => { setPage((p) => p - 1); setPlace(null); }}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" disabled={page >= total} onClick={() => { setPage((p) => p + 1); setPlace(null); }}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="flex justify-center rounded-xl bg-muted/40 p-4 overflow-auto">
              <PdfPageView bytes={bytes} pageNumber={page} onClick={handlePlace}>
                {place && sigData && (
                  <img
                    src={sigData}
                    alt="signature preview"
                    style={{
                      position: 'absolute',
                      left: `${place.xFrac * 100}%`,
                      top: `${place.yFrac * 100}%`,
                      width: `${size}%`,
                      transform: 'translate(-50%, -50%)',
                      pointerEvents: 'none',
                      opacity: 0.85,
                    }}
                  />
                )}
              </PdfPageView>
            </div>
            {!sigData && <p className="mt-3 text-center text-xs text-muted-foreground">Draw a signature first, then click on the page to place it.</p>}
            {sigData && !place && <p className="mt-3 text-center text-xs text-muted-foreground flex items-center justify-center gap-1"><MousePointerClick className="h-3.5 w-3.5" /> Click on the page to place your signature.</p>}
          </div>

          <div className="space-y-5">
            <div className="rounded-xl border border-border bg-card p-4">
              <h3 className="mb-3 text-sm font-semibold">Your signature</h3>
              <SignaturePad onChange={setSigData} />
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
              <h3 className="mb-3 text-sm font-semibold">Signature size</h3>
              <Slider value={[size]} onValueChange={(v) => setSize(v[0])} min={10} max={50} />
              <p className="mt-2 text-xs text-muted-foreground">{size}% of page width</p>
            </div>

            <Button onClick={download} disabled={busy || !place || !sigData} className="w-full">
              <Download className="h-4 w-4 mr-2" />
              {busy ? 'Saving…' : 'Download signed PDF'}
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