import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Clock, MapPin, Tag, Users } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { getEvent } from '../services/eventService';
import { categoryLabel, formatDate, formatPrice, formatTime } from '../utils/format';
import EventArt from '../components/events/EventArt';
import AvailabilityBadge from '../components/events/AvailabilityBadge';
import BookingPanel from '../components/booking/BookingPanel';
import ErrorState from '../components/ui/ErrorState';
import { SkeletonBlock } from '../components/ui/SkeletonLoader';

function Detail({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-4 border-t border-dusk-line py-4">
      <Icon size={20} className="mt-0.5 shrink-0 text-flare" aria-hidden="true" />
      <div>
        <dt className="text-sm text-smoke">{label}</dt>
        <dd className="mt-0.5 text-lg">{children}</dd>
      </div>
    </div>
  );
}

export default function EventDetailsPage() {
  const { id } = useParams();
  const { data: event, error, loading, reload } = useApi(() => getEvent(id), [id]);

  if (loading && !event) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-5 py-10" role="status" aria-label="Loading event">
        <SkeletonBlock className="h-72 w-full rounded-[20px]" />
        <SkeletonBlock className="h-14 w-2/3" />
        <SkeletonBlock className="h-40 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16">
        <ErrorState title="This event could not load" message={error} onRetry={reload} />
        <Link to="/events" className="mt-6 inline-block font-semibold text-flare hover:underline">
          Back to all events
        </Link>
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-7xl px-5 pb-10 pt-6">
      <Link to="/events" className="inline-flex items-center gap-2 text-sm text-smoke hover:text-ivory">
        <ArrowLeft size={16} aria-hidden="true" /> All events
      </Link>

      <div className="relative mt-4 h-56 overflow-hidden rounded-[20px] sm:h-80">
        <EventArt event={event} className="absolute inset-0 size-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-midnight via-midnight/30 to-transparent" />
      </div>

      <div className="relative -mt-20 grid gap-10 lg:grid-cols-[1fr_400px] lg:gap-14">
        <div className="pt-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-ivory px-3 py-1 text-sm font-medium text-ink">{categoryLabel(event.category)}</span>
            <AvailabilityBadge event={event} surface="dark" />
          </div>
          <h1 className="mt-4 text-6xl sm:text-7xl">{event.name}</h1>

          <dl className="mt-8 max-w-xl">
            <Detail icon={CalendarDays} label="Date">
              <time dateTime={event.dateTime}>{formatDate(event.dateTime, { weekday: 'long', month: 'long' })}</time>
            </Detail>
            <Detail icon={Clock} label="Starts at">{formatTime(event.dateTime)}</Detail>
            <Detail icon={MapPin} label="Venue">{event.venue}</Detail>
            <Detail icon={Users} label="Seats available">
              {event.seatsAvailable > 0 ? event.seatsAvailable : 'None left'}
            </Detail>
            <Detail icon={Tag} label="Event code">{event.eventCode}</Detail>
          </dl>
        </div>

        <aside aria-label="Book tickets" className="lg:pt-24">
          <div className="ticket p-6 lg:sticky lg:top-24" style={{ '--notch-at': '96px' }}>
            <p className="text-sm text-ink-soft">Ticket price</p>
            <p className="font-display text-5xl leading-none font-extrabold">
              {event.ticketPrice === 0 ? 'Free' : formatPrice(event.ticketPrice)}
            </p>
            <div className="tear-line -mx-2 mb-6 mt-7" aria-hidden="true" />
            <BookingPanel event={event} onBooked={reload} onStale={reload} />
          </div>
        </aside>
      </div>
    </article>
  );
}
