export default function StatCard({ label, value, subtitle, icon: Icon, accent = 'blue' }) {
  const accents = {
    blue: 'bg-electric-50 text-electric-700 border-electric-100',
    navy: 'bg-navy-50 text-navy-800 border-navy-100',
    red: 'bg-red-50 text-red-700 border-red-100',
    amber: 'bg-amber-50 text-amber-700 border-amber-100',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  };
  return (
    <div className="surface-card flex items-start justify-between p-5 transition-shadow hover:shadow-card-hover">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        <p className="mt-2 font-display text-2xl font-bold text-navy-900 tabular-nums">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
      </div>
      {Icon && (
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${accents[accent] || accents.blue}`}>
          <Icon className="h-5 w-5" />
        </div>
      )}
    </div>
  );
}
