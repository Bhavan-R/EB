import { PRIORITY_META, STATUS_META } from '../../utils/constants';

export function PriorityBadge({ priority }) {
  const meta = PRIORITY_META[priority] ?? PRIORITY_META[3];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.bg} ${meta.text} ${meta.border}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function StatusBadge({ status }) {
  const meta = STATUS_META[status] ?? STATUS_META.Submitted;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.bg} ${meta.text} ${meta.border}`}
    >
      {status}
    </span>
  );
}

export function SampleDataNotice({ text }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900">
      <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-amber-500" />
      <span>
        {text ||
          'Demonstration notice: Displayed figures include clearly marked sample/seeded records for platform evaluation.'}
      </span>
    </div>
  );
}
