import { useState } from 'react';
import { Bell } from 'lucide-react';

const DEMO_NOTIFS = [
  { id: 1, title: 'Ticket #TKT-1042 Updated', message: 'Status changed to IN_PROGRESS', unread: true },
  { id: 2, title: '48h SLA Alert', message: 'Ticket #TKT-1035 escalated to HOD', unread: true },
];

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(DEMO_NOTIFS);
  const unreadCount = items.filter((n) => n.unread).length;

  const markAllRead = () => setItems((prev) => prev.map((n) => ({ ...n, unread: false })));

  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Notifications">
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl border border-slate-200 shadow-lg p-3 z-50">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-800">Notifications</span>
            {unreadCount > 0 && (
              <button onClick={markAllRead} className="text-[11px] text-blue-600 hover:underline">Mark all read</button>
            )}
          </div>
          <div className="space-y-2">
            {items.map((n) => (
              <div key={n.id} className={`p-2 rounded-lg text-xs ${n.unread ? 'bg-blue-50' : 'bg-slate-50'}`}>
                <p className="font-semibold text-slate-800">{n.title}</p>
                <p className="text-slate-500">{n.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
