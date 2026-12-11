import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import { IS_MOCK } from '../services/config';
import { resetDb } from '../services/mock/mockDb';
import Button from '../components/ui/Button';
import ConfirmationDialog from '../components/ui/ConfirmationDialog';

function Row({ label, children }) {
  return (
    <div className="flex flex-col gap-1 border-t border-dusk-line py-4 sm:flex-row sm:gap-6">
      <dt className="w-40 shrink-0 text-sm text-smoke">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export default function ProfilePage() {
  const { user, isAdmin, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [confirmReset, setConfirmReset] = useState(false);

  function handleLogout() {
    logout();
    toast.info('You’re logged out.');
    navigate('/');
  }

  function handleReset() {
    resetDb();
    logout();
    setConfirmReset(false);
    toast.info('Demo data reset. Log in again with a demo account.');
    navigate('/login');
  }

  return (
    <section className="mx-auto max-w-3xl px-5 pb-10 pt-12">
      <h1 className="text-6xl sm:text-7xl">Profile</h1>
      <dl className="mt-8">
        <Row label="Name">{user.name}</Row>
        <Row label="Email">{user.email}</Row>
        <Row label="Account type">{isAdmin ? 'Administrator' : 'Customer'}</Row>
      </dl>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button to={isAdmin ? '/admin' : '/bookings'} variant="secondary">
          {isAdmin ? 'Go to admin overview' : 'View my bookings'}
        </Button>
        <Button variant="ghost" onClick={handleLogout}>
          Log out
        </Button>
      </div>

      {IS_MOCK && (
        <div className="mt-12 rounded-[14px] border border-dashed border-amber/40 p-5">
          <h2 className="font-sans text-base font-semibold text-amber">Demo data</h2>
          <p className="mt-1 text-sm text-smoke">
            This build runs on the development mock API. Resetting restores the sample events and bookings.
          </p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={() => setConfirmReset(true)}>
            Reset demo data
          </Button>
        </div>
      )}

      <ConfirmationDialog
        open={confirmReset}
        title="Reset demo data?"
        message="All demo events, accounts and bookings go back to their starting state, and you’ll be logged out."
        confirmLabel="Reset demo data"
        cancelLabel="Keep my data"
        onConfirm={handleReset}
        onCancel={() => setConfirmReset(false)}
      />
    </section>
  );
}
