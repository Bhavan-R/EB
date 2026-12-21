import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Building2,
  Cpu,
  Plus,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import StatCard from '../components/common/StatCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Modal from '../components/common/Modal';
import { PriorityBarChart, StatusPieChart } from '../components/dashboard/AnalyticsCharts';
import { SampleDataNotice } from '../components/common/Badges';
import { useToast } from '../hooks/useAppHooks';
import { dashboardService } from '../services/dashboardService';
import { ODISHA_DISTRICTS } from '../utils/constants';
import { getApiErrorMessage } from '../utils/formatters';

export default function AdminDashboard() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('overview');
  const [adminData, setAdminData] = useState(null);
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);

  const [userModal, setUserModal] = useState(false);
  const [newUser, setNewUser] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    role: 'official',
    district: 'Khordha',
    division_id: '',
  });

  const [divModal, setDivModal] = useState(false);
  const [newDiv, setNewDiv] = useState({
    code: '',
    name: '',
    district: 'Khordha',
    circle: '',
    contact_phone: '1912',
    latitude: '',
    longitude: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [a, o, u, d, s] = await Promise.all([
        dashboardService.getAdmin(),
        dashboardService.getAnalyticsOverview(),
        dashboardService.getUsers(),
        dashboardService.getDivisions(),
        dashboardService.getSettings(),
      ]);
      setAdminData(a);
      setOverview(o);
      setUsers(u);
      setDivisions(d);
      setSettings(s);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await dashboardService.createUser({
        ...newUser,
        division_id: newUser.division_id ? Number(newUser.division_id) : null,
      });
      showToast('User created successfully.', 'success');
      setUserModal(false);
      setNewUser({ full_name: '', email: '', phone: '', password: '', role: 'official', district: 'Khordha', division_id: '' });
      loadAll();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleToggleUserActive = async (u) => {
    try {
      await dashboardService.updateUser(u.id, { is_active: !u.is_active });
      showToast(`${u.full_name} ${u.is_active ? 'deactivated' : 'activated'}.`, 'success');
      loadAll();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleCreateDivision = async (e) => {
    e.preventDefault();
    try {
      await dashboardService.createDivision({
        ...newDiv,
        latitude: newDiv.latitude ? Number(newDiv.latitude) : null,
        longitude: newDiv.longitude ? Number(newDiv.longitude) : null,
      });
      showToast('Division created.', 'success');
      setDivModal(false);
      setNewDiv({ code: '', name: '', district: 'Khordha', circle: '', contact_phone: '1912', latitude: '', longitude: '' });
      loadAll();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleSaveSetting = async (row, nextVal) => {
    try {
      await dashboardService.upsertSetting(row.key, { value: nextVal, description: row.description });
      showToast(`Saved setting '${row.key}'.`, 'success');
      loadAll();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview & AI', icon: Activity },
    { id: 'users', label: 'Users & Officials', icon: Users },
    { id: 'divisions', label: 'Divisions', icon: Building2 },
    { id: 'settings', label: 'Configuration', icon: Settings },
  ];

  return (
    <AppLayout
      title="System Administration Console"
      subtitle="Manage users, electricity divisions, AI/ML readiness, and platform settings"
    >
      {loading && <LoadingSpinner label="Loading administration console…" />}

      {!loading && adminData && (
        <div className="space-y-6">
          {adminData.kpis.has_sample_data && <SampleDataNotice />}

          {/* Tabs */}
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
            {tabs.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                    tab === t.id
                      ? 'bg-navy-900 text-white'
                      : 'bg-white text-navy-700 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard label="Total Users" value={adminData.system_counts.total_users} icon={Users} accent="navy" />
                <StatCard label="Division Officials" value={adminData.system_counts.officials} icon={ShieldCheck} accent="blue" />
                <StatCard label="Electricity Divisions" value={adminData.system_counts.divisions} icon={Building2} accent="emerald" />
                <StatCard label="Master Incidents" value={adminData.system_counts.master_incidents} icon={Activity} accent="amber" />
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="surface-card p-5">
                  <h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-navy-900">
                    <Cpu className="h-4 w-4 text-electric-600" />
                    Google Gemini AI Service Status
                  </h2>
                  <p className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                    adminData.ai_status.available ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                  }`}>
                    <span className={`h-2 w-2 rounded-full ${adminData.ai_status.available ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                    {adminData.ai_status.available ? 'Configured & Available' : 'Not Configured (Fallback Mode)'}
                  </p>
                  <p className="mt-2 text-xs text-slate-600">{adminData.ai_status.message}</p>
                  <p className="mt-1 font-mono text-xs text-slate-500">Model: {adminData.ai_status.model}</p>
                </div>

                <div className="surface-card p-5">
                  <h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-navy-900">
                    <Activity className="h-4 w-4 text-electric-600" />
                    ML SLA Prediction Status
                  </h2>
                  <p className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                    adminData.ml_status.available ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {adminData.ml_status.available
                      ? adminData.ml_status.is_synthetic_data
                        ? 'Loaded (Synthetic Demo Model)'
                        : 'Loaded (Production Dataset)'
                      : 'Model Not Trained'}
                  </p>
                  <p className="mt-2 text-xs text-slate-600">
                    {adminData.ml_status.warning || adminData.ml_status.message}
                  </p>
                </div>
              </div>

              {overview && (
                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="surface-card p-5">
                    <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-navy-700">
                      Priority Distribution
                    </h3>
                    <PriorityBarChart data={overview.priority_breakdown || []} />
                  </div>
                  <div className="surface-card p-5">
                    <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-navy-700">
                      Workflow Status Breakdown
                    </h3>
                    <StatusPieChart data={overview.status_breakdown || []} />
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'users' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button type="button" onClick={() => setUserModal(true)} className="btn-primary py-2 text-xs">
                  <Plus className="h-4 w-4" /> Add Official / User
                </button>
              </div>
              <div className="surface-card overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Division</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3 font-medium text-navy-900">{u.full_name}</td>
                        <td className="px-4 py-3 text-slate-600">{u.email}</td>
                        <td className="px-4 py-3 capitalize">
                          <span className="rounded-full bg-navy-50 px-2.5 py-0.5 text-xs font-semibold text-navy-700">
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">{u.division?.name || '—'}</td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-semibold ${u.is_active ? 'text-emerald-700' : 'text-red-600'}`}>
                            {u.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleToggleUserActive(u)}
                            className="rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-navy-800 hover:bg-slate-50"
                          >
                            {u.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'divisions' && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button type="button" onClick={() => setDivModal(true)} className="btn-primary py-2 text-xs">
                  <Plus className="h-4 w-4" /> Add Division
                </button>
              </div>
              <div className="surface-card overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Code</th>
                      <th className="px-4 py-3">Division Name</th>
                      <th className="px-4 py-3">District</th>
                      <th className="px-4 py-3">Helpline</th>
                      <th className="px-4 py-3">Coordinates</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {divisions.map((d) => (
                      <tr key={d.id}>
                        <td className="px-4 py-3 font-mono text-xs font-bold text-electric-700">{d.code}</td>
                        <td className="px-4 py-3 font-medium text-navy-900">{d.name}</td>
                        <td className="px-4 py-3 text-slate-600">{d.district}</td>
                        <td className="px-4 py-3 text-slate-600">{d.contact_phone || '—'}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-500">
                          {d.latitude != null ? `${d.latitude}, ${d.longitude}` : '—'}
                          {d.is_sample_location ? ' (sample)' : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <div className="surface-card divide-y divide-slate-200">
              {settings.map((row) => (
                <SettingRow key={row.key} row={row} onSave={handleSaveSetting} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add User Modal */}
      <Modal open={userModal} onClose={() => setUserModal(false)} title="Create Official / User">
        <form onSubmit={handleCreateUser} className="space-y-3.5">
          <div>
            <label className="form-label">Full Name *</label>
            <input required className="input-field" value={newUser.full_name} onChange={(e) => setNewUser((p) => ({ ...p, full_name: e.target.value }))} />
          </div>
          <div>
            <label className="form-label">Email *</label>
            <input type="email" required className="input-field" value={newUser.email} onChange={(e) => setNewUser((p) => ({ ...p, email: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">Role</label>
              <select className="input-field" value={newUser.role} onChange={(e) => setNewUser((p) => ({ ...p, role: e.target.value }))}>
                <option value="official">Official</option>
                <option value="admin">Admin</option>
                <option value="citizen">Citizen</option>
              </select>
            </div>
            <div>
              <label className="form-label">Division</label>
              <select className="input-field" value={newUser.division_id} onChange={(e) => setNewUser((p) => ({ ...p, division_id: e.target.value }))}>
                <option value="">None</option>
                {divisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="form-label">Temporary Password (min. 8 chars) *</label>
            <input type="password" minLength={8} required className="input-field" value={newUser.password} onChange={(e) => setNewUser((p) => ({ ...p, password: e.target.value }))} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setUserModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create User</button>
          </div>
        </form>
      </Modal>

      {/* Add Division Modal */}
      <Modal open={divModal} onClose={() => setDivModal(false)} title="Add Electricity Division">
        <form onSubmit={handleCreateDivision} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">Code *</label>
              <input required placeholder="e.g., BED-NEW-1" className="input-field font-mono" value={newDiv.code} onChange={(e) => setNewDiv((p) => ({ ...p, code: e.target.value }))} />
            </div>
            <div>
              <label className="form-label">District *</label>
              <select className="input-field" value={newDiv.district} onChange={(e) => setNewDiv((p) => ({ ...p, district: e.target.value }))}>
                {ODISHA_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="form-label">Division Name *</label>
            <input required className="input-field" value={newDiv.name} onChange={(e) => setNewDiv((p) => ({ ...p, name: e.target.value }))} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="form-label">Latitude (optional)</label>
              <input type="number" step="any" className="input-field font-mono" value={newDiv.latitude} onChange={(e) => setNewDiv((p) => ({ ...p, latitude: e.target.value }))} />
            </div>
            <div>
              <label className="form-label">Longitude (optional)</label>
              <input type="number" step="any" className="input-field font-mono" value={newDiv.longitude} onChange={(e) => setNewDiv((p) => ({ ...p, longitude: e.target.value }))} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setDivModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create Division</button>
          </div>
        </form>
      </Modal>
    </AppLayout>
  );
}

function SettingRow({ row, onSave }) {
  const [val, setVal] = useState(row.value);
  return (
    <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
      <div>
        <p className="font-mono text-xs font-bold text-navy-900">{row.key}</p>
        <p className="text-xs text-slate-500">{row.description}</p>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          className="input-field w-32 py-1.5 font-mono text-xs"
        />
        <button type="button" onClick={() => onSave(row, val)} className="btn-secondary px-3 py-1.5 text-xs">
          Save
        </button>
      </div>
    </div>
  );
}
