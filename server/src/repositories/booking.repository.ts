/*
  SQL for the bookings table. Functions take an optional `connection` so they
  can run inside a transaction.
*/
import type { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool, type Queryable } from '../config/database';
import { toEvent, type EventRow } from './event.repository';
import type { Booking, BookingStatus } from '../types/models';

// A booking with its event. The event is joined even if it was soft-deleted:
// booking history must keep showing what was booked.
const BOOKING_WITH_EVENT = `
  SELECT b.id, b.booking_ref, b.user_id, b.tickets, b.unit_price, b.total_price, b.status,
         b.booking_date, b.cancelled_at,
         e.id AS event_id, e.event_code, e.name, e.venue, e.category, e.event_date,
         e.ticket_price, e.total_seats, e.available_seats, e.image_url, e.description
  FROM bookings b
  JOIN events e ON e.id = b.event_id`;

interface BookingWithEventRow extends EventRow {
  booking_ref: string;
  user_id: number;
  tickets: number;
  unit_price: number;
  total_price: number;
  status: BookingStatus;
  booking_date: Date;
  cancelled_at: Date | null;
  event_id: number;
}

/** Row -> the booking object the API exposes. user_id stays internal. */
function toBooking(row: BookingWithEventRow): Booking {
  return {
    id: row.id,
    bookingRef: row.booking_ref,
    tickets: row.tickets,
    unitPrice: row.unit_price,
    totalPrice: row.total_price,
    status: row.status,
    bookedAt: row.booking_date.toISOString(),
    cancelledAt: row.cancelled_at ? row.cancelled_at.toISOString() : null,
    event: toEvent({ ...row, id: row.event_id }),
  };
}

export async function countConfirmedForEvent(eventId: number, { connection = pool }: { connection?: Queryable } = {}): Promise<number> {
  const [rows] = await connection.query<RowDataPacket[]>(
    "SELECT COUNT(*) AS total FROM bookings WHERE event_id = ? AND status = 'confirmed'",
    [eventId],
  );
  return Number(rows[0]?.total ?? 0);
}

export interface NewBooking {
  bookingRef: string;
  userId: number;
  eventId: number;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
}

export async function insert(
  { bookingRef, userId, eventId, tickets, unitPrice, totalPrice }: NewBooking,
  { connection }: { connection: PoolConnection },
): Promise<number> {
  const [result] = await connection.query<ResultSetHeader>(
    'INSERT INTO bookings (booking_ref, user_id, event_id, tickets, unit_price, total_price) VALUES (?, ?, ?, ?, ?, ?)',
    [bookingRef, userId, eventId, tickets, unitPrice, totalPrice],
  );
  return result.insertId;
}

export async function findById(id: number, { connection = pool }: { connection?: Queryable } = {}): Promise<Booking | null> {
  const [rows] = await connection.query<BookingWithEventRow[]>(`${BOOKING_WITH_EVENT} WHERE b.id = ?`, [id]);
  return rows[0] ? toBooking(rows[0]) : null;
}

/** Just what's needed to start a cancellation (which event to lock). No lock taken. */
export async function findEventIdFor(id: number): Promise<number | null> {
  const [rows] = await pool.query<RowDataPacket[]>('SELECT event_id FROM bookings WHERE id = ?', [id]);
  return rows[0] ? Number(rows[0].event_id) : null;
}

export interface LockedBooking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  status: BookingStatus;
}

/** Locks the booking row inside a transaction and returns the fields the cancel checks need. */
export async function lockForCancellation(id: number, { connection }: { connection: PoolConnection }): Promise<LockedBooking | null> {
  const [rows] = await connection.query<RowDataPacket[]>(
    'SELECT id, user_id, event_id, tickets, status FROM bookings WHERE id = ? FOR UPDATE',
    [id],
  );
  const row = rows[0];
  return row ? { id: row.id, userId: row.user_id, eventId: row.event_id, tickets: row.tickets, status: row.status } : null;
}

export async function markCancelled(id: number, { connection }: { connection: PoolConnection }): Promise<void> {
  await connection.query("UPDATE bookings SET status = 'cancelled', cancelled_at = CURRENT_TIMESTAMP(3) WHERE id = ?", [id]);
}

/** Every booking of one user, cancelled ones included, newest first. */
export async function listForUser(userId: number): Promise<Booking[]> {
  const [rows] = await pool.query<BookingWithEventRow[]>(`${BOOKING_WITH_EVENT} WHERE b.user_id = ? ORDER BY b.booking_date DESC, b.id DESC`, [
    userId,
  ]);
  return rows.map(toBooking);
}
