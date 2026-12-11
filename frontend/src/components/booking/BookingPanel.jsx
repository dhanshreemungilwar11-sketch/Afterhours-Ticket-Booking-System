import { useState } from 'react';
import { bookTickets } from '../../services/bookingService';
import { getErrorCode, getErrorMessage } from '../../services/apiError';
import { useToast } from '../../context/ToastContext';
import { canBook, validateTicketCount } from '../../utils/bookingRules';
import Button from '../ui/Button';
import TicketStepper from './TicketStepper';
import BookingSummary from './BookingSummary';
import TicketConfirmation from './TicketConfirmation';

// When the server says one of these, our copy of the event is out of date.
const STALE_EVENT_CODES = ['SEATS_UNAVAILABLE', 'EVENT_STARTED', 'NOT_FOUND'];

/**
 * Choose tickets → see the total → confirm → wait for the server → show the
 * confirmed ticket. Used inside the booking modal and on the event page.
 */
export default function BookingPanel({ event, onBooked, onStale }) {
  const toast = useToast();
  const [tickets, setTickets] = useState('1');
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [booking, setBooking] = useState(null);

  const eligibility = canBook(event);
  const validationError = validateTicketCount(tickets, event.seatsAvailable);

  if (booking) return <TicketConfirmation booking={booking} />;

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched(true);
    if (submitting || validationError || !eligibility.allowed) return; // also blocks double clicks

    setSubmitting(true);
    setServerError('');
    try {
      const confirmed = await bookTickets(event.id, Number(tickets));
      setBooking(confirmed);
      toast.success(`Booked ${confirmed.tickets} ticket${confirmed.tickets === 1 ? '' : 's'}. Ref ${confirmed.bookingRef}.`);
      onBooked?.(confirmed);
    } catch (err) {
      setServerError(getErrorMessage(err, 'Booking failed. Please try again.'));
      if (STALE_EVENT_CODES.includes(getErrorCode(err))) onStale?.();
    } finally {
      setSubmitting(false);
    }
  }

  if (!eligibility.allowed) {
    return (
      <div className="space-y-4">
        <p role="status" className="rounded-xl bg-ink/5 px-4 py-3 text-sm font-medium">
          {eligibility.reason}
        </p>
        <Button variant="ink" size="lg" disabled className="w-full">
          {event.seatsAvailable <= 0 ? 'Sold out' : 'Booking closed'}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <TicketStepper
          value={tickets}
          onChange={(value) => {
            setTickets(value);
            setTouched(true);
            setServerError('');
          }}
          max={event.seatsAvailable}
          disabled={submitting}
          error={touched ? validationError : null}
        />
        <p className="pb-3 text-sm opacity-70">
          {event.seatsAvailable === 1 ? '1 seat left' : `${event.seatsAvailable} seats left`}
        </p>
      </div>

      <BookingSummary unitPrice={event.ticketPrice} tickets={tickets} valid={!validationError} />

      {serverError && (
        <p role="alert" className="rounded-xl border border-stop/50 bg-stop/10 px-4 py-3 text-sm font-medium">
          {serverError}
        </p>
      )}

      <Button type="submit" variant="ink" size="lg" loading={submitting} disabled={Boolean(validationError)} className="w-full">
        {submitting ? 'Confirming booking' : 'Confirm booking'}
      </Button>
      <p className="text-center text-xs opacity-60">You can cancel any time before the event starts.</p>
    </form>
  );
}
