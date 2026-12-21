import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Flame,
  Search,
  TimerOff,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import StatCard from '../components/common/StatCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Modal from '../components/common/Modal';
import ComplaintTable from '../components/complaints/ComplaintTable';
import { CategoryBarChart, SlaStackedChart } from '../components/dashboard/AnalyticsCharts';
import { PriorityBadge, SampleDataNotice, StatusBadge } from '../components/common/Badges';
import { useToast } from '../hooks/useAppHooks';
import { dashboardService } from '../services/dashboardService';
import { complaintService } from '../services/complaintService';
import { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES } from '../utils/constants';
import { getApiErrorMessage } from '../utils/formatters';

export default function OfficialDashboard() {
  const { showToast } = useToast();
  const [dash, setDash] = useState(null);
  const [catData, setCatData] = useState([]);
  const [slaData, setSlaData] = useState([]);
  const [tableData, setTableData] = useState({ items: [], total: 0, page: 1, total_pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    search: '',
    status: '',
    category: '',
    priority: '',
    sort_by: 'priority',
    sort_order: 'asc',
    page: 1,
    page_size: 10,
  });

  // Quick Manage Modal
  const [activeComplaint, setActiveComplaint] = useState(null);
  const [manageForm, setManageForm] = useState({
    assigned_official_id: '',
    status: '',
    priority: '',
    note: '',
    rejection_reason: '',
    human_safety_verified: false,
  });
  const [savingManage, setSavingManage] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const [d, c, s] = await Promise.all([
        dashboardService.getOfficial(),
        dashboardService.getAnalyticsCategories(),
        dashboardService.getAnalyticsSla(),
      ]);
      setDash(d);
      setCatData(c.categories || []);
      setSlaData(s.by_priority || []);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  }, []);

  const loadTable = useCallback(async () => {
    const params = { ...filters };
    if (!params.search) delete params.search;
    if (!params.status) delete params.status;
    if (!params.category) delete params.category;
    if (params.priority === '') delete params.priority;
    const data = await complaintService.list(params);
    setTableData(data);
  }, [filters]);

  useEffect(() => {
    setLoading(true);
    Promise.all([loadDashboard(), loadTable()])
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [loadDashboard, loadTable]);

  const openManageModal = (c) => {
    setActiveComplaint(c);
    setManageForm({
      assigned_official_id: c.assigned_official?.id ? String(c.assigned_official.id) : '',
      status: c.status,
      priority: String(c.priority),
      note: '',
      rejection_reason: '',
      human_safety_verified: false,
    });
  };

  const handleSaveManage = async (e) => {
    e.preventDefault();
    if (!activeComplaint) return;
    setSavingManage(true);
    try {
      if (manageForm.assigned_official_id || Number(manageForm.priority) !== activeComplaint.priority) {
        await complaintService.assign(activeComplaint.id, {
          assigned_official_id: manageForm.assigned_official_id
            ? Number(manageForm.assigned_official_id)
            : undefined,
          priority: Number(manageForm.priority),
          note: manageForm.note || undefined,
        });
      }
      if (manageForm.status && manageForm.status !== activeComplaint.status) {
        await complaintService.updateStatus(activeComplaint.id, {
          status: manageForm.status,
          note: manageForm.note || undefined,
          rejection_reason:
            manageForm.status === 'Rejected' ? manageForm.rejection_reason : undefined,
          human_safety_verified: manageForm.human_safety_verified,
        });
      }
      showToast(`Updated ${activeComplaint.reference_number}`, 'success');
      setActiveComplaint(null);
      await Promise.all([loadDashboard(), loadTable()]);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSavingManage(false);
    }
  };

  const handleSort = (col) => {
    setFilters((p) => ({
      ...p,
      sort_by: col,
      sort_order: p.sort_by === col && p.sort_order === 'asc' ? 'desc' : 'asc',
      page: 1,
    }));
  };

  return (
    <AppLayout
      title="Department Operations Dashboard"
      subtitle={dash ? `Scope: ${dash.division_name}` : 'Division grievance triage and SLA monitoring'}
    >
      {loading && <LoadingSpinner label="Loading operations desk…" />}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      {!loading && dash && (
        <div className="space-y-6">
          {dash.kpis.has_sample_data && <SampleDataNotice />}

          {/* KPI Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard label="Total" value={dash.kpis.total_complaints} icon={FileText} accent="navy" />
            <StatCard label="Open" value={dash.kpis.open_complaints} icon={Clock} accent="blue" />
            <StatCard label="Resolved" value={dash.kpis.resolved_complaints} icon={CheckCircle2} accent="emerald" />
            <StatCard label="Critical (P0/P1)" value={dash.kpis.critical_complaints} icon={Flame} accent="amber" />
            <StatCard label="SLA Breaches" value={dash.kpis.sla_breaches} icon={TimerOff} accent="red" />
            <StatCard
              label="Avg Resolution"
              value={dash.kpis.avg_resolution_hours != null ? `${dash.kpis.avg_resolution_hours}h` : '—'}
              icon={CheckCircle2}
              accent="blue"
            />
          </div>

          {/* Priority 0 Alert Bar */}
          {dash.priority_alerts?.length > 0 && (
            <div className="rounded-card border border-red-200 bg-red-50 p-4">
              <h2 className="flex items-center gap-2 text-sm font-bold text-red-900">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                Active Priority 0 Safety Emergencies ({dash.priority_alerts.length})
              </h2>
              <div className="mt-3 grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
                {dash.priority_alerts.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => openManageModal(a)}
                    className="flex items-center justify-between rounded-lg border border-red-200 bg-white px-3.5 py-2.5 text-left transition-colors hover:bg-red-50/50"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-bold text-red-700">{a.reference_number}</p>
                      <p className="truncate text-xs text-navy-900">{a.category} · {a.location_text}</p>
                    </div>
                    <StatusBadge status={a.status} />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="surface-card p-5">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-navy-700">
                Complaints by Category
              </h2>
              <CategoryBarChart data={catData} />
            </div>
            <div className="surface-card p-5">
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-navy-700">
                SLA Compliance by Priority
              </h2>
              <SlaStackedChart data={slaData} />
            </div>
          </div>

          {/* Master Incidents Cluster Strip */}
          {dash.master_incidents?.length > 0 && (
            <div className="surface-card p-5">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-navy-900">
                <Copy className="h-4 w-4 text-amber-600" />
                Grouped Master Incidents (Duplicate Detection)
              </h2>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {dash.master_incidents.map((inc) => (
                  <div key={inc.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-electric-700">{inc.incident_code}</span>
                      <PriorityBadge priority={inc.priority} />
                    </div>
                    <p className="mt-1.5 font-semibold text-navy-900">{inc.title}</p>
                    <p className="mt-0.5 text-slate-600">
                      {inc.complaint_count} linked reports · {inc.status}
                      {inc.dtr_identifier ? ` · ${inc.dtr_identifier}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Complaint Management Filters */}
          <div className="surface-card grid gap-3 p-4 md:grid-cols-5">
            <div className="relative md:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))}
                placeholder="Search ID, consumer, location…"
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

          <ComplaintTable
            items={tableData.items}
            total={tableData.total}
            page={tableData.page}
            totalPages={tableData.total_pages}
            onPageChange={(page) => setFilters((p) => ({ ...p, page }))}
            onSort={handleSort}
            sortBy={filters.sort_by}
            sortOrder={filters.sort_order}
            onQuickAction={openManageModal}
          />
        </div>
      )}

      {/* Quick Manage Modal */}
      <Modal
        open={Boolean(activeComplaint)}
        onClose={() => setActiveComplaint(null)}
        title={activeComplaint ? `Manage ${activeComplaint.reference_number}` : ''}
        subtitle={activeComplaint ? `${activeComplaint.category} · ${activeComplaint.location_text}` : ''}
      >
        {activeComplaint && (
          <form onSubmit={handleSaveManage} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="form-label">Assign Official</label>
                <select
                  value={manageForm.assigned_official_id}
                  onChange={(e) => setManageForm((p) => ({ ...p, assigned_official_id: e.target.value }))}
                  className="input-field"
                >
                  <option value="">Unassigned</option>
                  {(dash?.assignable_officials || []).map((o) => (
                    <option key={o.id} value={o.id}>{o.full_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">Priority</label>
                <select
                  value={manageForm.priority}
                  onChange={(e) => setManageForm((p) => ({ ...p, priority: e.target.value }))}
                  className="input-field"
                >
                  <option value="0">P0 · Emergency</option>
                  <option value="1">P1 · Critical</option>
                  <option value="2">P2 · High</option>
                  <option value="3">P3 · Normal</option>
                </select>
              </div>
            </div>
            <div>
              <label className="form-label">Workflow Status</label>
              <select
                value={manageForm.status}
                onChange={(e) => setManageForm((p) => ({ ...p, status: e.target.value }))}
                className="input-field"
              >
                {COMPLAINT_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            {manageForm.status === 'Rejected' && (
              <div>
                <label className="form-label">Rejection Reason *</label>
                <textarea
                  rows={2}
                  required
                  value={manageForm.rejection_reason}
                  onChange={(e) => setManageForm((p) => ({ ...p, rejection_reason: e.target.value }))}
                  className="input-field"
                />
              </div>
            )}
            <div>
              <label className="form-label">Official Note</label>
              <input
                type="text"
                value={manageForm.note}
                onChange={(e) => setManageForm((p) => ({ ...p, note: e.target.value }))}
                placeholder="Brief note recorded in status history"
                className="input-field"
              />
            </div>
            {activeComplaint.priority === 0 && (
              <label className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                <input
                  type="checkbox"
                  checked={manageForm.human_safety_verified}
                  onChange={(e) => setManageForm((p) => ({ ...p, human_safety_verified: e.target.checked }))}
                  className="mt-0.5"
                />
                <span>Human field safety verification completed (required to resolve/close/reject P0).</span>
              </label>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setActiveComplaint(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={savingManage} className="btn-primary">
                {savingManage ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </AppLayout>
  );
}
