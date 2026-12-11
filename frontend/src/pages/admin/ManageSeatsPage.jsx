import { useState } from 'react';
import { useAdminEvents } from '../../hooks/useAdminEvents';
import { hasEventStarted } from '../../utils/bookingRules';
import { formatDateTime } from '../../utils/format';
import AddSeatsModal from '../../components/admin/AddSeatsModal';
import AvailabilityBadge from '../../components/events/AvailabilityBadge';
import ErrorState from '../../components/ui/ErrorState';
import { ListSkeleton } from '../../components/ui/SkeletonLoader';
import Button from '../../components/ui/Button';

/** Upcoming events, fewest seats first, each with Add seats. */
export default function ManageSeatsPage() {
  const { events, loading, error, reload } = useAdminEvents();
  const [seatsFor, setSeatsFor] = useState(null);
  const upcoming = events.filter((e) => !hasEventStarted(e)).sort((a, b) => a.seatsAvailable - b.seatsAvailable);

  return (
    <section>
      <h1 className="display-lg">Manage seats</h1>
      <p className="mt-2 text-smoke">Upcoming events, with the fewest seats left at the top.</p>

      <div className="mt-8">
        {loading && events.length === 0 ? (
          <ListSkeleton rows={4} />
        ) : error ? (
          <ErrorState title="Events could not load" message={error} onRetry={reload} />
        ) : (
          <ul className="divide-y divide-dusk-line rounded-[14px] border border-dusk-line">
            {upcoming.map((event) => (
              <li key={event.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{event.name}</p>
                  <p className="text-sm text-smoke">{formatDateTime(event.dateTime)}</p>
                </div>
                <AvailabilityBadge event={event} surface="dark" />
                <p className="w-24 text-right">
                  <span className="font-display text-3xl font-extrabold">{event.seatsAvailable}</span>
                  <span className="block text-xs text-smoke">seats left</span>
                </p>
                <Button size="sm" variant="secondary" onClick={() => setSeatsFor(event)}>
                  Add seats
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <AddSeatsModal event={seatsFor} onClose={() => setSeatsFor(null)} onAdded={reload} />
    </section>
  );
}
