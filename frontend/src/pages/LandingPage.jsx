import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Brain,
  CheckCircle2,
  Clock,
  Copy,
  FileSearch,
  Globe,
  MapPin,
  Mic,
  PhoneCall,
  ShieldCheck,
  Zap,
  Camera,
} from 'lucide-react';
import PublicNavbar from '../components/layout/PublicNavbar';
import Footer from '../components/layout/Footer';
import { PriorityBadge, StatusBadge } from '../components/common/Badges';
import { dashboardService } from '../services/dashboardService';
import { complaintService } from '../services/complaintService';
import { formatDateTime } from '../utils/formatters';

export default function LandingPage() {
  const [stats, setStats] = useState(null);
  const [trackRef, setTrackRef] = useState('');
  const [trackResult, setTrackResult] = useState(null);
  const [trackError, setTrackError] = useState('');
  const [tracking, setTracking] = useState(false);

  useEffect(() => {
    dashboardService
      .getAnalyticsOverview()
      .then((res) => setStats(res))
      .catch(() => setStats(null));
  }, []);

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!trackRef.trim()) return;
    setTracking(true);
    setTrackError('');
    setTrackResult(null);
    try {
      const res = await complaintService.trackByReference(trackRef);
      setTrackResult(res);
    } catch (err) {
      setTrackError(err?.response?.data?.detail || 'Complaint reference not found.');
    } finally {
      setTracking(false);
    }
  };

  return (
    <div id="home" className="min-h-screen w-full bg-white text-navy-900 overflow-x-hidden">
      <PublicNavbar />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #93c5fd 1px, transparent 1px), linear-gradient(to bottom, #93c5fd 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div className="relative mx-auto grid w-full max-w-[1440px] gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8 lg:py-24">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-electric-500/40 bg-electric-500/10 px-3.5 py-1 text-xs font-semibold text-electric-200">
              <Zap className="h-3.5 w-3.5 fill-current" />
              <span>AI-Powered Utility Grievance Platform</span>
            </div>
            <h1 className="mt-6 font-display text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
              Smarter Grievance Management. Faster Power Restoration.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-navy-200 sm:text-lg">
              An intelligent electricity grievance platform connecting citizens and electricity
              departments through AI-powered complaint understanding, infrastructure fault detection
              and emergency prioritization.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link to="/submit" className="btn-primary px-6 py-3 text-sm">
                <span>Report an Issue</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-navy-600 bg-navy-900/60 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-navy-800"
              >
                Explore Platform
              </a>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-6 text-xs text-navy-300">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Odia &amp; English Support
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Priority 0 Safety Triage
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                PostGIS Duplicate Clustering
              </span>
            </div>
          </div>

          {/* Real CSS Platform Dashboard Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-xl border border-navy-700 bg-navy-900 p-4 shadow-elevated sm:p-5">
              <div className="flex items-center justify-between border-b border-navy-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 font-mono text-xs text-navy-300">
                    operations.bidyutvaani / division-desk
                  </span>
                </div>
                <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-300">
                  Demo Snapshot
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: 'Total Reports', val: stats ? stats.total_complaints : '—', color: 'text-white' },
                  { label: 'Open Queue', val: stats ? stats.open_complaints : '—', color: 'text-electric-300' },
                  { label: 'P0 Emergency', val: stats ? stats.emergency_complaints : '—', color: 'text-red-400' },
                  { label: 'Resolved', val: stats ? stats.resolved_complaints : '—', color: 'text-emerald-400' },
                ].map((k) => (
                  <div key={k.label} className="rounded-lg border border-navy-800 bg-navy-950/70 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-navy-400">{k.label}</p>
                    <p className={`mt-1 font-display text-2xl font-bold tabular-nums ${k.color}`}>{k.val}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 space-y-2.5">
                {[
                  {
                    ref: 'BV-2026-DEMO01',
                    cat: 'Exposed live wire · Khordha',
                    prio: 0,
                    status: 'In Progress',
                  },
                  {
                    ref: 'BV-2026-DEMO02',
                    cat: 'Transformer failure · DTR Cluster',
                    prio: 1,
                    status: 'Assigned',
                  },
                  {
                    ref: 'BV-2026-DEMO06',
                    cat: 'Power outage · Odia voice/text',
                    prio: 2,
                    status: 'Submitted',
                  },
                ].map((row) => (
                  <div
                    key={row.ref}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-navy-800 bg-navy-950/60 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-electric-300">{row.ref}</p>
                      <p className="truncate text-xs text-navy-200">{row.cat}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <PriorityBadge priority={row.prio} />
                      <StatusBadge status={row.status} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between rounded-lg border border-electric-500/20 bg-electric-500/10 px-3.5 py-2 text-xs text-electric-200">
                <span className="flex items-center gap-2">
                  <Brain className="h-4 w-4 shrink-0" />
                  Gemini Multimodal Triage + Human Safety Verification Gate
                </span>
                <span className="hidden font-mono text-[10px] sm:inline">RBAC Active</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 1. PLATFORM STATISTICS (DEMONSTRATION DATA) */}
      <section className="border-b border-slate-200 bg-slate-50 py-12">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-navy-600">
                Live Database Demonstration Metrics
              </h2>
              <p className="text-xs text-slate-500">
                Metrics below are queried live from the configured backend database and represent seeded demonstration records.
              </p>
            </div>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
              Demonstration Data
            </span>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div className="surface-card p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Sample Complaints</p>
              <p className="mt-2 font-display text-3xl font-bold text-navy-900 tabular-nums">
                {stats ? stats.total_complaints : '—'}
              </p>
            </div>
            <div className="surface-card p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active Divisions</p>
              <p className="mt-2 font-display text-3xl font-bold text-navy-900 tabular-nums">
                {stats ? stats.active_divisions : '—'}
              </p>
            </div>
            <div className="surface-card p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Resolved Cases</p>
              <p className="mt-2 font-display text-3xl font-bold text-emerald-700 tabular-nums">
                {stats ? stats.resolved_complaints : '—'}
              </p>
            </div>
            <div className="surface-card p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Priority 0 Safety Flags</p>
              <p className="mt-2 font-display text-3xl font-bold text-red-600 tabular-nums">
                {stats ? stats.emergency_complaints : '—'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. HOW IT WORKS */}
      <section id="how-it-works" className="py-20">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-electric-600">How It Works</p>
            <h2 className="mt-2 font-display text-3xl font-bold text-navy-900">
              End-to-end grievance lifecycle built for reliability
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: '01',
                icon: Mic,
                title: 'Multimodal Intake',
                desc: 'Citizens submit issues via text, photograph, or voice recording in Odia, English, and other supported languages.',
              },
              {
                step: '02',
                icon: Brain,
                title: 'Gemini AI Triage',
                desc: 'Structured JSON extraction identifies fault category, visible equipment damage, location clues, and emergency indicators.',
              },
              {
                step: '03',
                icon: Copy,
                title: 'GIS & Deduplication',
                desc: 'PostGIS spatial queries detect nearby reports and DTR clusters, linking duplicates under one master incident without deleting citizen records.',
              },
              {
                step: '04',
                icon: ShieldCheck,
                title: 'Verified Restoration',
                desc: 'Division officials track SLA timers, verify Priority 0 hazards on site, record remarks, and update citizens through closure.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="surface-card flex flex-col p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-electric-50 text-electric-700">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-sm font-bold text-slate-300">{item.step}</span>
                  </div>
                  <h3 className="mt-5 text-base font-bold text-navy-900">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. CORE FEATURES */}
      <section id="features" className="border-y border-slate-200 bg-slate-50 py-20">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-electric-600">Core Capabilities</p>
            <h2 className="mt-2 font-display text-3xl font-bold text-navy-900">
              Engineered for electricity distribution operations
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: Globe,
                title: 'Multilingual Understanding',
                desc: 'Accepts complaints in Odia and English using Google Gemini structured extraction while letting citizens review transcripts before submission.',
              },
              {
                icon: Camera,
                title: 'Infrastructure Image Inspection',
                desc: 'Identifies visible pole damage, fallen trees, transformer defects, and hanging conductors while requiring human verification for energized-line safety.',
              },
              {
                icon: AlertTriangle,
                title: 'Priority 0 Safety Protocol',
                desc: 'Immediate safety reports are elevated automatically and cannot be dismissed or closed without explicit human safety verification.',
              },
              {
                icon: MapPin,
                title: 'PostGIS Spatial Intelligence',
                desc: 'Uses geographic proximity, category, time window, and DTR identifiers to cluster related outage calls cleanly on a Leaflet OpenStreetMap view.',
              },
              {
                icon: Clock,
                title: 'SLA Tracking & ML Readiness',
                desc: 'Tracks resolution deadlines across priorities with a modular LightGBM/XGBoost + SHAP pipeline that clearly flags synthetic development models.',
              },
              {
                icon: Activity,
                title: 'Role-Based Utility Dashboards',
                desc: 'Dedicated interfaces for Citizens, Division Officials, and Administrators backed by strict server-side JWT and RBAC enforcement.',
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="surface-card p-6 transition-shadow hover:shadow-card-hover">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-navy-100 bg-navy-50 text-navy-800">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-navy-900">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. EMERGENCY REPORTING & QUICK TRACKING */}
      <section className="py-20">
        <div className="mx-auto grid w-full max-w-[1440px] gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="rounded-xl border border-red-200 bg-red-50/60 p-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-800">
              <AlertTriangle className="h-3.5 w-3.5" /> Emergency Reporting Protocol
            </div>
            <h2 className="mt-4 font-display text-2xl font-bold text-navy-900">
              Spotted an exposed wire, leaning pole, or sparking transformer?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-700">
              Never assume a fallen conductor is de-energized from a photograph. Keep bystanders clear,
              avoid touching wet surfaces or nearby metal poles, and submit a Priority 0 emergency report
              for immediate division inspection.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/submit?emergency=true" className="btn-danger">
                Report Safety Emergency
              </Link>
              <div className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-800">
                <PhoneCall className="h-4 w-4" />
                Helpline: 1912
              </div>
            </div>
          </div>

          <div className="surface-card p-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-electric-50 px-3 py-1 text-xs font-bold text-electric-700">
              <FileSearch className="h-3.5 w-3.5" /> Track Complaint Status
            </div>
            <h2 className="mt-4 font-display text-2xl font-bold text-navy-900">
              Check status with your reference ID
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Try a seeded demonstration ID such as <span className="font-mono font-semibold">BV-2026-DEMO01</span>.
            </p>
            <form onSubmit={handleTrack} className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <input
                type="text"
                value={trackRef}
                onChange={(e) => setTrackRef(e.target.value)}
                placeholder="Enter reference (e.g., BV-2026-DEMO01)"
                className="input-field flex-1 font-mono"
              />
              <button type="submit" disabled={tracking} className="btn-navy whitespace-nowrap">
                {tracking ? 'Checking…' : 'Track Status'}
              </button>
            </form>
            {trackError && <p className="mt-3 text-sm font-medium text-red-600">{trackError}</p>}
            {trackResult && (
              <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-bold text-electric-700">
                    {trackResult.reference_number}
                  </span>
                  <div className="flex items-center gap-2">
                    <PriorityBadge priority={trackResult.priority} />
                    <StatusBadge status={trackResult.status} />
                  </div>
                </div>
                <p className="mt-2 font-medium text-navy-900">
                  {trackResult.category} · {trackResult.district}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Updated: {formatDateTime(trackResult.updated_at)}
                  {trackResult.division_name ? ` · ${trackResult.division_name}` : ''}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 5. INTELLIGENT PROCESSING & 6. GIS SECTION */}
      <section className="bg-navy-900 py-20 text-white">
        <div className="mx-auto grid w-full max-w-[1440px] gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-electric-400">
              Intelligent Complaint Processing
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold">
              From raw citizen message to actionable division ticket
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-navy-200">
              BidyutVaani keeps every consumer report intact while structuring unstructured inputs for
              fast utility dispatch. Sensitive operations — including emergency verification and
              rejection decisions — remain strictly under human oversight.
            </p>
            <div className="mt-6 space-y-3 text-sm text-navy-100">
              {[
                'Automatic Odia & English complaint understanding via server-side Gemini SDK',
                'Suspected vs confirmed duplicate flags preserve every affected consumer report',
                'Interactive Leaflet + OpenStreetMap view backed by PostGIS spatial indexes',
                'Full audit trail across status transitions and official remarks',
              ].map((line) => (
                <div key={line} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-electric-400" />
                  <span>{line}</span>
                </div>
              ))}
            </div>
            <div className="mt-8">
              <Link to="/map" className="btn-primary">
                <MapPin className="h-4 w-4" />
                Open Live GIS Map
              </Link>
            </div>
          </div>

          <div className="rounded-xl border border-navy-700 bg-navy-950 p-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-navy-300">
              Processing Pipeline Overview
            </h3>
            <div className="mt-5 space-y-4">
              {[
                { label: '1. Input Layer', value: 'Text (Odia/English) · Photo · Voice Note · GPS / Manual' },
                { label: '2. AI Analysis', value: 'Google Gemini API (server-side only, structured JSON)' },
                { label: '3. Safety Engine', value: 'Priority 0–3 scoring + mandatory human hazard review' },
                { label: '4. GIS Deduplication', value: 'PostGIS ST_DWithin + DTR ID + description similarity' },
                { label: '5. Division Routing', value: 'Scoped queue, SLA timer, ML risk hook & notifications' },
              ].map((row) => (
                <div key={row.label} className="rounded-lg border border-navy-800 bg-navy-900/70 px-4 py-3">
                  <p className="text-xs font-bold text-electric-300">{row.label}</p>
                  <p className="mt-0.5 text-sm text-navy-100">{row.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. ABOUT & CONTACT */}
      <section id="about" className="py-20">
        <div className="mx-auto grid w-full max-w-[1440px] gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-electric-600">About BidyutVaani</p>
            <h2 className="mt-2 font-display text-3xl font-bold text-navy-900">
              Transparent, accessible power grievance management
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              BidyutVaani bridges the communication gap between electricity consumers and distribution
              divisions. By pairing approachable multilingual reporting with rigorous role-based
              operations tooling, utilities can identify safety emergencies earlier, eliminate
              duplicate truck rolls, and monitor SLA compliance responsibly.
            </p>
          </div>
          <div id="contact" className="surface-card p-6 sm:p-8">
            <h3 className="text-lg font-bold text-navy-900">Access &amp; Support</h3>
            <p className="mt-2 text-sm text-slate-600">
              Register as a citizen to submit and track electricity grievances, or sign in with your
              authorized division official or administrator account.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <Link to="/register" className="btn-primary">
                Create Citizen Account
              </Link>
              <Link to="/login" className="btn-secondary">
                Sign In to Portal
              </Link>
            </div>
            <p className="mt-4 text-xs text-slate-500">
              Development environment helpline placeholder: <span className="font-semibold text-navy-800">1912</span>.
              Always follow local electricity utility safety guidelines.
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
