import { CheckCircle2, Clock } from 'lucide-react';
import { formatDateTime } from '../../utils/formatters';

export default function StatusTimeline({ history = [] }) {
  if (!history.length) {
    return <p className="text-sm text-slate-500">No workflow history recorded yet.</p>;
  }

  return (
    <ol className="relative space-y-5 border-l-2 border-slate-200 pl-6">
      {history.map((item, idx) => {
        const isLast = idx === history.length - 1;
        return (
          <li key={item.id || idx} className="relative">
            <span
              className={`absolute -left-[31px] flex h-5 w-5 items-center justify-center rounded-full border-2 bg-white ${
                isLast ? 'border-electric-600 text-electric-600' : 'border-emerald-500 text-emerald-600'
              }`}
            >
              {isLast ? <Clock className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-navy-900">{item.new_status}</span>
                {item.old_status && (
                  <span className="text-xs text-slate-500">from {item.old_status}</span>
                )}
              </div>
              {item.note && <p className="mt-0.5 text-sm text-slate-700">{item.note}</p>}
              <p className="mt-1 text-xs text-slate-500">
                {formatDateTime(item.created_at)}
                {item.changed_by_name ? ` · ${item.changed_by_name}` : ''}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
