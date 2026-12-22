import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, GraduationCap, MessageSquare, Bell, ShieldCheck } from 'lucide-react';
import { useAuthStore } from '../state/authStore';
import { roleHomePath } from '../utils/helpers';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { login, setDemoSession, loading, error } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const user = await login(email, password);
      navigate(roleHomePath(user.role));
    } catch {
      // error handled in store
    }
  };

  const handleDemoLogin = (role) => {
    const demoUsers = {
      student: { id: 5, fullName: 'Aman Verma', email: 'aman.student@driems.edu.in', role: 'student' },
      staff: { id: 2, fullName: 'Rajesh Kumar', email: 'rajesh.it@driems.edu.in', role: 'staff', departmentId: 2 },
      hod: { id: 1, fullName: 'Dr. S. Mohanty (HOD)', email: 'hod@driems.edu.in', role: 'hod' },
    };
    setDemoSession(demoUsers[role]);
    navigate(roleHomePath(role));
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-center px-16 bg-navy-900 text-white">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-semibold">DRIEMS Campus Helpdesk</span>
        </div>

        <h1 className="text-4xl font-bold leading-tight mb-4">
          Your campus support, all in one place.
        </h1>
        <p className="text-slate-300 text-base mb-10 max-w-md">
          Report classroom, Wi-Fi, maintenance, or safety issues in seconds and track live resolution updates.
        </p>

        <ul className="space-y-4 text-sm text-slate-200">
          <li className="flex items-center gap-3"><MessageSquare className="w-4 h-4 text-blue-300" />Automated department routing &amp; live ticket stepper</li>
          <li className="flex items-center gap-3"><Bell className="w-4 h-4 text-blue-300" />Real-time email alerts &amp; 48-hour SLA escalation</li>
          <li className="flex items-center gap-3"><ShieldCheck className="w-4 h-4 text-blue-300" />Secure role-based access for Students, Staff &amp; HOD</li>
        </ul>
      </div>

      <div className="flex items-center justify-center px-6 py-12 bg-white">
        <div className="w-full max-w-md">
          <h2 className="text-2xl font-bold text-slate-900">Welcome back</h2>
          <p className="text-sm text-slate-500 mt-1 mb-8">
            Sign in to your DRIEMS Campus Helpdesk portal
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@driems.edu.in"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm pr-10 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-full bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm transition-colors disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100">
            <p className="text-xs text-slate-400 text-center mb-2">Quick Demo Preview</p>
            <div className="grid grid-cols-3 gap-2">
              {['student', 'staff', 'hod'].map((role) => (
                <button key={role} type="button" onClick={() => handleDemoLogin(role)} className="py-1.5 px-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 capitalize">{role}</button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
