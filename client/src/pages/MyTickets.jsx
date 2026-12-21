import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Clock, CheckCircle2, X, RotateCcw } from 'lucide-react';
import AppShell from '../components/common/AppShell';
import { useTicketStore } from '../state/ticketStore';
import { STATUS_COLORS, PRIORITY_COLORS, formatDate } from '../utils/helpers';

const DEMO_TICKETS = [
  { id: 1042, ticketCode: 'TKT-2026-1042', title: 'Projector lamp blown in Lab 302', room: 'Lab 302, CS Block', departmentName: 'IT Department', priority: 'HIGH', status: 'IN_PROGRESS', createdAt: new Date(Date.now() - 4 * 3600000).toISOString() },
  { id: 1039, ticketCode: 'TKT-2026-1039', title: 'Hostel Block B Wi-Fi router down', room: 'Hostel B, 2nd Floor', departmentName: 'IT Department', priority: 'HIGH', status: 'RESOLVED', createdAt: new Date(Date.now() - 28 * 3600000).toISOString() },
];
const STEPS = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED'];

export default function MyTickets() {
  const { tickets, fetchMyTickets } = useTicketStore();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => { fetchMyTickets(); }, [fetchMyTickets]);

  const list = (tickets.length > 0 ? tickets : DEMO_TICKETS).filter(
    (t) => t.title.toLowerCase().includes(search.toLowerCase()) || t.ticketCode?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppShell searchQuery={search} onSearchChange={setSearch}>
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Tickets</h1>
            <p className="text-sm text-slate-500">Track live status, SLA timer, and technician updates</p>
          </div>
          <Link to="/report" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">
            <Plus className="w-4 h-4" /> Create New Ticket
          </Link>
        </div>

        <div className="space-y-3">
          {list.map((t) => (
            <div key={t.id} onClick={() => setSelected(t)} className="bg-white p-4 rounded-xl border border-slate-200 hover:border-blue-300 cursor-pointer flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-mono font-semibold text-blue-600">{t.ticketCode}</span>
                  <span className={`text-[11px] px-2 py-0.5 rounded-full ${PRIORITY_COLORS[t.priority] || ''}`}>{t.priority}</span>
                </div>
                <h3 className="font-semibold text-slate-900">{t.title}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{t.room} • {t.departmentName} • {formatDate(t.createdAt)}</p>
              </div>
              <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${STATUS_COLORS[t.status] || ''}`}>{t.status}</span>
            </div>
          ))}
        </div>

        {selected && (
          <div className="fixed inset-0 z-40 bg-slate-900/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-slate-900">Ticket Details - {selected.ticketCode}</h2>
                <button onClick={() => setSelected(null)} className="p-1 text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
              </div>
              <p className="text-sm font-medium text-slate-800 mb-5">{selected.title}</p>
              <div className="grid grid-cols-4 gap-2 mb-6">
                {STEPS.map((step, idx) => {
                  const done = idx <= Math.max(0, STEPS.indexOf(selected.status));
                  return (
                    <div key={step} className="text-center">
                      <div className={`w-8 h-8 mx-auto rounded-full flex items-center justify-center text-xs font-bold mb-1 ${done ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'}`}>
                        {done ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                      </div>
                      <p className="text-[11px] font-medium text-slate-600">{step.replace('_', ' ')}</p>
                    </div>
                  );
                })}
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 mb-5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                  <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-teal-600" /> 48h SLA Timer</span>
                  <span className="text-teal-700">On Track</span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden"><div className="h-full bg-teal-600 w-1/3 rounded-full" /></div>
              </div>
              {selected.status === 'RESOLVED' && (
                <button onClick={() => setSelected(null)} className="w-full py-2.5 rounded-xl border border-purple-200 bg-purple-50 text-purple-700 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-purple-100">
                  <RotateCcw className="w-4 h-4" /> Reopen Ticket
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
