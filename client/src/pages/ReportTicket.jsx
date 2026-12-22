import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, AlertCircle, CheckCircle2 } from 'lucide-react';
import AppShell from '../components/common/AppShell';
import { useTicketStore } from '../state/ticketStore';

const DEFAULT_CATEGORIES = [
  { id: 1, name: 'Projector / AV System Malfunction', departmentName: 'IT Department', defaultPriority: 'HIGH' },
  { id: 2, name: 'Hostel / Lab Wi-Fi Dead', departmentName: 'IT Department', defaultPriority: 'HIGH' },
  { id: 3, name: 'Classroom AC / Fan / Light Failure', departmentName: 'Maintenance', defaultPriority: 'MEDIUM' },
  { id: 4, name: 'Restroom Pipe Leak / Door Lock', departmentName: 'Maintenance', defaultPriority: 'MEDIUM' },
  { id: 5, name: 'Fee Receipt / ID Card / Bonafide', departmentName: 'Admin Office', defaultPriority: 'LOW' },
  { id: 6, name: 'Safety / Urgent Electrical Hazard', departmentName: 'HOD + Maintenance', defaultPriority: 'CRITICAL' },
];

export default function ReportTicket() {
  const { categories, fetchCategories, createTicket, loading } = useTicketStore();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('1');
  const [room, setRoom] = useState('');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState(null);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  const list = categories.length > 0 ? categories : DEFAULT_CATEGORIES;
  const selectedCat = list.find((c) => String(c.id) === String(categoryId));

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      return setError('Only JPEG, PNG, or WebP images are allowed.');
    }
    if (file.size > 5 * 1024 * 1024) return setError('Photo must be under 5 MB.');
    setError('');
    setPhoto(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (title.trim().length < 5) return setError('Title must be at least 5 characters.');
    if (description.trim().length < 10) return setError('Description must be at least 10 characters.');

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('categoryId', categoryId);
    formData.append('room', room.trim());
    formData.append('description', description.trim());
    if (photo) formData.append('photo', photo);

    try {
      await createTicket(formData);
      setSuccessMsg('Ticket submitted and auto-routed! Redirecting...');
      setTimeout(() => navigate('/my-tickets'), 1200);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Report a Campus Issue</h1>
          <p className="text-sm text-slate-500 mt-1">Daily limit: maximum 5 tickets per student per day.</p>
        </div>
        {error && (
          <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}
        {successMsg && (
          <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {successMsg}
          </div>
        )}
        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-sm">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Issue Title</label>
            <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Projector lamp blown in Lab 302" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Category</label>
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600">
                {list.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Room / Location</label>
              <input type="text" required value={room} onChange={(e) => setRoom(e.target.value)} placeholder="e.g., Lab 302, CS Block" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600" />
            </div>
          </div>
          {selectedCat && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
              <span>Auto-routes to: <strong className="text-slate-900">{selectedCat.departmentName}</strong></span>
              <span>Default Priority: <strong className="text-slate-900">{selectedCat.defaultPriority}</strong></span>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
            <textarea rows={4} required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the issue clearly..." className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Photo Evidence (Optional, Max 5MB)</label>
            <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-slate-200 hover:border-blue-400 cursor-pointer text-sm text-slate-600">
              <Camera className="w-4 h-4 text-blue-600" />
              {photo ? photo.name : 'Tap to upload JPEG, PNG, or WebP'}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} className="hidden" />
            </label>
          </div>
          <button type="submit" disabled={loading} className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm disabled:opacity-60">
            {loading ? 'Submitting Ticket...' : 'Submit Ticket'}
          </button>
        </form>
      </div>
    </AppShell>
  );
}
