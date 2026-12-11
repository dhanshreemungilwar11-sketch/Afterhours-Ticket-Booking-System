import { CheckCircle2 } from 'lucide-react';
import { hashString } from '../../utils/hash';
import { formatDateTime, formatPrice } from '../../utils/format';
import Button from '../ui/Button';

/** Barcode-style stripes generated from the booking reference. Decorative. */
function RefStripes({ value }) {
  let seed = hashString(value);
  const bars = Array.from({ length: 38 }, () => {
    seed = Math.imul(seed ^ (seed >>> 13), 2654435761) >>> 0;
    return 1 + (seed % 3);
  });
  let x = 0;
  return (
    <svg viewBox="0 0 160 40" className="h-10 w-full" aria-hidden="true" preserveAspectRatio="none">
      {bars.map((w, i) => {
        const rect = i % 2 === 0 ? <rect key={i} x={x} y="0" width={w} height="40" fill="currentColor" /> : null;
        x += w + 1;
        return rect;
      })}
    </svg>
  );
}

/**
 * Shown only after the backend has confirmed the booking. Everything here
 * comes from the API's response, not from what the user typed.
 */
export default function TicketConfirmation({ booking }) {
  return (
    <div className="ticket" style={{ '--notch-at': 'calc(100% - 92px)' }}>
      <div className="px-6 pb-5 pt-6">
        <p className="flex items-center gap-2 text-sm font-semibold text-[#17694a]">
          <CheckCircle2 size={18} aria-hidden="true" /> Booking confirmed
        </p>
        <h3 className="mt-3 display-md">{booking.event.name}</h3>
        <p className="mt-1 text-sm text-ink-soft">{booking.event.venue}</p>
        <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
          <div className="col-span-2">
            <dt className="text-ink-soft">When</dt>
            <dd className="font-semibold">{formatDateTime(booking.event.dateTime)}</dd>
          </div>
          <div>
            <dt className="text-ink-soft">Tickets</dt>
            <dd className="font-semibold">{booking.tickets}</dd>
          </div>
          <div>
            <dt className="text-ink-soft">Total paid</dt>
            <dd className="font-semibold">{formatPrice(booking.totalPrice)}</dd>
          </div>
          <div>
            <dt className="text-ink-soft">Booking ref</dt>
            <dd className="font-semibold tracking-wide">{booking.bookingRef}</dd>
          </div>
        </dl>
      </div>
      <div className="tear-line mx-4" aria-hidden="true" />
      <div className="flex h-[92px] items-center gap-5 px-6">
        <div className="w-28 text-ink">
          <RefStripes value={booking.bookingRef} />
        </div>
        <div className="flex flex-1 justify-end">
          <Button variant="ink" size="sm" to="/bookings">
            View my bookings
          </Button>
        </div>
      </div>
    </div>
  );
}
