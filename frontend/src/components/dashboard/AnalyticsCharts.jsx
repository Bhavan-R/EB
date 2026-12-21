import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const PRIORITY_COLORS = {
  P0: '#dc2626',
  P1: '#d97706',
  P2: '#2563eb',
  P3: '#64748b',
};

export function PriorityBarChart({ data = [] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: '#334e68', fontSize: 12 }} />
          <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 12 }} />
          <Tooltip
            contentStyle={{
              borderRadius: '8px',
              borderColor: '#cbd5e1',
              fontSize: '12px',
            }}
          />
          <Bar dataKey="count" name="Complaints" radius={[6, 6, 0, 0]}>
            {data.map((entry) => (
              <Cell key={entry.priority} fill={PRIORITY_COLORS[entry.priority] || '#2563eb'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryBarChart({ data = [] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
          <XAxis type="number" allowDecimals={false} tick={{ fill: '#64748b', fontSize: 12 }} />
          <YAxis
            type="category"
            dataKey="category"
            width={140}
            tick={{ fill: '#102a43', fontSize: 11 }}
          />
          <Tooltip contentStyle={{ borderRadius: '8px', borderColor: '#cbd5e1', fontSize: '12px' }} />
          <Bar dataKey="count" name="Reports" fill="#1d4ed8" radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SlaStackedChart({ data = [] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="priority" tick={{ fill: '#334e68', fontSize: 12 }} />
          <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 12 }} />
          <Tooltip contentStyle={{ borderRadius: '8px', borderColor: '#cbd5e1', fontSize: '12px' }} />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          <Bar dataKey="within_sla" name="Within SLA" stackId="a" fill="#059669" radius={[0, 0, 0, 0]} />
          <Bar dataKey="breached" name="SLA Breached" stackId="a" fill="#dc2626" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatusPieChart({ data = [] }) {
  const palette = ['#2563eb', '#0b1f33', '#059669', '#d97706', '#6366f1', '#64748b', '#dc2626'];
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="count"
            nameKey="status"
            cx="50%"
            cy="50%"
            innerRadius={52}
            outerRadius={82}
            paddingAngle={2}
          >
            {data.map((_, idx) => (
              <Cell key={idx} fill={palette[idx % palette.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={{ borderRadius: '8px', borderColor: '#cbd5e1', fontSize: '12px' }} />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
