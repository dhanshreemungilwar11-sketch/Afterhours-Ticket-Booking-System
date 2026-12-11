import { SearchX } from 'lucide-react';
import { EventGridSkeleton } from '../ui/SkeletonLoader';
import EmptyState from '../ui/EmptyState';
import ErrorState from '../ui/ErrorState';
import EventCard from './EventCard';

/** Splits date-ordered events into months: "December", then "January 2027" (year shown when it differs). */
function byMonth(events) {
  const thisYear = new Date().getFullYear();
  const groups = [];
  for (const event of events) {
    const date = new Date(event.dateTime);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    let group = groups[groups.length - 1];
    if (!group || group.key !== key) {
      const month = date.toLocaleDateString('en-IN', { month: 'long' });
      group = { key, label: date.getFullYear() === thisYear ? month : `${month} ${date.getFullYear()}`, events: [] };
      groups.push(group);
    }
    group.events.push(event);
  }
  return groups;
}

function Cards({ events, loading, onBook }) {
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

/**
 * Handles the four states of an event list: loading, error, empty and loaded.
 * With `groupByMonth`, date-ordered events are shown under a heading per month.
 */
export default function EventGrid({
  events,
  loading,
  error,
  onRetry,
  onBook,
  emptyTitle,
  emptyMessage,
  emptyAction,
  groupByMonth = false,
}) {
  if (loading && events.length === 0) return <EventGridSkeleton />;
  if (error) return <ErrorState title="Events could not load" message={error} onRetry={onRetry} />;
  if (events.length === 0) {
    return <EmptyState icon={SearchX} title={emptyTitle} message={emptyMessage} action={emptyAction} />;
  }

  if (!groupByMonth) return <Cards events={events} loading={loading} onBook={onBook} />;

  return (
    <div className="space-y-20">
      {byMonth(events).map((group) => (
        <section key={group.key} aria-labelledby={`month-${group.key}`}>
          <div className="mb-8 flex items-baseline justify-between gap-4 border-b border-ink-line pb-4">
            <h2 id={`month-${group.key}`} className="font-display text-4xl font-bold">
              {group.label}
            </h2>
            <p className="text-sm text-ink-muted">
              {group.events.length === 1 ? '1 event' : `${group.events.length} events`}
            </p>
          </div>
          <Cards events={group.events} loading={loading} onBook={onBook} />
        </section>
      ))}
    </div>
  );
}
