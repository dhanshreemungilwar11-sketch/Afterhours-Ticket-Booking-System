import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus } from 'lucide-react';
import { useAdminEvents } from '../../hooks/useAdminEvents';
import { getAvailability, hasEventStarted } from '../../utils/bookingRules';
import { formatDateTime } from '../../utils/format';
import StatCard from '../../components/admin/StatCard';
import AddSeatsModal from '../../components/admin/AddSeatsModal';
import AvailabilityBadge from '../../components/events/AvailabilityBadge';
import ErrorState from '../../components/ui/ErrorState';
import { SkeletonBlock } from '../../components/ui/SkeletonLoader';
import Button from '../../components/ui/Button';

/** Admin overview. Every number is computed from GET /api/events?includePast=true; nothing is made up. */
export default function AdminOverviewPage() {
  const { events, loading, error, reload } = useAdminEvents();
  const [seatsFor, setSeatsFor] = useState(null);

  const upcoming = events.filter((e) => !hasEventStarted(e));
  const soldOut = upcoming.filter((e) => e.seatsAvailable <= 0);
  const needsAttention = upcoming.filter((e) => ['soldOut', 'few'].includes(getAvailability(e).status));
  const seatsOnSale = upcoming.reduce((sum, e) => sum + e.seatsAvailable, 0);

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display-lg">Overview</h1>
          <p className="mt-2 text-smoke">How your events are doing right now.</p>
        </div>
        <Button to="/admin/events/new">
          <CalendarPlus size={18} aria-hidden="true" /> Add event
        </Button>
      </div>

      {error ? (
        <div className="mt-8">
          <ErrorState title="Events could not load" message={error} onRetry={reload} />
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-2 gap-4 xl:grid-cols-4">
            {loading && events.length === 0 ? (
              Array.from({ length: 4 }, (_, i) => <SkeletonBlock key={i} className="h-32" />)
            ) : (
              <>
                <StatCard label="Total events" value={events.length} note="Including past events" />
                <StatCard label="Upcoming events" value={upcoming.length} />
                <StatCard label="Seats on sale" value={seatsOnSale.toLocaleString('en-IN')} note="Across upcoming events" />
                <StatCard label="Sold out" value={soldOut.length} note="Upcoming events with no seats left" />
              </>
            )}
          </div>

          <div className="mt-12">
            <h2 className="display-md">Needs attention</h2>
            <p className="mt-1 text-sm text-smoke">Upcoming events that are sold out or have fewer than 20 seats left.</p>
            {!loading && needsAttention.length === 0 ? (
              <p className="mt-5 rounded-[14px] border border-dashed border-dusk-line px-5 py-8 text-smoke">
                Every upcoming event has plenty of seats.
              </p>
            ) : (
              <ul className="mt-5 divide-y divide-dusk-line rounded-[14px] border border-dusk-line">
                {needsAttention.map((event) => (
                  <li key={event.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                    <div className="min-w-0">
                      <Link to={`/events/${event.id}`} className="font-semibold hover:text-flare">
                        {event.name}
                      </Link>
                      <p className="text-sm text-smoke">{formatDateTime(event.dateTime)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <AvailabilityBadge event={event} surface="dark" />
                      <span className="text-sm text-smoke">{event.seatsAvailable} left</span>
                      <Button size="sm" variant="secondary" onClick={() => setSeatsFor(event)}>
                        Add seats
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-12">
            <div className="flex items-end justify-between gap-4">
              <h2 className="display-md">Coming up</h2>
              <Link to="/admin/events" className="text-sm font-semibold text-flare hover:underline">
                Manage all events
              </Link>
            </div>
            <ul className="mt-5 divide-y divide-dusk-line rounded-[14px] border border-dusk-line">
              {upcoming.slice(0, 5).map((event) => (
                <li key={event.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div>
                    <p className="font-semibold">{event.name}</p>
                    <p className="text-sm text-smoke">{formatDateTime(event.dateTime)}, {event.venue}</p>
                  </div>
                  <Link to={`/admin/events/${event.id}/edit`} className="text-sm text-smoke hover:text-ivory">
                    Edit
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}

      <AddSeatsModal event={seatsFor} onClose={() => setSeatsFor(null)} onAdded={reload} />
    </section>
  );
}
