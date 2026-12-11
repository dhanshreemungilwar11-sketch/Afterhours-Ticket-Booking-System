/*
  SQL for the bookings table. Functions take an optional `connection` so they
  can run inside a transaction.
*/
const { pool } = require('../config/database');
const { toEvent } = require('./event.repository');

// A booking with its event. The event is joined even if it was soft-deleted:
// booking history must keep showing what was booked.
const BOOKING_WITH_EVENT = `
  SELECT b.id, b.booking_ref, b.user_id, b.tickets, b.unit_price, b.total_price, b.status,
         b.booking_date, b.cancelled_at,
         e.id AS event_id, e.event_code, e.name, e.venue, e.category, e.event_date,
         e.ticket_price, e.total_seats, e.available_seats
  FROM bookings b
  JOIN events e ON e.id = b.event_id`;

/** Row -> the booking object the API exposes. user_id stays internal. */
function toBooking(row) {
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

async function countConfirmedForEvent(eventId, { connection = pool } = {}) {
  const [[{ total }]] = await connection.query(
    "SELECT COUNT(*) AS total FROM bookings WHERE event_id = ? AND status = 'confirmed'",
    [eventId],
  );
  return total;
}

async function insert({ bookingRef, userId, eventId, tickets, unitPrice, totalPrice }, { connection }) {
  const [result] = await connection.query(
    'INSERT INTO bookings (booking_ref, user_id, event_id, tickets, unit_price, total_price) VALUES (?, ?, ?, ?, ?, ?)',
    [bookingRef, userId, eventId, tickets, unitPrice, totalPrice],
  );
  return result.insertId;
}

async function findById(id, { connection = pool } = {}) {
  const [rows] = await connection.query(`${BOOKING_WITH_EVENT} WHERE b.id = ?`, [id]);
  return rows[0] ? toBooking(rows[0]) : null;
}

/** Just what's needed to start a cancellation (which event to lock). No lock taken. */
async function findEventIdFor(id) {
  const [rows] = await pool.query('SELECT event_id FROM bookings WHERE id = ?', [id]);
  return rows[0] ? rows[0].event_id : null;
}

/** Locks the booking row inside a transaction and returns the fields the cancel checks need. */
async function lockForCancellation(id, { connection }) {
  const [rows] = await connection.query('SELECT id, user_id, event_id, tickets, status FROM bookings WHERE id = ? FOR UPDATE', [id]);
  const row = rows[0];
  return row ? { id: row.id, userId: row.user_id, eventId: row.event_id, tickets: row.tickets, status: row.status } : null;
}

async function markCancelled(id, { connection }) {
  await connection.query("UPDATE bookings SET status = 'cancelled', cancelled_at = CURRENT_TIMESTAMP(3) WHERE id = ?", [id]);
}

/** Every booking of one user, cancelled ones included, newest first. */
async function listForUser(userId) {
  const [rows] = await pool.query(`${BOOKING_WITH_EVENT} WHERE b.user_id = ? ORDER BY b.booking_date DESC, b.id DESC`, [userId]);
  return rows.map(toBooking);
}

module.exports = {
  countConfirmedForEvent,
  insert,
  findById,
  findEventIdFor,
  lockForCancellation,
  markCancelled,
  listForUser,
};
