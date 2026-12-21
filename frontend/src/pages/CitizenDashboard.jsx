import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileText,
  Hourglass,
  Search,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import StatCard from '../components/common/StatCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import { PriorityBadge, SampleDataNotice, StatusBadge } from '../components/common/Badges';
import { dashboardService } from '../services/dashboardService';
import { complaintService } from '../services/complaintService';
import { formatDateTime, getApiErrorMessage } from '../utils/formatters';

export default function CitizenDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [trackRef, setTrackRef] = useState('');
  const [trackResult, setTrackResult] = useState(null);
  const [trackError, setTrackError] = useState('');

  useEffect(() => {
    let active = true;
    dashboardService
      .getCitizen()
      .then((res) => active && setData(res))
      .catch((err) => active && setError(getApiErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!trackRef.trim()) return;
    setTrackError('');
    setTrackResult(null);
    try {
      const res = await complaintService.trackByReference(trackRef);
      setTrackResult(res);
    } catch (err) {
      setTrackError(getApiErrorMessage(err, 'Reference number not found.'));
    }
  };

  return (
    <AppLayout
      title="Citizen Dashboard"
      subtitle="Overview of your submitted electricity grievances and status updates"
      actions={
        <div className="flex items-center gap-2">
          <Link to="/submit?emergency=true" className="btn-danger px-3 py-2 text-xs sm:px-4 sm:text-sm">
            <AlertTriangle className="h-4 w-4" />
            <span className="hidden sm:inline">Emergency Report</span>
          </Link>
          <Link to="/submit" className="btn-primary px-3 py-2 text-xs sm:px-4 sm:text-sm">
            <FilePlus2 className="h-4 w-4" />
            <span>Submit Complaint</span>
          </Link>
        </div>
      }
    >
      {loading && <LoadingSpinner label="Loading your dashboard…" />}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {!loading && data && (
        <div className="space-y-6">
          {data.kpis.has_sample_data && <SampleDataNotice />}

          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Submitted"
              value={data.kpis.total_complaints}
              subtitle="All grievances on your account"
              icon={FileText}
              accent="navy"
            />
            <StatCard
              label="Pending Review"
              value={data.kpis.pending_complaints}
              subtitle="Submitted or under review"
              icon={Hourglass}
              accent="amber"
            />
            <StatCard
              label="In Progress"
              value={data.kpis.in_progress_complaints}
              subtitle="Assigned to division field team"
              icon={Clock}
              accent="blue"
            />
            <StatCard
              label="Resolved"
              value={data.kpis.resolved_complaints}
              subtitle="Resolved or closed complaints"
              icon={CheckCircle2}
              accent="emerald"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Recent Complaints */}
            <div className="lg:col-span-2">
              <div className="surface-card overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                  <h2 className="text-base font-bold text-navy-900">Recent Complaints</h2>
                  <Link to="/complaints" className="text-xs font-semibold text-electric-600 hover:underline">
                    View all →
                  </Link>
                </div>

                {data.recent_complaints.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      title="No complaints submitted yet"
                      description="Report a power outage, transformer fault, exposed wire, or voltage issue to receive a unique tracking number."
                      action={
                        <Link to="/submit" className="btn-primary">
                          <FilePlus2 className="h-4 w-4" /> Submit First Complaint
                        </Link>
                      }
                    />
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {data.recent_complaints.map((c) => (
                      <Link
                        key={c.id}
                        to={`/complaints/${c.id}`}
                        className="flex flex-col justify-between gap-2 px-5 py-4 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-electric-700">
                              {c.reference_number}
                            </span>
                            <PriorityBadge priority={c.priority} />
                          </div>
                          <p className="mt-1 font-semibold text-navy-900">{c.category}</p>
                          <p className="truncate text-xs text-slate-500">
                            {c.location_text} · {formatDateTime(c.created_at)}
                          </p>
                        </div>
                        <div className="shrink-0">
                          <StatusBadge status={c.status} />
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right column: Track by Ref & Alerts */}
            <div className="space-y-6">
              <div className="surface-card p-5">
                <h2 className="text-base font-bold text-navy-900">Track Complaint</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Check live status using any BidyutVaani reference number.
                </p>
                <form onSubmit={handleTrack} className="mt-4 space-y-2.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={trackRef}
                      onChange={(e) => setTrackRef(e.target.value)}
                      placeholder="BV-2026-DEMO01"
                      className="input-field pl-9 font-mono text-xs"
                    />
                  </div>
                  <button type="submit" className="btn-navy w-full py-2 text-xs">
                    Lookup Status
                  </button>
                </form>
                {trackError && <p className="mt-2.5 text-xs font-medium text-red-600">{trackError}</p>}
                {trackResult && (
                  <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-electric-700">{trackResult.reference_number}</span>
                      <StatusBadge status={trackResult.status} />
                    </div>
                    <p className="mt-1.5 font-medium text-navy-900">{trackResult.category}</p>
                    <p className="text-slate-500">{trackResult.district}</p>
                  </div>
                )}
              </div>

              <div className="surface-card p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-navy-900">Notifications</h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-electric-50 px-2.5 py-0.5 text-xs font-semibold text-electric-700">
                    <Bell className="h-3 w-3" /> {data.unread_notifications} unread
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-600">
                  Stay informed on status transitions, technician dispatches, and official remarks.
                </p>
                <Link to="/notifications" className="btn-secondary mt-4 w-full py-2 text-xs">
                  Open Notifications
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
