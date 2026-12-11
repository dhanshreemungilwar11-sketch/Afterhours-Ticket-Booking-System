import { useState } from 'react';
import { Ticket } from 'lucide-react';
import { useBookings } from '../hooks/useBookings';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/apiError';
import { hasEventStarted } from '../utils/bookingRules';
import { cn, formatPrice } from '../utils/format';
import BookingCard from '../components/booking/BookingCard';
import ConfirmationDialog from '../components/ui/ConfirmationDialog';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import { ListSkeleton } from '../components/ui/SkeletonLoader';
import Button from '../components/ui/Button';

const TABS = [
  { id: 'all', label: 'All', match: () => true },
  { id: 'upcoming', label: 'Upcoming', match: (b) => b.status === 'CONFIRMED' && !hasEventStarted(b.event) },
  { id: 'past', label: 'Past', match: (b) => b.status === 'CONFIRMED' && hasEventStarted(b.event) },
  { id: 'cancelled', label: 'Cancelled', match: (b) => b.status === 'CANCELLED' },
];

export default function MyBookingsPage() {
  const { bookings, loading, error, reload, cancel } = useBookings();
  const toast = useToast();
  const [tab, setTab] = useState('all');
  const [pending, setPending] = useState(null); // booking waiting for confirmation
  const [cancelling, setCancelling] = useState(false);

  const visible = bookings.filter(TABS.find((t) => t.id === tab).match);

  async function confirmCancel() {
    setCancelling(true);
    try {
      const updated = await cancel(pending.id);
      toast.success(`Booking ${updated.bookingRef} cancelled. ${updated.tickets} ticket${updated.tickets === 1 ? '' : 's'} released.`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'The booking could not be cancelled.'));
      reload(); // the booking may have changed on the server (already cancelled, event started)
    } finally {
      setCancelling(false);
      setPending(null);
    }
  }

  return (
    <section className="mx-auto max-w-5xl px-5 pb-10 pt-12">
      <h1 className="text-6xl sm:text-7xl">My bookings</h1>
      <p className="mt-2 text-smoke">Every ticket you’ve booked, including cancelled ones.</p>

      <div role="tablist" aria-label="Filter bookings" className="mt-8 flex gap-1 overflow-x-auto border-b border-dusk-line">
        {TABS.map((t) => {
          const count = bookings.filter(t.match).length;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                '-mb-px shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition-colors',
                active ? 'border-flare text-ivory' : 'border-transparent text-smoke hover:text-ivory',
              )}
            >
              {t.label} <span className="text-smoke">{loading ? '' : count}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-8" role="tabpanel">
        {loading && bookings.length === 0 ? (
          <ListSkeleton />
        ) : error ? (
          <ErrorState title="Your bookings could not load" message={error} onRetry={reload} />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={Ticket}
            title={tab === 'all' ? 'No bookings yet' : `No ${TABS.find((t) => t.id === tab).label.toLowerCase()} bookings`}
            message={tab === 'all' ? 'When you book tickets, they’ll show up here.' : 'Bookings move between these tabs as events happen.'}
            action={<Button to="/events">Discover events</Button>}
          />
        ) : (
          <ul className="space-y-5">
            {visible.map((booking) => (
              <li key={booking.id}>
                <BookingCard booking={booking} onCancel={setPending} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmationDialog
        open={Boolean(pending)}
        title="Cancel this booking?"
        message={
          pending && (
            <p>
              Your {pending.tickets} ticket{pending.tickets === 1 ? '' : 's'} for <strong className="text-ivory">{pending.event.name}</strong>{' '}
              ({formatPrice(pending.totalPrice)}) will be released to other people. This can’t be undone.
            </p>
          )
        }
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        loading={cancelling}
        onConfirm={confirmCancel}
        onCancel={() => setPending(null)}
      />
    </section>
  );
}
