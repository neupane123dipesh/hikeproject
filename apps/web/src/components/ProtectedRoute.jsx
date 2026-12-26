import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="page-loader">
        <span className="spinner" />
        <p>Checking your session…</p>
      </div>
    );
  }

  return user ? children : <Navigate to="/login" state={{ from: `${location.pathname}${location.search}` }} replace />;
}
