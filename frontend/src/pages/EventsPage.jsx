import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import { useEvents } from '../hooks/useEvents';
import SearchBar from '../components/events/SearchBar';
import CategoryTabs from '../components/events/CategoryTabs';
import FilterPanel, { validateFilters } from '../components/events/FilterPanel';
import EventGrid from '../components/events/EventGrid';
import Button from '../components/ui/Button';
import BookingModal from '../components/booking/BookingModal';

const FILTER_KEYS = ['q', 'venue', 'category', 'from', 'to', 'minPrice', 'maxPrice'];
const ADVANCED_KEYS = ['venue', 'from', 'to', 'minPrice', 'maxPrice'];

/** Removes filters that failed validation so an invalid range never reaches the API. */
function withoutInvalid(filters, errors) {
  const next = { ...filters };
  if (errors.minPrice || errors.maxPrice) {
    next.minPrice = '';
    next.maxPrice = '';
  }
  if (errors.to) {
    next.from = '';
    next.to = '';
  }
  return next;
}

function resultSummary(count, searching) {
  const events = count === 1 ? '1 event' : `${count} events`;
  if (!searching) return events;
  return `${events} ${count === 1 ? 'matches' : 'match'} your filters`;
}

/**
 * The discovery dashboard. Every filter lives in the URL (?category=concert&q=jazz),
 * so a search can be shared or bookmarked, and Back works as expected.
 */
export default function EventsPage() {
  const [params, setParams] = useSearchParams();

  const filters = useMemo(() => Object.fromEntries(FILTER_KEYS.map((key) => [key, params.get(key) ?? ''])), [params]);
  const errors = validateFilters(filters);
  const activeAdvanced = ADVANCED_KEYS.filter((key) => filters[key]).length;
  const [showFilters, setShowFilters] = useState(activeAdvanced > 0);
  const [bookingEvent, setBookingEvent] = useState(null);

  const { events, loading, error, reload, searching } = useEvents(withoutInvalid(filters, errors));

  function update(next) {
    const clean = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== ''));
    setParams(clean, { replace: true });
  }

  const clearFilters = () => setParams({}, { replace: true });
  const hasAnyFilter = FILTER_KEYS.some((key) => filters[key]);

  return (
    <section className="mx-auto max-w-7xl px-5 pb-10 pt-12">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="display-lg">Discover events</h1>
          <p className="mt-2 text-smoke">Upcoming concerts, conferences, sports and theatre.</p>
        </div>
      </header>

      <div className="mt-8 space-y-4">
        <SearchBar value={filters.q} onChange={(q) => update({ ...filters, q })} loading={loading && searching} />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CategoryTabs value={filters.category} onChange={(category) => update({ ...filters, category })} />
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              aria-controls="more-filters"
            >
              <SlidersHorizontal size={16} aria-hidden="true" />
              {showFilters ? 'Hide filters' : 'More filters'}
              {activeAdvanced > 0 && (
                <span className="rounded-full bg-flare px-1.5 text-xs text-ink">{activeAdvanced}</span>
              )}
            </Button>
            {hasAnyFilter && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            )}
          </div>
        </div>
        {showFilters && (
          <div id="more-filters" className="rounded-[14px] border border-dusk-line bg-dusk/50 p-5">
            <FilterPanel filters={filters} onChange={update} errors={errors} />
          </div>
        )}
      </div>

      <p className="mb-5 mt-8 text-sm text-smoke" aria-live="polite">
        {!loading && !error && resultSummary(events.length, searching)}
      </p>

      <EventGrid
        groupByMonth
        events={events}
        loading={loading}
        error={error}
        onRetry={reload}
        onBook={setBookingEvent}
        emptyTitle={searching ? 'No events match your filters' : 'No upcoming events yet'}
        emptyMessage={searching ? 'Try a different name, a wider date range or a higher max price.' : 'New events are added often. Check back soon.'}
        emptyAction={
          searching ? (
            <Button variant="secondary" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : null
        }
      />

      {/* After a booking (or a stale-seat error) reload so seat counts match the server. */}
      <BookingModal event={bookingEvent} onClose={() => setBookingEvent(null)} onBooked={reload} onStale={reload} />
    </section>
  );
}
