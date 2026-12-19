import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import PdfPageView from '@/components/PdfPageView';

export default function PageViewer({ bytes, pageCount = 1 }) {
  const [page, setPage] = useState(1);
  const total = pageCount || 1;

  return (
    <div className="rounded-3xl border border-border bg-muted/40 p-3 sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-medium text-muted-foreground">
          Page {page} of {total}
        </span>
        <div className="flex gap-1.5">
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            disabled={page >= total}
            onClick={() => setPage((p) => Math.min(total, p + 1))}
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="flex justify-center overflow-auto">
        <PdfPageView bytes={bytes} pageNumber={page} scale={1.3} />
      </div>
    </div>
  );
}