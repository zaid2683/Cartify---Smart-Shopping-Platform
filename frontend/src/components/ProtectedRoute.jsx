import { Navigate, useLocation } from 'react-router-dom';
import { useStoreState } from 'easy-peasy';

export default function ProtectedRoute({ children, roles = [] }) {
  const { isAuthenticated, user } = useStoreState((s) => ({
    isAuthenticated: s.isAuthenticated,
    user: s.user,
  }));
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles.length > 0 && user && !roles.includes(user.role)) {
    if (user.role === 'admin') return children;
    if (user.role === 'seller' && roles.includes('seller')) return children;
    return <Navigate to="/" replace />;
  }

  return children;
}
