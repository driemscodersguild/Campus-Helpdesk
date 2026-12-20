import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../state/authStore';
import { roleHomePath } from '../utils/helpers';

export default function RoleGuard({ allowedRoles, children }) {
  const user = useAuthStore((s) => s.user);
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={roleHomePath(user.role)} replace />;
  }
  return children;
}
