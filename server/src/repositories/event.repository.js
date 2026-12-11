/*
  SQL for the events table.
  - Every value goes in through a ? placeholder; only fixed SQL fragments are joined together.
  - Deleted events (deleted_at set) are invisible to every query here.
  - Functions that take `connection` can run inside a transaction.
*/
const { pool } = require('../config/database');

const COLUMNS = 'id, event_code, name, venue, category, event_date, ticket_price, total_seats, available_seats';

/** Row -> the event object the API exposes (camelCase, ISO date in UTC). */
function toEvent(row) {
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.event_date.toISOString(),
    ticketPrice: row.ticket_price,
    totalSeats: row.total_seats,
    seatsAvailable: row.available_seats,
  };
}

/** Escapes LIKE wildcards so a search for "%" means a literal percent sign. */
function likeContains(text) {
  return `%${text.replace(/[\\%_]/g, '\\$&')}%`;
}

async function findPage({ where, params, page, limit }) {
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM events WHERE ${where}`, params);
  const [rows] = await pool.query(
    `SELECT ${COLUMNS} FROM events WHERE ${where} ORDER BY event_date ASC, id ASC LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit],
  );
  return { events: rows.map(toEvent), total };
}

/** Upcoming events (or all, for admins), soonest first. */
function list({ page, limit, includePast, now }) {
  const where = includePast ? 'deleted_at IS NULL' : 'deleted_at IS NULL AND event_date > ?';
  return findPage({ where, params: includePast ? [] : [now], page, limit });
}

/** Upcoming events matching every filter that was given. */
function search({ q, venue, category, from, to, minPrice, maxPrice, page, limit, now }) {
  const conditions = ['deleted_at IS NULL', 'event_date > ?'];
  const params = [now];

  if (q) {
    conditions.push('name LIKE ?');
    params.push(likeContains(q));
  }
  if (venue) {
    conditions.push('venue LIKE ?');
    params.push(likeContains(venue));
  }
  if (category) {
    conditions.push('category = ?');
    params.push(category);
  }
  if (from) {
    conditions.push('event_date >= ?');
    params.push(from);
  }
  if (to) {
    conditions.push('event_date <= ?');
    params.push(to);
  }
  if (minPrice !== undefined) {
    conditions.push('ticket_price >= ?');
    params.push(minPrice);
  }
  if (maxPrice !== undefined) {
    conditions.push('ticket_price <= ?');
    params.push(maxPrice);
  }

  return findPage({ where: conditions.join(' AND '), params, page, limit });
}

/**
 * One event by id, or null. With { forUpdate: true } inside a transaction the
 * row is locked until the transaction ends (other writers to it wait).
 */
async function findById(id, { connection = pool, forUpdate = false } = {}) {
  const [rows] = await connection.query(
    `SELECT ${COLUMNS} FROM events WHERE id = ? AND deleted_at IS NULL${forUpdate ? ' FOR UPDATE' : ''}`,
    [id],
  );
  return rows[0] ? toEvent(rows[0]) : null;
}

/** True if another event (deleted ones included: codes are never reused) already has this code. */
async function isCodeTaken(code, { exceptId = null, connection = pool } = {}) {
  const [rows] = await connection.query('SELECT id FROM events WHERE event_code = ? AND id <> ? LIMIT 1', [code, exceptId ?? 0]);
  return rows.length > 0;
}

/** New event: total and available seats start equal. */
async function insert({ eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable }) {
  const [result] = await pool.query(
    `INSERT INTO events (event_code, name, venue, category, event_date, ticket_price, total_seats, available_seats)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [eventCode, name, venue, category, new Date(dateTime), ticketPrice, seatsAvailable, seatsAvailable],
  );
  return result.insertId;
}

/** Updates event details. Seat columns are deliberately not here. */
async function updateDetails(id, { eventCode, name, venue, category, dateTime, ticketPrice }, { connection = pool } = {}) {
  await connection.query(
    'UPDATE events SET event_code = ?, name = ?, venue = ?, category = ?, event_date = ?, ticket_price = ? WHERE id = ?',
    [eventCode, name, venue, category, new Date(dateTime), ticketPrice, id],
  );
}

async function softDelete(id, { connection = pool } = {}) {
  await connection.query('UPDATE events SET deleted_at = CURRENT_TIMESTAMP(3) WHERE id = ?', [id]);
}

/** Raises capacity and availability together, in one statement. */
async function addSeats(id, seats, { connection = pool } = {}) {
  await connection.query('UPDATE events SET total_seats = total_seats + ?, available_seats = available_seats + ? WHERE id = ?', [
    seats,
    seats,
    id,
  ]);
}

/**
 * Takes seats for a booking. Must run in the booking transaction, after the
 * row was locked and the seat count checked. (available_seats is UNSIGNED,
 * so even a bug here could not push it below zero.)
 */
async function decrementSeats(id, seats, { connection }) {
  await connection.query('UPDATE events SET available_seats = available_seats - ? WHERE id = ?', [seats, id]);
}

/** Gives seats back after a cancellation. */
async function incrementSeats(id, seats, { connection }) {
  await connection.query('UPDATE events SET available_seats = available_seats + ? WHERE id = ?', [seats, id]);
}

/**
 * Locks an event row for a cancellation, including soft-deleted events
 * (a booking's event must still be lockable). Returns { id, startsAt } or null.
 */
async function lockForCancellation(id, { connection }) {
  const [rows] = await connection.query('SELECT id, event_date FROM events WHERE id = ? FOR UPDATE', [id]);
  return rows[0] ? { id: rows[0].id, startsAt: rows[0].event_date } : null;
}

module.exports = {
  toEvent,
  list,
  search,
  findById,
  isCodeTaken,
  insert,
  updateDetails,
  softDelete,
  addSeats,
  decrementSeats,
  incrementSeats,
  lockForCancellation,
};
