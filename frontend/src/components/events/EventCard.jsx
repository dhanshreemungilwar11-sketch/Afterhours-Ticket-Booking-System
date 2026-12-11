import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { canBook } from '../../utils/bookingRules';
import { categoryLabel, dateParts, formatPrice, formatTime } from '../../utils/format';
import Button from '../ui/Button';
import EventArt from './EventArt';
import AvailabilityBadge from './AvailabilityBadge';

/**
 * An event as a printed ticket: poster on top, details in the middle, and a
 * tear-off stub with the price and the Book button. The Book button is
 * disabled (with the reason shown) when the event is sold out or has started.
 */
export default function EventCard({ event, onBook }) {
  const { allowed, reason } = canBook(event);
  const { day, month, weekday } = dateParts(event.dateTime);
  const seatsText = event.seatsAvailable === 1 ? '1 seat left' : `${event.seatsAvailable} seats left`;

  return (
    <article className="ticket flex w-full flex-col" style={{ '--notch-at': 'calc(100% - 76px)' }} aria-labelledby={`event-${event.id}-name`}>
      <div className="relative h-40 overflow-hidden rounded-t-[14px]">
        <EventArt event={event} className="size-full" />
        <span className="absolute left-3 top-3 rounded-full bg-ink/80 px-2.5 py-1 text-xs font-medium text-ivory">
          {categoryLabel(event.category)}
        </span>
        <span className="absolute right-3 top-3 rounded-md bg-ivory/90 px-2 py-0.5 font-mono text-[0.7rem] text-ink" title="Event code">
          {event.eventCode}
        </span>
      </div>

      <div className="flex flex-1 gap-4 px-5 pb-5 pt-4">
        <div className="flex w-12 shrink-0 flex-col items-center border-r border-ink/15 pr-4 text-center" aria-hidden="true">
          <span className="text-xs text-ink-soft">{weekday}</span>
          <span className="font-display text-4xl leading-none font-extrabold">{day}</span>
          <span className="text-xs font-semibold text-ink-soft">{month}</span>
        </div>
        <div className="min-w-0 flex-1">
          <h3 id={`event-${event.id}-name`} className="text-[1.65rem] leading-[1.02]">
            <Link to={`/events/${event.id}`} className="hover:text-flare focus-visible:text-flare">
              {event.name}
            </Link>
          </h3>
          <p className="mt-2 flex items-start gap-1.5 text-sm text-ink-soft">
            <MapPin size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{event.venue}</span>
          </p>
          <p className="mt-1 text-sm text-ink-soft">
            <time dateTime={event.dateTime}>Starts {formatTime(event.dateTime)}</time>
          </p>
        </div>
      </div>

      <div className="tear-line mx-4" aria-hidden="true" />

      <div className="flex h-[76px] items-center justify-between gap-3 px-5">
        <div>
          <p className="font-display text-2xl leading-none font-extrabold">
            {event.ticketPrice === 0 ? 'Free' : formatPrice(event.ticketPrice)}
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            <AvailabilityBadge event={event} />
            {allowed && <span className="text-xs text-ink-soft">{seatsText}</span>}
          </div>
        </div>
        <Button
          variant="ink"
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
