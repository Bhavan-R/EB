import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import { dashboardService } from '../services/dashboardService';
import { formatDateTime } from '../utils/formatters';

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await dashboardService.getNotifications();
      setItems(data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkRead = async (id) => {
    await dashboardService.markNotificationRead(id);
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  const handleMarkAll = async () => {
    await dashboardService.markAllNotificationsRead();
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  return (
    <AppLayout
      title="Notifications"
      subtitle="Status changes, assignment notices, and Priority 0 safety alerts"
      actions={
        items.some((n) => !n.is_read) && (
          <button type="button" onClick={handleMarkAll} className="btn-secondary py-2 text-xs">
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </button>
        )
      }
    >
      {loading && <LoadingSpinner label="Loading notifications…" />}
      {!loading && items.length === 0 && (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="You will receive updates here whenever a complaint status changes or requires attention."
        />
      )}
      {!loading && items.length > 0 && (
        <div className="surface-card divide-y divide-slate-100">
          {items.map((n) => (
            <div
              key={n.id}
              className={`flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center ${
                n.is_read ? 'bg-white' : 'bg-electric-50/40'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  {!n.is_read && <span className="h-2 w-2 rounded-full bg-electric-600" />}
                  <p className="text-sm font-bold text-navy-900">{n.title}</p>
                  {n.severity === 'critical' && (
                    <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-red-700">
                      Critical
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                <p className="mt-1 text-xs text-slate-400">{formatDateTime(n.created_at)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {n.complaint_id && (
                  <Link to={`/complaints/${n.complaint_id}`} className="btn-secondary px-3 py-1.5 text-xs">
                    View
                  </Link>
                )}
                {!n.is_read && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(n.id)}
                    className="rounded-md px-2.5 py-1.5 text-xs font-semibold text-electric-700 hover:bg-electric-50"
                  >
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
