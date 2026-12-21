import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import PublicNavbar from '../components/layout/PublicNavbar';
import Footer from '../components/layout/Footer';
import ComplaintMap from '../components/maps/ComplaintMap';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { SampleDataNotice } from '../components/common/Badges';
import { useAuth } from '../hooks/useAppHooks';
import { locationService } from '../services/locationService';
import { COMPLAINT_CATEGORIES, PRIORITY_META } from '../utils/constants';

export default function LiveMap() {
  const { isAuthenticated } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [divisions, setDivisions] = useState([]);
  const [hasSample, setHasSample] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showDivisions, setShowDivisions] = useState(true);
  const [filters, setFilters] = useState({ search: '', category: '', priority: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.search) params.search = filters.search;
      if (filters.category) params.category = filters.category;
      if (filters.priority !== '') params.priority = filters.priority;
      const [cRes, dRes] = await Promise.all([
        locationService.getComplaintLocations(params),
        locationService.getDivisionLocations(),
      ]);
      setComplaints(cRes.items || []);
      setDivisions(dRes.items || []);
      setHasSample(Boolean(cRes.has_sample_data || dRes.has_sample_coordinates));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const content = (
    <div className="space-y-5">
      {hasSample && (
        <SampleDataNotice text="Map notice: Markers labeled 'Sample' represent demonstration coordinates, not real utility infrastructure or live outage locations." />
      )}

      {/* Filter Bar */}
      <div className="surface-card grid gap-3 p-4 md:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
            placeholder="Search district, area, ID…"
            className="input-field pl-9"
          />
        </div>
        <select
          value={filters.category}
          onChange={(e) => setFilters((p) => ({ ...p, category: e.target.value }))}
          className="input-field"
        >
          <option value="">All Categories</option>
          {COMPLAINT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          value={filters.priority}
          onChange={(e) => setFilters((p) => ({ ...p, priority: e.target.value }))}
          className="input-field"
        >
          <option value="">All Priorities</option>
          <option value="0">P0 · Emergency</option>
          <option value="1">P1 · Critical</option>
          <option value="2">P2 · High</option>
          <option value="3">P3 · Normal</option>
        </select>
        <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-navy-800">
          <input
            type="checkbox"
            checked={showDivisions}
            onChange={(e) => setShowDivisions(e.target.checked)}
          />
          Show Electricity Divisions
        </label>
      </div>

      {/* Map Container */}
      <div className="surface-card p-3">
        {loading ? (
          <LoadingSpinner label="Loading GIS map data…" />
        ) : (
          <ComplaintMap
            complaints={complaints}
            divisions={divisions}
            showDivisions={showDivisions}
            heightClass="h-[540px]"
          />
        )}
      </div>

      {/* Legend */}
      <div className="surface-card flex flex-wrap items-center gap-5 px-5 py-3 text-xs font-medium text-navy-800">
        <span className="font-bold uppercase tracking-wide text-slate-500">Legend:</span>
        {Object.entries(PRIORITY_META).map(([k, meta]) => (
          <span key={k} className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: meta.hex }} />
            {meta.label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-navy-900" />
          Electricity Division
        </span>
        <span className="ml-auto text-slate-500">{complaints.length} complaints plotted</span>
      </div>
    </div>
  );

  if (isAuthenticated) {
    return (
      <AppLayout
        title="Live GIS Incident Map"
        subtitle="Leaflet + OpenStreetMap view backed by PostGIS spatial records"
      >
        {content}
      </AppLayout>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slatebg">
      <PublicNavbar />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-5">
          <h1 className="font-display text-2xl font-bold text-navy-900">Live GIS Incident Map</h1>
          <p className="text-sm text-slate-600">
            Explore plotted grievance locations and electricity divisions (personal consumer details hidden publicly).
          </p>
        </div>
        {content}
      </main>
      <Footer />
    </div>
  );
}
