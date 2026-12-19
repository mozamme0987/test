import { formatDistanceToNow } from 'date-fns';
import { UploadCloud, Eye, FilePen, PenLine, Download, Trash2, History } from 'lucide-react';

const meta = {
  uploaded: { icon: UploadCloud, label: 'Uploaded', tone: 'bg-primary/10 text-primary' },
  viewed: { icon: Eye, label: 'Viewed', tone: 'bg-muted text-muted-foreground' },
  edited: { icon: FilePen, label: 'Edited', tone: 'bg-accent text-accent-foreground' },
  signed: { icon: PenLine, label: 'Signed', tone: 'bg-success/10 text-success' },
  downloaded: { icon: Download, label: 'Downloaded', tone: 'bg-muted text-muted-foreground' },
  deleted: { icon: Trash2, label: 'Deleted', tone: 'bg-destructive/10 text-destructive' },
};

function timeAgo(date) {
  if (!date) return '';
  try {
    return formatDistanceToNow(new Date(date), { addSuffix: true });
  } catch {
    return '';
  }
}

export default function HistoryTimeline({ activities = [], loading }) {
  return (
    <section className="lg:sticky lg:top-24">
      <div className="flex items-center gap-2">
        <History className="h-4 w-4 text-primary" />
        <h2 className="font-heading text-lg font-semibold">File history</h2>
      </div>

      <div className="mt-4 rounded-2xl border border-border bg-card p-2 shadow-sm">
        {loading ? (
          <div className="space-y-2 p-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="h-8 w-8 animate-pulse rounded-lg bg-muted" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-3/4 animate-pulse rounded bg-muted" />
                  <div className="h-2.5 w-1/2 animate-pulse rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : activities.length === 0 ? (
          <p className="px-3 py-8 text-center text-sm text-muted-foreground">
            Nothing yet. Upload a PDF and your activity will show up here.
          </p>
        ) : (
          <ul className="divide-y divide-border/70">
            {activities.map((a) => {
              const item = meta[a.action] || meta.viewed;
              const Icon = item.icon;
              return (
                <li key={a.id} className="flex items-start gap-3 px-2 py-3">
                  <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.tone}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium leading-tight">{a.document_title || 'Document'}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {item.label} · {timeAgo(a.created_date)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}