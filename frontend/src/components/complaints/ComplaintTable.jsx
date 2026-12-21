import { Link } from 'react-router-dom';
import { AlertTriangle, ChevronLeft, ChevronRight, Copy, Eye } from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../common/Badges';
import { formatDateTime, formatSlaCountdown } from '../../utils/formatters';

export default function ComplaintTable({
  items = [],
  total = 0,
  page = 1,
  totalPages = 1,
  onPageChange,
  onSort,
  sortBy,
  sortOrder,
  showDivision = true,
  onQuickAction,
}) {
  const sortIndicator = (col) => {
    if (sortBy !== col) return '';
    return sortOrder === 'asc' ? ' ↑' : ' ↓';
  };

  return (
    <div className="surface-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
            <tr>
              <th className="px-4 py-3.5">
                <button
                  type="button"
                  onClick={() => onSort && onSort('reference_number')}
                  className="hover:text-navy-900"
                >
                  Complaint ID{sortIndicator('reference_number')}
                </button>
              </th>
              <th className="px-4 py-3.5">Consumer</th>
              <th className="px-4 py-3.5">Category</th>
              <th className="px-4 py-3.5">Location</th>
              <th className="px-4 py-3.5">
                <button
                  type="button"
                  onClick={() => onSort && onSort('priority')}
                  className="hover:text-navy-900"
                >
                  Priority{sortIndicator('priority')}
                </button>
              </th>
              {showDivision && <th className="px-4 py-3.5">Division</th>}
              <th className="px-4 py-3.5">
                <button
                  type="button"
                  onClick={() => onSort && onSort('created_at')}
                  className="hover:text-navy-900"
                >
                  Submitted{sortIndicator('created_at')}
                </button>
              </th>
              <th className="px-4 py-3.5">
                <button
                  type="button"
                  onClick={() => onSort && onSort('sla_due_at')}
                  className="hover:text-navy-900"
                >
                  SLA Status{sortIndicator('sla_due_at')}
                </button>
              </th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {items.map((c) => {
              const slaText = formatSlaCountdown(c.sla_due_at, c.status, c.sla_breached);
              const isBreached = slaText.startsWith('Breached') || slaText.includes('Missed');
              return (
                <tr key={c.id} className="transition-colors hover:bg-slate-50/80">
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <Link
                        to={`/complaints/${c.id}`}
                        className="font-mono text-xs font-semibold text-electric-700 hover:underline"
                      >
                        {c.reference_number}
                      </Link>
                      {c.duplicate_status !== 'unique' && (
                        <span
                          title={`Duplicate status: ${c.duplicate_status}`}
                          className="inline-flex items-center rounded bg-amber-50 p-0.5 text-amber-700"
                        >
                          <Copy className="h-3 w-3" />
                        </span>
                      )}
                      {c.requires_human_verification && (
                        <span
                          title="Requires human safety verification"
                          className="inline-flex items-center text-red-600"
                        >
                          <AlertTriangle className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                    {c.is_sample_data && (
                      <span className="mt-0.5 inline-block text-[10px] font-medium uppercase text-amber-700">
                        Sample
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-navy-900">{c.consumer_name}</p>
                    {c.consumer_number && (
                      <p className="text-xs text-slate-500">{c.consumer_number}</p>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-navy-800">{c.category}</td>
                  <td className="max-w-[200px] px-4 py-3.5">
                    <p className="truncate text-navy-800" title={c.location_text}>{c.location_text}</p>
                    <p className="text-xs text-slate-500">{c.district}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <PriorityBadge priority={c.priority} />
                  </td>
                  {showDivision && (
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {c.division ? c.division.name : 'Unassigned'}
                    </td>
                  )}
                  <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600">
                    {formatDateTime(c.created_at)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <span
                      className={`text-xs font-medium ${
                        isBreached ? 'text-red-700' : 'text-slate-600'
                      }`}
                    >
                      {slaText}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        to={`/complaints/${c.id}`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-navy-800 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </Link>
                      {onQuickAction && (
                        <button
                          type="button"
                          onClick={() => onQuickAction(c)}
                          className="rounded-md bg-navy-800 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-navy-700"
                        >
                          Manage
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {total > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3 sm:flex-row">
          <p className="text-xs text-slate-600">
            Showing <span className="font-semibold text-navy-900">{items.length}</span> of{' '}
            <span className="font-semibold text-navy-900">{total}</span> records
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => onPageChange && onPageChange(page - 1)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-navy-800 hover:bg-slate-50 disabled:opacity-50"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <span className="text-xs font-medium text-slate-700">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => onPageChange && onPageChange(page + 1)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-navy-800 hover:bg-slate-50 disabled:opacity-50"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
