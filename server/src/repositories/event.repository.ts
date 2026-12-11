/*
  SQL for the events table.
  - Every value goes in through a ? placeholder; only fixed SQL fragments are joined together.
  - Deleted events (deleted_at set) are invisible to every query here.
  - Functions that take `connection` can run inside a transaction.
*/
import type { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool, type Queryable } from '../config/database';
import type { Category, Event, EventDetails, EventSort, NewEvent } from '../types/models';

const COLUMNS = 'id, event_code, name, venue, category, event_date, ticket_price, total_seats, available_seats, image_url, description';

export interface EventRow extends RowDataPacket {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: Category;
  event_date: Date;
  ticket_price: number;
  total_seats: number;
  available_seats: number;
  image_url: string | null;
  description: string | null;
}

/** Row -> the event object the API exposes (camelCase, ISO date in UTC). */
export function toEvent(row: EventRow): Event {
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
    imageUrl: row.image_url ?? null,
    description: row.description ?? null,
  };
}

/** Escapes LIKE wildcards so a search for "%" means a literal percent sign. */
function likeContains(text: string): string {
  return `%${text.replace(/[\\%_]/g, '\\$&')}%`;
}

// ORDER BY clauses come only from this fixed map, never from the request. Ties always fall back to date, then id,
// so pages never overlap or skip rows.
const ORDER_BY: Record<EventSort, string> = {
  date: 'event_date ASC, id ASC',
  price_asc: 'ticket_price ASC, event_date ASC, id ASC',
  price_desc: 'ticket_price DESC, event_date ASC, id ASC',
};

interface Page {
  page: number;
  limit: number;
  sort?: EventSort;
}

async function findPage({ where, params, page, limit, sort = 'date' }: Page & { where: string; params: unknown[] }) {
  const [countRows] = await pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS total FROM events WHERE ${where}`, params);
  const [rows] = await pool.query<EventRow[]>(
    `SELECT ${COLUMNS} FROM events WHERE ${where} ORDER BY ${ORDER_BY[sort]} LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit],
  );
  return { events: rows.map(toEvent), total: Number(countRows[0]?.total ?? 0) };
}

/** Upcoming events (or all, for admins), soonest first. */
export function list({ page, limit, sort, includePast, now }: Page & { includePast: boolean; now: Date }) {
  const where = includePast ? 'deleted_at IS NULL' : 'deleted_at IS NULL AND event_date > ?';
  return findPage({ where, params: includePast ? [] : [now], page, limit, sort });
}

export interface SearchFilters {
  q?: string;
  venue?: string;
  category?: Category;
  from?: Date;
  to?: Date;
  minPrice?: number;
  maxPrice?: number;
}

/** Upcoming events matching every filter that was given. */
export function search({ q, venue, category, from, to, minPrice, maxPrice, page, limit, sort, now }: SearchFilters & Page & { now: Date }) {
  const conditions = ['deleted_at IS NULL', 'event_date > ?'];
  const params: unknown[] = [now];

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

  return findPage({ where: conditions.join(' AND '), params, page, limit, sort });
}

/**
 * One event by id, or null. With { forUpdate: true } inside a transaction the
 * row is locked until the transaction ends (other writers to it wait).
 */
export async function findById(
  id: number,
  { connection = pool, forUpdate = false }: { connection?: Queryable; forUpdate?: boolean } = {},
): Promise<Event | null> {
  const [rows] = await connection.query<EventRow[]>(
    `SELECT ${COLUMNS} FROM events WHERE id = ? AND deleted_at IS NULL${forUpdate ? ' FOR UPDATE' : ''}`,
    [id],
  );
  return rows[0] ? toEvent(rows[0]) : null;
}

/** True if another event (deleted ones included: codes are never reused) already has this code. */
export async function isCodeTaken(
  code: string,
  { exceptId = null, connection = pool }: { exceptId?: number | null; connection?: Queryable } = {},
): Promise<boolean> {
  const [rows] = await connection.query<RowDataPacket[]>('SELECT id FROM events WHERE event_code = ? AND id <> ? LIMIT 1', [
    code,
    exceptId ?? 0,
  ]);
  return rows.length > 0;
}

/** New event: total and available seats start equal. */
export async function insert({
  eventCode,
  name,
  venue,
  category,
  dateTime,
  ticketPrice,
  seatsAvailable,
  imageUrl,
  description,
}: NewEvent): Promise<number> {
  const [result] = await pool.query<ResultSetHeader>(
    `INSERT INTO events (event_code, name, venue, category, event_date, ticket_price, total_seats, available_seats, image_url, description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [eventCode, name, venue, category, new Date(dateTime), ticketPrice, seatsAvailable, seatsAvailable, imageUrl ?? null, description ?? null],
  );
  return result.insertId;
}

/**
 * Updates event details (a PUT replaces them: a missing imageUrl or description clears it).
 * Seat columns are deliberately not here.
 */
export async function updateDetails(
  id: number,
  { eventCode, name, venue, category, dateTime, ticketPrice, imageUrl, description }: EventDetails,
  { connection = pool }: { connection?: Queryable } = {},
): Promise<void> {
  await connection.query(
    `UPDATE events SET event_code = ?, name = ?, venue = ?, category = ?, event_date = ?, ticket_price = ?,
       image_url = ?, description = ? WHERE id = ?`,
    [eventCode, name, venue, category, new Date(dateTime), ticketPrice, imageUrl ?? null, description ?? null, id],
  );
}

export async function softDelete(id: number, { connection = pool }: { connection?: Queryable } = {}): Promise<void> {
  await connection.query('UPDATE events SET deleted_at = CURRENT_TIMESTAMP(3) WHERE id = ?', [id]);
}

/** Raises capacity and availability together, in one statement. */
export async function addSeats(id: number, seats: number, { connection = pool }: { connection?: Queryable } = {}): Promise<void> {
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
export async function decrementSeats(id: number, seats: number, { connection }: { connection: PoolConnection }): Promise<void> {
  await connection.query('UPDATE events SET available_seats = available_seats - ? WHERE id = ?', [seats, id]);
}

/** Gives seats back after a cancellation. */
export async function incrementSeats(id: number, seats: number, { connection }: { connection: PoolConnection }): Promise<void> {
  await connection.query('UPDATE events SET available_seats = available_seats + ? WHERE id = ?', [seats, id]);
}

/**
 * Locks an event row for a cancellation, including soft-deleted events
 * (a booking's event must still be lockable). Returns { id, startsAt } or null.
 */
export async function lockForCancellation(
  id: number,
  { connection }: { connection: PoolConnection },
): Promise<{ id: number; startsAt: Date } | null> {
  const [rows] = await connection.query<EventRow[]>('SELECT id, event_date FROM events WHERE id = ? FOR UPDATE', [id]);
  return rows[0] ? { id: rows[0].id, startsAt: rows[0].event_date } : null;
}
