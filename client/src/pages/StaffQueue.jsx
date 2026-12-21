import { useState } from 'react';
import AppShell from '../components/common/AppShell';
import { STATUS_COLORS, PRIORITY_COLORS, formatDate, isOverdue48h } from '../utils/helpers';

const INITIAL_QUEUE = [
  { id: 1042, ticketCode: '000936', title: 'Projector Not Responding in Lab 302', studentName: 'Aman Verma', priority: 'HIGH', status: 'OPEN', assignedTo: 'Unassigned', createdAt: new Date(Date.now() - 52 * 3600000).toISOString() },
  { id: 1043, ticketCode: '000937', title: 'Facing network connectivity issues in CS Block', studentName: 'Priya Roy', priority: 'CRITICAL', status: 'ASSIGNED', assignedTo: 'Rajesh Kumar', createdAt: new Date(Date.now() - 5 * 3600000).toISOString() },
  { id: 1044, ticketCode: '000938', title: 'AC not cooling in Seminar Hall 2', studentName: 'Vikram Singh', priority: 'MEDIUM', status: 'IN_PROGRESS', assignedTo: 'Sanjay Joshi', createdAt: new Date(Date.now() - 12 * 3600000).toISOString() },
];

export default function StaffQueue() {
  const [tickets, setTickets] = useState(INITIAL_QUEUE);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [search, setSearch] = useState('');

  const updateStatus = (id, nextStatus) => {
    setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, status: nextStatus } : t)));
  };

  const filtered = tickets.filter((t) => {
    const matchesTab = filterStatus === 'ALL' || t.status === filterStatus;
    const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase()) || t.ticketCode.includes(search);
    return matchesTab && matchesSearch;
  });

  return (
    <AppShell searchQuery={search} onSearchChange={setSearch}>
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <h1 className="text-2xl font-bold text-slate-900">All Tickets ({filtered.length})</h1>
          <div className="flex gap-2">
            {['ALL', 'OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED'].map((tab) => (
              <button key={tab} onClick={() => setFilterStatus(tab)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${filterStatus === tab ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                {tab.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-sm">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-blue-50/70 text-slate-600 text-xs uppercase border-b border-slate-200">
                <th className="py-3 px-4">Ticket ID</th><th className="py-3 px-4">Title</th><th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Priority</th><th className="py-3 px-4">Status</th><th className="py-3 px-4">Assigned To</th>
                <th className="py-3 px-4">Created At</th><th className="py-3 px-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((t) => {
                const overdue = isOverdue48h(t.createdAt, t.status);
                return (
                  <tr key={t.id} className={overdue ? 'bg-red-50/80 hover:bg-red-100/70' : 'hover:bg-slate-50'}>
                    <td className="py-3 px-4 font-mono text-blue-600 font-semibold">{t.ticketCode}</td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {t.title}
                      {overdue && <span className="ml-2 text-[10px] font-bold px-2 py-0.5 rounded bg-red-600 text-white">&gt;48h OVERDUE</span>}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{t.studentName}</td>
                    <td className="py-3 px-4"><span className={`text-xs px-2.5 py-0.5 rounded-full ${PRIORITY_COLORS[t.priority]}`}>{t.priority}</span></td>
                    <td className="py-3 px-4"><span className={`text-xs px-2.5 py-0.5 rounded-full border ${STATUS_COLORS[t.status]}`}>{t.status}</span></td>
                    <td className="py-3 px-4 text-slate-600">{t.assignedTo}</td>
                    <td className="py-3 px-4 text-xs text-slate-500">{formatDate(t.createdAt)}</td>
                    <td className="py-3 px-4">
                      <select value={t.status} onChange={(e) => updateStatus(t.id, e.target.value)} className="text-xs border border-slate-200 rounded-lg px-2 py-1 bg-white">
                        <option value="OPEN">OPEN</option><option value="ASSIGNED">ASSIGNED</option>
                        <option value="IN_PROGRESS">IN_PROGRESS</option><option value="RESOLVED">RESOLVED</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
