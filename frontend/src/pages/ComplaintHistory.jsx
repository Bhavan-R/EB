import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, Search } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import ComplaintTable from '../components/complaints/ComplaintTable';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import { useAuth } from '../hooks/useAppHooks';
import { complaintService } from '../services/complaintService';
import { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES } from '../utils/constants';
import { getApiErrorMessage } from '../utils/formatters';

export default function ComplaintHistory() {
  const { user } = useAuth();
  const [result, setResult] = useState({ items: [], total: 0, page: 1, total_pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    category: '',
    priority: '',
    sort_by: 'created_at',
    sort_order: 'desc',
    page: 1,
    page_size: 12,
  });

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { ...filters };
      if (!params.search) delete params.search;
      if (!params.status) delete params.status;
      if (!params.category) delete params.category;
      if (params.priority === '') delete params.priority;
      const data = await complaintService.list(params);
      setResult(data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const handleSort = (col) => {
    setFilters((prev) => ({
      ...prev,
      sort_by: col,
      sort_order: prev.sort_by === col && prev.sort_order === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  };

  return (
    <AppLayout
      title={user?.role === 'citizen' ? 'My Complaints' : 'Complaints Registry'}
      subtitle="Search, filter, sort, and inspect persisted grievance records"
      actions={
        <Link to="/submit" className="btn-primary py-2 text-xs sm:text-sm">
          <FilePlus2 className="h-4 w-4" />
          New Complaint
        </Link>
      }
    >
      <div className="space-y-5">
        {/* Filter bar */}
        <div className="surface-card grid gap-3 p-4 md:grid-cols-5">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))}
              placeholder="Search ID, location, consumer, description…"
              className="input-field pl-9"
            />
          </div>
          <select
            value={filters.status}
            onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value, page: 1 }))}
            className="input-field"
          >
            <option value="">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={filters.category}
            onChange={(e) => setFilters((p) => ({ ...p, category: e.target.value, page: 1 }))}
            className="input-field"
          >
            <option value="">All Categories</option>
            {COMPLAINT_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={filters.priority}
            onChange={(e) => setFilters((p) => ({ ...p, priority: e.target.value, page: 1 }))}
            className="input-field"
          >
            <option value="">All Priorities</option>
            <option value="0">P0 · Emergency</option>
            <option value="1">P1 · Critical</option>
            <option value="2">P2 · High</option>
            <option value="3">P3 · Normal</option>
          </select>
        </div>

        {loading && <LoadingSpinner label="Loading complaints…" />}
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && result.items.length === 0 && (
          <EmptyState
            title="No matching complaints found"
            description="Try adjusting your search or filter criteria, or submit a new electricity grievance."
            action={
              <button
                type="button"
                onClick={() =>
                  setFilters((p) => ({ ...p, search: '', status: '', category: '', priority: '', page: 1 }))
                }
                className="btn-secondary"
              >
                Reset Filters
              </button>
            }
          />
        )}

        {!loading && !error && result.items.length > 0 && (
          <ComplaintTable
            items={result.items}
            total={result.total}
            page={result.page}
            totalPages={result.total_pages}
            onPageChange={(page) => setFilters((p) => ({ ...p, page }))}
            onSort={handleSort}
            sortBy={filters.sort_by}
            sortOrder={filters.sort_order}
            showDivision={user?.role !== 'citizen'}
          />
        )}
      </div>
    </AppLayout>
  );
}
