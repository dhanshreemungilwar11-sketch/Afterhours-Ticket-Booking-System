import { Link } from 'react-router-dom';
import { canCancel, hasEventStarted } from '../../utils/bookingRules';
import { formatDate, formatDateTime, formatPrice } from '../../utils/format';
import { cn } from '../../utils/format';
import EventImage from '../events/EventImage';
import StatusBadge from '../ui/StatusBadge';
import Button from '../ui/Button';

function bookingStatus(booking) {
  if (booking.status === 'cancelled') return { tone: 'inkStop', label: 'Cancelled' };
  if (hasEventStarted(booking.event)) return { tone: 'ink', label: 'Confirmed' }; // past event: still confirmed, just no longer cancellable
  return { tone: 'inkGo', label: 'Confirmed' };
}

/**
 * One booking as a ticket. The Cancel button only appears when the booking
 * can still be cancelled; otherwise the stub says why not.
 */
export default function BookingCard({ booking, onCancel }) {
  const { allowed, reason } = canCancel(booking);
  const status = bookingStatus(booking);
  const cancelled = booking.status === 'cancelled';

  return (
    <article
      className={cn('ticket flex flex-col overflow-hidden sm:flex-row', cancelled && 'opacity-75')}
      style={{ '--notch-at': '50%' }}
      aria-label={`Booking ${booking.bookingRef} for ${booking.event.name}`}
    >
      <div className="h-28 shrink-0 sm:h-auto sm:w-40">
        <EventImage event={booking.event} width={600} decorative className="size-full" imgClassName={cn(cancelled && 'grayscale')} />
      </div>

      <div className="flex-1 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
          <span className="text-xs text-ink-soft">Ref {booking.bookingRef}</span>
        </div>
        <h3 className="mt-2 text-3xl">
          <Link to={`/events/${booking.event.id}`} className="hover:text-flare">
            {booking.event.name}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-ink-soft">
          <time dateTime={booking.event.dateTime}>{formatDateTime(booking.event.dateTime)}</time>
        </p>
        <p className="text-sm text-ink-soft">{booking.event.venue}</p>
        <p className="mt-3 text-xs text-ink-soft">
          Booked {formatDate(booking.bookedAt)}
          {cancelled && booking.cancelledAt && <>. Cancelled {formatDate(booking.cancelledAt)}</>}
        </p>
      </div>

      <div className="flex items-center justify-between gap-4 border-t-2 border-dashed border-ink/20 p-5 sm:w-56 sm:flex-col sm:items-stretch sm:justify-center sm:border-l-2 sm:border-t-0">
        <div>
          <p className="text-sm text-ink-soft">
            {booking.tickets} ticket{booking.tickets === 1 ? '' : 's'}
          </p>
          <p className={cn('font-display text-3xl leading-none font-extrabold', cancelled && 'line-through decoration-2')}>
            {formatPrice(booking.totalPrice)}
          </p>
        </div>
        {allowed ? (
          <Button variant="ink" size="sm" onClick={() => onCancel(booking)} aria-label={`Cancel booking ${booking.bookingRef}`}>
            Cancel booking
          </Button>
        ) : (
          !cancelled && <p className="max-w-[12rem] text-xs text-ink-soft">{reason}</p>
        )}
      </div>
    </article>
  );
}
