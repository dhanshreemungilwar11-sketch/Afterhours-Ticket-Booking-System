import { SearchX } from 'lucide-react';
import { EventGridSkeleton } from '../ui/SkeletonLoader';
import EmptyState from '../ui/EmptyState';
import ErrorState from '../ui/ErrorState';
import EventCard from './EventCard';

/** Handles the four states of an event list: loading, error, empty and loaded. */
export default function EventGrid({ events, loading, error, onRetry, onBook, emptyTitle, emptyMessage, emptyAction }) {
  if (loading && events.length === 0) return <EventGridSkeleton />;
  if (error) return <ErrorState title="Events could not load" message={error} onRetry={onRetry} />;
  if (events.length === 0) {
    return <EmptyState icon={SearchX} title={emptyTitle} message={emptyMessage} action={emptyAction} />;
  }

  return (
    <ul className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3" aria-busy={loading}>
      {events.map((event) => (
        <li key={event.id} className={loading ? 'flex opacity-60 transition-opacity' : 'flex transition-opacity'}>
          <EventCard event={event} onBook={onBook} />
        </li>
      ))}
    </ul>
  );
}
