import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAppHooks';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { roleHomePath } from '../utils/formatters';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slatebg">
        <LoadingSpinner label="Verifying session…" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={roleHomePath(user.role)} replace />;
  }

  return children;
}
