import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Wifi, Wrench, Monitor, Building2, ShieldAlert, ArrowRight, Clock, CheckCircle2 } from 'lucide-react';

const CATEGORIES = [
  { name: 'Classroom Equipment', dept: 'Maintenance', icon: Monitor, color: 'text-blue-600 bg-blue-50' },
  { name: 'IT, Wi-Fi & Labs', dept: 'IT Department', icon: Wifi, color: 'text-teal-600 bg-teal-50' },
  { name: 'Campus Maintenance', dept: 'Maintenance', icon: Wrench, color: 'text-amber-600 bg-amber-50' },
  { name: 'Administrative', dept: 'Admin Office', icon: Building2, color: 'text-indigo-600 bg-indigo-50' },
  { name: 'Safety / Urgent', dept: 'HOD + Maintenance', icon: ShieldAlert, color: 'text-rose-600 bg-rose-50' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-navy-800 text-white flex items-center justify-center font-bold">D</div>
            <span className="font-bold text-lg text-navy-900">DRIEMS Helpdesk</span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#home" className="hover:text-navy-800">Home</a>
            <a href="#about" className="hover:text-navy-800">About</a>
            <a href="#categories" className="hover:text-navy-800">Categories</a>
            <a href="#contact" className="hover:text-navy-800">Contact</a>
          </nav>
          <Link to="/login" className="px-4 py-2 rounded-lg bg-navy-800 text-white text-sm font-medium hover:bg-navy-700">
            Sign In
          </Link>
        </div>
      </header>

      <section id="home" className="py-16 lg:py-24 px-4 bg-gradient-to-b from-slate-50 to-white">
        <div className="max-w-5xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold mb-6">
              <Clock className="w-3.5 h-3.5" /> 48-Hour SLA Escalation Guarantee
            </span>
            <h1 className="text-4xl lg:text-6xl font-extrabold text-navy-900 tracking-tight mb-6">
              Report Campus Issues in <span className="text-blue-600">45 Seconds</span>
            </h1>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto mb-8">
              Centralized issue tracking for DRIEMS Campus. Snap a photo, auto-route to the right department, and track live resolution updates.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link to="/login" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-navy-800 text-white font-semibold hover:bg-navy-700">
                Open Student Portal <ArrowRight className="w-4 h-4" />
              </Link>
              <a href="#categories" className="px-6 py-3 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50">
                View Categories
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      <section id="about" className="py-14 px-4 max-w-6xl mx-auto grid md:grid-cols-3 gap-6">
        {[
          { title: 'Auto-Department Routing', desc: 'Every category maps directly to Maintenance, IT, Admin, or HOD.' },
          { title: 'Real-Time Email Alerts', desc: 'Instant Nodemailer updates on creation, progress, and resolution.' },
          { title: '48-Hour SLA Watcher', desc: 'Unaddressed tickets automatically escalate to HOD in vibrant red.' },
        ].map((item) => (
          <div key={item.title} className="p-6 rounded-2xl border border-slate-200 bg-white">
            <CheckCircle2 className="w-6 h-6 text-teal-600 mb-3" />
            <h3 className="font-bold text-slate-900 mb-1">{item.title}</h3>
            <p className="text-sm text-slate-600">{item.desc}</p>
          </div>
        ))}
      </section>

      <section id="categories" className="py-14 px-4 bg-slate-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold text-navy-900 mb-6 text-center">Supported Issue Categories</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <div key={cat.name} className="p-5 rounded-xl bg-white border border-slate-200">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${cat.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-sm text-slate-900">{cat.name}</h3>
                  <p className="text-xs text-slate-500 mt-1">Routes to: {cat.dept}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer id="contact" className="py-10 px-4 border-t border-slate-200 text-center text-sm text-slate-500">
        <p className="font-semibold text-slate-700">DRIEMS Campus Helpdesk</p>
        <p className="mt-1">Support: helpdesk@driems.edu.in • Escalations: hod@driems.edu.in</p>
      </footer>
    </div>
  );
}
