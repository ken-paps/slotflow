import type { BookingStatus } from '../types';

const STATUS_STYLES: Record<BookingStatus, { bg: string; text: string; dot: string; label: string }> = {
  confirmed: {
    bg: 'bg-emerald-50 ring-emerald-200/80',
    text: 'text-emerald-700',
    dot: 'bg-emerald-500',
    label: 'Confirmed',
  },
  pending: {
    bg: 'bg-amber-50 ring-amber-200/80',
    text: 'text-amber-700',
    dot: 'bg-amber-500',
    label: 'Pending',
  },
  completed: {
    bg: 'bg-slate-100 ring-slate-200',
    text: 'text-slate-700',
    dot: 'bg-slate-500',
    label: 'Completed',
  },
  cancelled: {
    bg: 'bg-rose-50 ring-rose-200/80',
    text: 'text-rose-700',
    dot: 'bg-rose-500',
    label: 'Cancelled',
  },
};

export function StatusPill({ status }: { status: BookingStatus }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.pending;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${style.bg} ${style.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}
