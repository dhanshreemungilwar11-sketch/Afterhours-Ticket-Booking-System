import { Link } from 'react-router-dom';
import { canBook, getAvailability } from '../../utils/bookingRules';
import { categoryLabel, cn, formatDate, formatPrice, formatTime } from '../../utils/format';
import Button from '../ui/Button';
import EventImage from './EventImage';

const AVAILABILITY_TEXT = {
  few: 'text-warning',
  soldOut: 'text-ink-muted',
  closed: 'text-ink-muted',
  available: 'text-ink-muted',
};

/**
 * An event, led by its photo: when and what, where, then the price and the way to book.
 * Booking is disabled (with the reason in its label) when the event is sold out or has started.
 */
export default function EventCard({ event, onBook }) {
  const { allowed, reason } = canBook(event);
  const { status } = getAvailability(event);
  const nameId = `event-${event.id}-name`;

  let seats = `${event.seatsAvailable} seats left`;
  if (event.seatsAvailable === 1) seats = 'Last seat';
  else if (status === 'few') seats = `Only ${event.seatsAvailable} left`;
  else if (status === 'soldOut') seats = 'Sold out';
  else if (status === 'closed') seats = 'Booking closed';

  return (
    <article className="group flex w-full flex-col" aria-labelledby={nameId}>
      <Link to={`/events/${event.id}`} tabIndex={-1} aria-hidden="true" className="block">
        <EventImage
          event={event}
          width={900}
          decorative
          className="aspect-[4/3] rounded-[10px]"
          imgClassName={cn(
            'transition-transform duration-700 ease-out group-hover:scale-[1.03]',
            !allowed && 'grayscale-[60%] brightness-75',
          )}
        />
      </Link>

      <p className="mt-4 text-sm text-ink-muted">
        {categoryLabel(event.category)}
        <span aria-hidden="true"> · </span>
        <time dateTime={event.dateTime}>
          {formatDate(event.dateTime, { year: undefined })}, {formatTime(event.dateTime)}
        </time>
      </p>
      <h3 id={nameId} className="mt-1.5 font-display text-[1.85rem] font-bold leading-[0.95]">
        <Link to={`/events/${event.id}`} className="transition-colors hover:text-orange focus-visible:text-orange">
          {event.name}
        </Link>
      </h3>
      <p className="mt-2 text-sm text-ink-muted">{event.venue}</p>

      <div className="flex-1" />
      <div className="mt-5 flex items-center justify-between gap-4 border-t border-ink-line pt-4">
        <p className="flex items-baseline gap-3">
          <span className="text-lg font-semibold text-cream">
            {event.ticketPrice === 0 ? 'Free' : formatPrice(event.ticketPrice)}
          </span>
          <span className={cn('text-sm', AVAILABILITY_TEXT[status])}>{seats}</span>
        </p>
        <Button
          variant={allowed ? 'outline' : 'secondary'}
          size="sm"
          onClick={() => onBook(event)}
          disabled={!allowed}
          title={reason ?? undefined}
          aria-label={allowed ? `Book tickets for ${event.name}` : `${event.name}: ${reason}`}
        >
          {allowed ? 'Book' : event.seatsAvailable <= 0 ? 'Sold out' : 'Closed'}
        </Button>
      </div>
    </article>
  );
}
