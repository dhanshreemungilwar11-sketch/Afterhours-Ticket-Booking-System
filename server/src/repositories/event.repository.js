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

module.exports = { toEvent, list, search, findById };
