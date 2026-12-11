/*
  The booking engine.

  Both operations run in one database transaction and lock the EVENT row
  first, then the booking. Taking locks in the same order everywhere means
  two transactions can never wait on each other in a circle (deadlock).

  Why lock at all? Without it, two requests for the last seat could both
  read "1 seat left" before either writes, and both would succeed. With
  SELECT ... FOR UPDATE the second request waits until the first commits,
  then reads the new count (0) and is refused.
*/
import type { PoolConnection } from 'mysql2/promise';
import { withTransaction } from '../config/database';
import * as eventRepository from '../repositories/event.repository';
import * as bookingRepository from '../repositories/booking.repository';
import ApiError from '../utils/ApiError';
import { calculateTotal } from '../utils/pricing';
import { generateBookingRef } from '../utils/bookingRef';
import { hasStarted } from '../utils/time';
import { isDuplicateKey } from '../utils/dbErrors';
import type { Booking } from '../types/models';

const MAX_REF_ATTEMPTS = 5;

function seatsUnavailable(seatsLeft: number): ApiError {
  if (seatsLeft === 0) return ApiError.conflict('SEATS_UNAVAILABLE', 'This event is sold out.');
  const seatWord = seatsLeft === 1 ? 'seat is' : 'seats are';
  return ApiError.conflict('SEATS_UNAVAILABLE', `Only ${seatsLeft} ${seatWord} left for this event.`);
}

/** Inserts the booking, picking a new reference if the random one already exists. */
async function insertWithUniqueRef(booking: Omit<bookingRepository.NewBooking, 'bookingRef'>, connection: PoolConnection): Promise<number> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await bookingRepository.insert({ ...booking, bookingRef: generateBookingRef() }, { connection });
    } catch (error) {
      const refClash = isDuplicateKey(error) && /booking_ref|uq_bookings_ref/.test(String((error as Error).message));
      if (!refClash || attempt >= MAX_REF_ATTEMPTS) throw error;
    }
  }
}

/** Re-reads a booking we just wrote in this transaction. */
function mustExist(booking: Booking | null): Booking {
  if (!booking) throw new Error('Booking disappeared during the transaction.');
  return booking;
}

export async function bookTickets({ userId, eventId, tickets }: { userId: number; eventId: number; tickets: number }): Promise<Booking> {
  return withTransaction(async (connection) => {
    // 1. Lock the event row. Other bookings for this event wait here.
    const event = await eventRepository.findById(eventId, { connection, forUpdate: true });
    if (!event) throw ApiError.notFound('This event doesn’t exist or was removed.');

    // 2. Check the rules against the locked, current row.
    if (hasStarted(event.dateTime)) {
      throw ApiError.conflict('EVENT_STARTED', 'This event has already started, so it can’t be booked.');
    }
    if (tickets > event.seatsAvailable) throw seatsUnavailable(event.seatsAvailable);

    // 3. Price snapshot: today's price, total worked out here (never taken from the client).
    const unitPrice = event.ticketPrice;
    const totalPrice = calculateTotal(unitPrice, tickets);

    // 4. Write the booking and take the seats. If either fails, withTransaction rolls both back.
    const bookingId = await insertWithUniqueRef({ userId, eventId, tickets, unitPrice, totalPrice }, connection);
    await eventRepository.decrementSeats(eventId, tickets, { connection });

    return mustExist(await bookingRepository.findById(bookingId, { connection }));
  });
}

export async function listMyBookings(userId: number): Promise<Booking[]> {
  return bookingRepository.listForUser(userId);
}

export async function cancelBooking({ userId, bookingId }: { userId: number; bookingId: number }): Promise<Booking> {
  // Find which event to lock (read without a lock; everything is re-checked under the lock).
  const eventId = await bookingRepository.findEventIdFor(bookingId);
  if (!eventId) throw ApiError.notFound('This booking doesn’t exist.');

  return withTransaction(async (connection) => {
    // Same lock order as booking: event first, then the booking.
    const event = await eventRepository.lockForCancellation(eventId, { connection });
    const booking = await bookingRepository.lockForCancellation(bookingId, { connection });

    if (!booking || !event) throw ApiError.notFound('This booking doesn’t exist.');
    if (booking.userId !== userId) throw ApiError.forbidden('You can only cancel your own bookings.');
    if (booking.status === 'cancelled') throw ApiError.conflict('ALREADY_CANCELLED', 'This booking is already cancelled.');
    if (hasStarted(event.startsAt)) {
      throw ApiError.conflict('EVENT_STARTED', 'The event has started, so this booking can no longer be cancelled.');
    }

    // Status change and seat return happen together, exactly once.
    await bookingRepository.markCancelled(bookingId, { connection });
    await eventRepository.incrementSeats(eventId, booking.tickets, { connection });

    return mustExist(await bookingRepository.findById(bookingId, { connection }));
  });
}
