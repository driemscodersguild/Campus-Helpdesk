import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import PrivateRoute from './routes/PrivateRoute';
import RoleGuard from './routes/RoleGuard';
import ErrorBoundary from './components/common/ErrorBoundary';
import OfflineBanner from './components/common/OfflineBanner';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const Login = lazy(() => import('./pages/Login'));
const ReportTicket = lazy(() => import('./pages/ReportTicket'));
const MyTickets = lazy(() => import('./pages/MyTickets'));
const StaffQueue = lazy(() => import('./pages/StaffQueue'));
const HODDashboard = lazy(() => import('./pages/HODDashboard'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  return (
    <ErrorBoundary>
      <OfflineBanner />
      <BrowserRouter>
      <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Loading DRIEMS Campus Helpdesk...</div>}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/report" element={<PrivateRoute><RoleGuard allowedRoles={['student']}><ReportTicket /></RoleGuard></PrivateRoute>} />
          <Route path="/my-tickets" element={<PrivateRoute><RoleGuard allowedRoles={['student']}><MyTickets /></RoleGuard></PrivateRoute>} />
          <Route path="/staff/queue" element={<PrivateRoute><RoleGuard allowedRoles={['staff', 'hod']}><StaffQueue /></RoleGuard></PrivateRoute>} />
          <Route path="/admin/dashboard" element={<PrivateRoute><RoleGuard allowedRoles={['hod']}><HODDashboard /></RoleGuard></PrivateRoute>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
    </ErrorBoundary>
  );
}
