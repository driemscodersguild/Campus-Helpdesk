import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../state/authStore';

export default function PrivateRoute({ children }) {
  const token = useAuthStore((s) => s.token);
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
}
