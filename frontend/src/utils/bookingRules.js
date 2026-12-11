/*
  Booking business rules, mirrored from the backend.

  The backend is the source of truth and enforces every one of these again.
  The UI uses them to explain things early (disable Book on a sold-out event,
  hide Cancel on a started event) instead of letting the user hit an error.
  `now` is a parameter so the rules can be tested at a fixed moment.
*/

export const FEW_SEATS_THRESHOLD = 20;

export function hasEventStarted(event, now = new Date()) {
  return new Date(event.dateTime).getTime() <= now.getTime();
}

export function isSoldOut(event) {
  return Number(event.seatsAvailable) <= 0;
}

/** Availability shown on cards: available, few, soldOut or closed. */
export function getAvailability(event, now = new Date()) {
  if (hasEventStarted(event, now)) return { status: 'closed', label: 'Booking closed' };
  if (isSoldOut(event)) return { status: 'soldOut', label: 'Sold out' };
  if (event.seatsAvailable <= FEW_SEATS_THRESHOLD) return { status: 'few', label: 'Few seats left' };
  return { status: 'available', label: 'Available' };
}

export function canBook(event, now = new Date()) {
  if (hasEventStarted(event, now)) {
    return { allowed: false, reason: 'This event has already started, so booking is closed.' };
  }
  if (isSoldOut(event)) {
    return { allowed: false, reason: 'This event is sold out.' };
  }
  return { allowed: true, reason: null };
}

/**
 * Returns an error message, or null when the ticket count is valid.
 * Accepts numbers and digit-only strings (what an input field gives you).
 */
export function validateTicketCount(value, seatsAvailable) {
  if (value === null || value === undefined || String(value).trim() === '') {
    return 'Choose how many tickets you want.';
  }
  const text = String(value).trim();
  if (!/^-?\d+$/.test(text)) {
    return 'Tickets must be a whole number.';
  }
  const count = Number(text);
  if (count < 1) {
    return 'Book at least 1 ticket.';
  }
  if (count > seatsAvailable) {
    const seatWord = seatsAvailable === 1 ? 'seat is' : 'seats are';
    return `Only ${seatsAvailable} ${seatWord} left for this event.`;
  }
  return null;
}

export function canCancel(booking, now = new Date()) {
  if (booking.status === 'CANCELLED') {
    return { allowed: false, reason: 'This booking is already cancelled.' };
  }
  if (hasEventStarted(booking.event, now)) {
    return { allowed: false, reason: 'The event has started, so this booking can no longer be cancelled.' };
  }
  return { allowed: true, reason: null };
}
