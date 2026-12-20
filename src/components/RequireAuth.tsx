import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '@/lib/authContext';

function Notice({ children }: { children: ReactNode }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
      <p className="text-center text-muted">{children}</p>
    </section>
  );
}

export default function RequireAuth({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const { session, loading, isAdmin, isDeactivated } = useAuth();
  const location = useLocation();

  if (loading) return <Notice>Loading...</Notice>;

  if (!session) {
    return <Navigate to="/login" state={{ from: location.pathname + location.hash }} replace />;
  }

  if (isDeactivated) {
    return <Notice>Your membership is deactivated. Please contact your trainer.</Notice>;
  }

  if (admin && !isAdmin) return <Navigate to="/diet" replace />;

  return <>{children}</>;
}
