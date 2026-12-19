const styles = {
  draft: 'bg-muted text-muted-foreground',
  edited: 'bg-primary/10 text-primary',
  signed: 'bg-success/10 text-success',
};

const labels = { draft: 'Draft', edited: 'Edited', signed: 'Signed' };

export default function StatusBadge({ status = 'draft', className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[status] || styles.draft} ${className}`}
    >
      {labels[status] || 'Draft'}
    </span>
  );
}