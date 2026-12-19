import { useCallback, useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import StatCards from '@/components/dashboard/StatCards';
import UploadPanel from '@/components/dashboard/UploadPanel';
import DocumentCard from '@/components/dashboard/DocumentCard';
import HistoryTimeline from '@/components/dashboard/HistoryTimeline';

export default function Home() {
  const { user } = useAuth();
  const [docs, setDocs] = useState([]);
  const [activities, setActivities] = useState([]);
  const [counts, setCounts] = useState({ total: 0, edited: 0, signed: 0 });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [docPage, activityPage, total, edited, signed] = await Promise.all([
      base44.entities.PdfDocument.list({ sort: '-created_date', limit: 12 }),
      base44.entities.PdfActivity.list({ sort: '-created_date', limit: 8 }),
      base44.entities.PdfDocument.count(),
      base44.entities.PdfDocument.count({ status: 'edited' }),
      base44.entities.PdfDocument.count({ status: 'signed' }),
    ]);
    setDocs(docPage.items);
    setActivities(activityPage.items);
    setCounts({ total, edited, signed });
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const firstName = user?.full_name ? user.full_name.split(' ')[0] : '';

  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-accent/70 to-transparent" />

      <div className="relative mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6 sm:pt-12">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Dashboard</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Welcome back{firstName ? `, ${firstName}` : ''}
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground sm:text-base">
            Upload a PDF to preview it, then view, edit or sign it. Every file in your library is private to your
            account.
          </p>
        </header>

        <div className="mt-8">
          <StatCards counts={counts} loading={loading} />
        </div>

        <div className="mt-5">
          <UploadPanel onUploaded={load} />
        </div>

        <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section>
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-semibold">Your documents</h2>
              <span className="text-xs font-medium text-muted-foreground">{counts.total} total</span>
            </div>

            {loading ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {[0, 1].map((i) => (
                  <div key={i} className="h-[124px] animate-pulse rounded-2xl border border-border bg-card" />
                ))}
              </div>
            ) : docs.length === 0 ? (
              <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <FileText className="h-6 w-6" />
                </span>
                <p className="mt-4 font-medium">No documents yet</p>
                <p className="mt-1 max-w-xs text-sm text-muted-foreground">
                  Upload your first PDF above and it will appear here with its full history.
                </p>
              </div>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {docs.map((doc) => (
                  <DocumentCard key={doc.id} doc={doc} onChanged={load} />
                ))}
              </div>
            )}
          </section>

          <HistoryTimeline activities={activities} loading={loading} />
        </div>
      </div>
    </div>
  );
}