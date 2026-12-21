import { Download, AlertTriangle } from 'lucide-react';
import AppShell from '../components/common/AppShell';

const KPI_CARDS = [
  { label: 'Open Tickets', value: '128', sub: 'Total', bg: 'bg-blue-500 text-white' },
  { label: 'In Progress', value: '56', sub: 'Avg 6.2h', bg: 'bg-blue-50 text-slate-900 border border-blue-100' },
  { label: 'Resolved', value: '314', sub: '80% SLA', bg: 'bg-emerald-50 text-slate-900 border border-emerald-100' },
  { label: 'Escalated (>48h)', value: '21', sub: 'Action Required', bg: 'bg-red-50 text-red-700 border border-red-200' },
];
const OVERDUE_TICKETS = [
  { id: '#TKT-1042', title: 'Projector lamp blown in Lab 302', dept: 'IT Department', age: '52h', status: 'OPEN' },
  { id: '#TKT-1035', title: 'Exposed wire near Hostel B stairs', dept: 'Maintenance', age: '61h', status: 'ASSIGNED' },
];

export default function HODDashboard() {
  const handleExportCSV = () => {
    const csv = ['TicketID,Title,Department,Age,Status', ...OVERDUE_TICKETS.map((t) => `${t.id},"${t.title}",${t.dept},${t.age},${t.status}`)].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'driems-monthly-sla-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">HOD KPIs &amp; Metrics</h1>
            <p className="text-sm text-slate-500">Campus-wide SLA compliance and overdue escalations</p>
          </div>
          <button onClick={handleExportCSV} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold">
            <Download className="w-4 h-4" /> Download Monthly Report (CSV)
          </button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {KPI_CARDS.map((c) => (
            <div key={c.label} className={`p-5 rounded-2xl ${c.bg}`}>
              <p className="text-xs font-medium opacity-80">{c.label}</p>
              <p className="text-3xl font-bold mt-2">{c.value}</p>
              <p className="text-xs mt-2 opacity-80">{c.sub}</p>
            </div>
          ))}
        </div>
        <div className="bg-white rounded-2xl border border-red-200 p-5 shadow-sm">
          <div className="flex items-center gap-2 text-red-700 font-bold mb-4">
            <AlertTriangle className="w-5 h-5" /> Overdue Tickets (&gt;48 Hours SLA Breach)
          </div>
          <div className="space-y-2">
            {OVERDUE_TICKETS.map((t) => (
              <div key={t.id} className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-xs font-bold text-red-700 mr-2">{t.id}</span>
                  <span className="font-semibold text-sm text-slate-900">{t.title}</span>
                  <p className="text-xs text-red-600 mt-0.5">{t.dept} • Pending {t.age}</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-red-600 text-white text-xs font-bold">ESCALATED</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
