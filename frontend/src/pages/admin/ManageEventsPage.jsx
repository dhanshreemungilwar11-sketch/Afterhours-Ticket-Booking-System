import { useState } from 'react';
import { CalendarPlus, CalendarX } from 'lucide-react';
import { useAdminEvents } from '../../hooks/useAdminEvents';
import { useToast } from '../../context/ToastContext';
import { deleteEvent } from '../../services/eventService';
import { getErrorMessage } from '../../services/apiError';
import { hasEventStarted } from '../../utils/bookingRules';
import { cn } from '../../utils/format';
import AdminEventTable from '../../components/admin/AdminEventTable';
import AddSeatsModal from '../../components/admin/AddSeatsModal';
import ConfirmationDialog from '../../components/ui/ConfirmationDialog';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import { ListSkeleton } from '../../components/ui/SkeletonLoader';
import Button from '../../components/ui/Button';

const VIEWS = [
  { id: 'upcoming', label: 'Upcoming', match: (e) => !hasEventStarted(e) },
  { id: 'past', label: 'Past', match: (e) => hasEventStarted(e) },
  { id: 'all', label: 'All', match: () => true },
];

export default function ManageEventsPage() {
  const { events, loading, error, reload } = useAdminEvents();
  const toast = useToast();
  const [view, setView] = useState('upcoming');
  const [seatsFor, setSeatsFor] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const visible = events.filter(VIEWS.find((v) => v.id === view).match);

  async function confirmDelete() {
    setDeleting(true);
    try {
      await deleteEvent(toDelete.id);
      toast.success(`${toDelete.name} was deleted.`);
      reload();
    } catch (err) {
      // e.g. 409 EVENT_HAS_BOOKINGS: the server explains why it can't be deleted.
      toast.error(getErrorMessage(err, 'The event could not be deleted.'));
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  }

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display-lg">Manage events</h1>
          <p className="mt-2 text-smoke">Edit details, add seats or remove events.</p>
        </div>
        <Button to="/admin/events/new">
          <CalendarPlus size={18} aria-hidden="true" /> Add event
        </Button>
      </div>

      <div role="group" aria-label="Show events" className="mt-8 flex gap-2">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={view === v.id}
            onClick={() => setView(v.id)}
            className={cn(
              'rounded-full border px-4 py-1.5 text-sm font-medium',
              view === v.id ? 'border-ivory bg-ivory text-ink' : 'border-dusk-line text-smoke hover:text-ivory',
            )}
          >
            {v.label} {!loading && <span className="opacity-60">{events.filter(v.match).length}</span>}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {loading && events.length === 0 ? (
          <ListSkeleton rows={4} />
        ) : error ? (
          <ErrorState title="Events could not load" message={error} onRetry={reload} />
        ) : visible.length === 0 ? (
          <EmptyState icon={CalendarX} title="No events here" message="Add an event to start selling tickets." action={<Button to="/admin/events/new">Add event</Button>} />
        ) : (
          <AdminEventTable events={visible} onAddSeats={setSeatsFor} onDelete={setToDelete} />
        )}
      </div>

      <AddSeatsModal event={seatsFor} onClose={() => setSeatsFor(null)} onAdded={reload} />
      <ConfirmationDialog
        open={Boolean(toDelete)}
        title="Delete this event?"
        message={
          toDelete && (
            <p>
              <strong className="text-ivory">{toDelete.name}</strong> ({toDelete.eventCode}) will be removed for everyone. Events
              with confirmed bookings can’t be deleted.
            </p>
          )
        }
        confirmLabel="Delete event"
        cancelLabel="Keep event"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
