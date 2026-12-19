import { useEffect, useRef, useState } from 'react';
import { pdfjsLib } from '@/lib/pdfUtils';

export default function PdfPageView({ bytes, pageNumber, scale = 1.4, className, onReady, onClick, children }) {
  const canvasRef = useRef(null);
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!bytes) return;
    setLoading(true);
    setError(false);
    setDoc(null);
    const data = new Uint8Array(bytes.slice(0));
    pdfjsLib.getDocument({ data }).promise.then((d) => {
      if (!cancelled) { setDoc(d); setLoading(false); }
    }).catch(() => { if (!cancelled) { setError(true); setLoading(false); } });
    return () => { cancelled = true; };
  }, [bytes]);

  useEffect(() => {
    let cancelled = false;
    if (!doc) return;
    setError(false);
    (async () => {
      try {
        const page = await doc.getPage(pageNumber);
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: ctx, viewport }).promise;
        if (!cancelled && onReady) onReady({ widthPts: viewport.width / scale, heightPts: viewport.height / scale });
      } catch (e) {
        if (!cancelled) { setError(true); setLoading(false); }
      }
    })();
    return () => { cancelled = true; };
  }, [doc, pageNumber, scale]);

  const handleClick = (e) => {
    if (!onClick) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const xFrac = (e.clientX - rect.left) / rect.width;
    const yFrac = (e.clientY - rect.top) / rect.height;
    onClick({ xFrac, yFrac });
  };

  return (
    <div className={className} style={{ position: 'relative', display: 'inline-block', maxWidth: '100%' }}>
      {loading && <div className="text-muted-foreground text-sm py-12">Loading page…</div>}
      {error && !loading && (
        <div className="text-destructive text-sm py-12 text-center">
          Could not render this page. The file may be corrupted or password-protected.
        </div>
      )}
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        style={{ maxWidth: '100%', height: 'auto', display: loading ? 'none' : 'block', borderRadius: 4, boxShadow: '0 1px 4px rgba(0,0,0,0.12)' }}
      />
      {!loading && children}
    </div>
  );
}