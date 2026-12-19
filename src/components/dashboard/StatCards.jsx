import { FileText, PenLine, FilePen } from 'lucide-react';

const items = [
  { key: 'total', label: 'Documents', icon: FileText, tone: 'bg-primary/10 text-primary' },
  { key: 'edited', label: 'Edited', icon: FilePen, tone: 'bg-accent text-accent-foreground' },
  { key: 'signed', label: 'Signed', icon: PenLine, tone: 'bg-success/10 text-success' },
];

export default function StatCards({ counts, loading }) {
  return (
    <div className="grid grid-cols-3 divide-x divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {items.map((item) => (
        <div key={item.key} className="flex items-center gap-3 px-4 py-4 sm:gap-4 sm:px-6 sm:py-5">
          <span className={`hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:flex ${item.tone}`}>
            <item.icon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-2xl font-semibold leading-none tracking-tight sm:text-3xl">
              {loading ? '–' : counts[item.key] ?? 0}
            </p>
            <p className="mt-1 truncate text-xs font-medium text-muted-foreground sm:text-sm">{item.label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}