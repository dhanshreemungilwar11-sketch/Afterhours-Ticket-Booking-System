/*
  Test data builders. They write straight to the test database, so each
  test can set up exactly the situation it needs in one line.
*/
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../../src/config/database';
import config from '../../src/config/environment';

type Role = 'customer' | 'admin';

export interface TestUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  password: string;
}

/** Columns that can be overridden when creating an event, plus two shortcuts: seats and totalSeats. */
export interface EventOverrides {
  event_code?: string;
  name?: string;
  venue?: string;
  category?: string;
  event_date?: Date;
  ticket_price?: number;
  deleted_at?: Date | null;
  seats?: number;
  totalSeats?: number;
}

export interface TestEvent {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  event_date: Date;
  ticket_price: number;
  total_seats: number;
  available_seats: number;
}

let counter = 0;
const unique = (): string => `${Date.now().toString(36)}${(counter += 1)}`;

export const DAY = 24 * 60 * 60 * 1000;
// Whole seconds: event_date is DATETIME(0), and MySQL rounds fractional seconds.
export const inDays = (days: number): Date => new Date(Math.floor((Date.now() + days * DAY) / 1000) * 1000);

export async function createUser({
  role = 'customer',
  name = 'Asha Rao',
  email,
  password = 'Tickets2026',
}: { role?: Role; name?: string; email?: string; password?: string } = {}): Promise<TestUser> {
  const finalEmail = email ?? `user${unique()}@example.com`;
  const hash = await bcrypt.hash(password, 4);
  const [result] = await pool.query<ResultSetHeader>(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
    [name, finalEmail, hash, role],
  );
  return { id: result.insertId, name, email: finalEmail, role, password };
}

export const createAdmin = (overrides: { name?: string; email?: string; password?: string } = {}): Promise<TestUser> =>
  createUser({ role: 'admin', name: 'Riya Admin', ...overrides });

/** A signed JWT for the user. Pass { expiresIn: -10 } for an expired one. */
export function tokenFor(
  user: { id: number; role: Role },
  { expiresIn = '1h', secret = config.jwt.secret, role = user.role }: { expiresIn?: string | number; secret?: string; role?: Role } = {},
): string {
  if (typeof expiresIn === 'number' && expiresIn < 0) {
    return jwt.sign({ sub: String(user.id), role, exp: Math.floor(Date.now() / 1000) + expiresIn }, secret);
  }
  return jwt.sign({ sub: String(user.id), role }, secret, { expiresIn: expiresIn as jwt.SignOptions['expiresIn'] });
}

export async function createEvent(overrides: EventOverrides = {}): Promise<TestEvent> {
  const { seats = 100, totalSeats, ...columns } = overrides;
  const row = {
    event_code: `EV-${unique()}`.slice(0, 20).toUpperCase(),
    name: 'Midnight Jazz on the Lake',
    venue: 'Futala Amphitheatre, Nagpur',
    category: 'concert',
    event_date: inDays(10),
    ticket_price: 500,
    total_seats: totalSeats ?? seats,
    available_seats: seats,
    ...columns,
  };
  const [result] = await pool.query<ResultSetHeader>('INSERT INTO events SET ?', [row]);
  return { id: result.insertId, ...row };
}

export async function getEventRow(id: number): Promise<RowDataPacket> {
  const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM events WHERE id = ?', [id]);
  if (!rows[0]) throw new Error(`No event row with id ${id}`);
  return rows[0];
}

/** Counts rows in a table. `table` and `where` are fixed strings written in the tests, never user input. */
export async function countRows(table: string, where = '1 = 1', params: unknown[] = []): Promise<number> {
  const [rows] = await pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS total FROM ${table} WHERE ${where}`, params);
  return Number(rows[0]?.total ?? 0);
}

/** Inserts a booking row directly (no seat changes). For setting up delete/update scenarios. */
export async function createBookingRow({
  userId,
  eventId,
  tickets = 1,
  unitPrice = 500,
  status = 'confirmed',
}: {
  userId: number;
  eventId: number;
  tickets?: number;
  unitPrice?: number;
  status?: 'confirmed' | 'cancelled';
}): Promise<{ id: number; bookingRef: string }> {
  const ref = `AH-${unique().toUpperCase().slice(-6).padStart(6, 'X')}`;
  const [result] = await pool.query<ResultSetHeader>(
    'INSERT INTO bookings (booking_ref, user_id, event_id, tickets, unit_price, total_price, status, cancelled_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [ref, userId, eventId, tickets, unitPrice, unitPrice * tickets, status, status === 'cancelled' ? new Date() : null],
  );
  return { id: result.insertId, bookingRef: ref };
}

/** Runs a query in a test and returns its first row, failing loudly if there is none. */
export async function firstRow(sql: string, params: unknown[] = []): Promise<RowDataPacket> {
  const [rows] = await pool.query<RowDataPacket[]>(sql, params);
  if (!rows[0]) throw new Error(`Expected a row from: ${sql}`);
  return rows[0];
}
