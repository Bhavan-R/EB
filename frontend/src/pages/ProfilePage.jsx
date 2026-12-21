import { useState } from 'react';
import { Save } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import { useAuth, useToast } from '../hooks/useAppHooks';
import { authService } from '../services/authService';
import { ODISHA_DISTRICTS } from '../utils/constants';
import { getApiErrorMessage } from '../utils/formatters';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    consumer_number: user?.consumer_number || '',
    district: user?.district || 'Khordha',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authService.updateProfile(form);
      await refreshUser();
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout title="My Profile" subtitle="Manage your consumer contact details and account metadata">
      <div className="max-w-2xl space-y-6">
        <div className="surface-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-lg font-bold text-navy-900">{user?.full_name}</h2>
              <p className="text-sm text-slate-500">{user?.email}</p>
            </div>
            <span className="rounded-full bg-navy-900 px-3 py-1 text-xs font-semibold uppercase text-white">
              {user?.role}
            </span>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="form-label">Full Name</label>
              <input
                required
                className="input-field"
                value={form.full_name}
                onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="form-label">Phone Number</label>
                <input
                  className="input-field"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                />
              </div>
              <div>
                <label className="form-label">District</label>
                <select
                  className="input-field"
                  value={form.district}
                  onChange={(e) => setForm((p) => ({ ...p, district: e.target.value }))}
                >
                  {ODISHA_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="form-label">Consumer Account Number</label>
              <input
                className="input-field"
                value={form.consumer_number}
                onChange={(e) => setForm((p) => ({ ...p, consumer_number: e.target.value }))}
              />
            </div>
            <div className="flex justify-end pt-2">
              <button type="submit" disabled={saving} className="btn-primary">
                <Save className="h-4 w-4" />
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppLayout>
  );
}
