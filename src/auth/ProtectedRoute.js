import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

export default function ProtectedRoute({ role }) {
  const { user, loading, profileError, retryProfile } = useAuth();
  const location = useLocation();

  if (loading) return <p role="status">Загружаем профиль…</p>;
  if (profileError) {
    return (
      <main className="page-shell">
        <p role="alert">{profileError}</p>
        <button type="button" onClick={retryProfile}>Повторить</button>
      </main>
    );
  }
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (role && user.role !== role) return <Navigate to="/catalog" replace />;
  return <Outlet />;
}
