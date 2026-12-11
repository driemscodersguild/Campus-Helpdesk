export const STATUS_COLORS = {
  OPEN: 'bg-blue-100 text-blue-700 border-blue-200',
  ASSIGNED: 'bg-indigo-100 text-indigo-700 border-indigo-200',
  IN_PROGRESS: 'bg-amber-100 text-amber-700 border-amber-200',
  RESOLVED: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  CLOSED: 'bg-slate-100 text-slate-700 border-slate-200',
  REOPENED: 'bg-purple-100 text-purple-700 border-purple-200',
  ESCALATED: 'bg-red-100 text-red-700 border-red-200',
};

export const PRIORITY_COLORS = {
  LOW: 'bg-emerald-50 text-emerald-700',
  MEDIUM: 'bg-amber-50 text-amber-700',
  HIGH: 'bg-rose-50 text-rose-700',
  CRITICAL: 'bg-red-100 text-red-800 font-semibold',
};

export function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function isOverdue48h(createdAt, status) {
  if (!['OPEN', 'ASSIGNED'].includes(status)) return false;
  const ageMs = Date.now() - new Date(createdAt).getTime();
  return ageMs >= 48 * 60 * 60 * 1000;
}

export function roleHomePath(role) {
  if (role === 'student') return '/my-tickets';
  if (role === 'staff') return '/staff/queue';
  if (role === 'hod') return '/admin/dashboard';
  return '/';
}
