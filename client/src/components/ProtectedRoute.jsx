import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import Spinner from './Spinner.jsx';

export default function ProtectedRoute() {
  const { status, isLoggedIn } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <Spinner />;
  if (!isLoggedIn) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return <Outlet />;
}
