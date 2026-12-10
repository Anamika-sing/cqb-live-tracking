import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ role, children }) {
  const { user, token } = useAuth();
  if (!token || !user) return <Navigate to={`/login/${role}`} replace />;
  if (user.role !== role) return <Navigate to="/" replace />;
  return children;
}