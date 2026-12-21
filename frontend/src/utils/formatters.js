export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatSlaCountdown(slaDueAt, status, slaBreached) {
  if (status === 'Resolved' || status === 'Closed') {
    return slaBreached ? 'Resolved (SLA Missed)' : 'Resolved within SLA';
  }
  if (!slaDueAt) return 'Not set';
  const diffMs = new Date(slaDueAt).getTime() - Date.now();
  const absHours = Math.abs(diffMs) / 3600000;
  if (diffMs < 0 || slaBreached) {
    return `Breached (${absHours.toFixed(1)}h overdue)`;
  }
  if (absHours < 1) {
    return `${Math.max(1, Math.round(diffMs / 60000))}m remaining`;
  }
  return `${absHours.toFixed(1)}h remaining`;
}

export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const detail = error?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((d) => d.msg || String(d)).join('; ');
  }
  return error?.message || fallback;
}

export function roleHomePath(role) {
  if (role === 'admin') return '/admin';
  if (role === 'official') return '/official';
  return '/dashboard';
}
