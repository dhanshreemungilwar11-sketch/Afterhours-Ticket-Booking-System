import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import Button from '../components/ui/Button';

/*
  Only admins get through. This only shapes the UI: the backend still checks
  the role on every admin request, because a hidden page is not security.
*/
export default function AdminRoute() {
  const { isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  if (!isAdmin) {
    return (
      <section className="mx-auto max-w-xl px-5 py-24">
        <ShieldAlert size={36} className="text-flare" aria-hidden="true" />
        <h1 className="mt-4 text-5xl">Admins only</h1>
        <p className="mt-3 text-smoke">
          This area is for event organisers. Your account can browse and book events.
        </p>
        <Button to="/events" className="mt-8">
          Discover events
        </Button>
      </section>
    );
  }
  return <Outlet />;
}
