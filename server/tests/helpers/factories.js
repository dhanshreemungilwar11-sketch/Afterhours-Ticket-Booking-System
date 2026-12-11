/*
  Test data builders. They write straight to the test database, so each
  test can set up exactly the situation it needs in one line.
*/
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../../src/config/database');
const config = require('../../src/config/environment');

let counter = 0;
const unique = () => `${Date.now().toString(36)}${(counter += 1)}`;

async function createUser({ role = 'customer', name = 'Asha Rao', email, password = 'Tickets2026' } = {}) {
  const finalEmail = email ?? `user${unique()}@example.com`;
  const hash = await bcrypt.hash(password, 4);
  const [result] = await pool.query('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)', [
    name,
    finalEmail,
    hash,
    role,
  ]);
  return { id: result.insertId, name, email: finalEmail, role, password };
}

const createAdmin = (overrides = {}) => createUser({ role: 'admin', name: 'Riya Admin', ...overrides });

/** A signed JWT for the user. Pass { expiresIn: -10 } for an expired one. */
function tokenFor(user, { expiresIn = '1h', secret = config.jwt.secret, role = user.role } = {}) {
  if (typeof expiresIn === 'number' && expiresIn < 0) {
    return jwt.sign({ sub: String(user.id), role, exp: Math.floor(Date.now() / 1000) + expiresIn }, secret);
  }
  return jwt.sign({ sub: String(user.id), role }, secret, { expiresIn });
}

const DAY = 24 * 60 * 60 * 1000;
// Whole seconds: event_date is DATETIME(0), and MySQL rounds fractional seconds.
const inDays = (days) => new Date(Math.floor((Date.now() + days * DAY) / 1000) * 1000);

async function createEvent(overrides = {}) {
  const seats = overrides.seats ?? 100;
  const row = {
    event_code: `EV-${unique()}`.slice(0, 20).toUpperCase(),
    name: 'Midnight Jazz on the Lake',
    venue: 'Futala Amphitheatre, Nagpur',
    category: 'concert',
    event_date: inDays(10),
    ticket_price: 500,
    total_seats: overrides.totalSeats ?? seats,
    available_seats: seats,
    ...Object.fromEntries(Object.entries(overrides).filter(([key]) => !['seats', 'totalSeats'].includes(key))),
  };
  const [result] = await pool.query('INSERT INTO events SET ?', [row]);
  return { id: result.insertId, ...row };
}

async function getEventRow(id) {
  const [[row]] = await pool.query('SELECT * FROM events WHERE id = ?', [id]);
  return row;
}

async function countRows(table, where = '1 = 1', params = []) {
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM ${table} WHERE ${where}`, params);
  return total;
}

module.exports = { createUser, createAdmin, tokenFor, createEvent, getEventRow, countRows, inDays, DAY };

/** Inserts a booking row directly (no seat changes). For setting up delete/update scenarios. */
async function createBookingRow({ userId, eventId, tickets = 1, unitPrice = 500, status = 'confirmed' }) {
  const ref = `AH-${unique().toUpperCase().slice(-6).padStart(6, 'X')}`;
  const [result] = await pool.query(
    'INSERT INTO bookings (booking_ref, user_id, event_id, tickets, unit_price, total_price, status, cancelled_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [ref, userId, eventId, tickets, unitPrice, unitPrice * tickets, status, status === 'cancelled' ? new Date() : null],
  );
  return { id: result.insertId, bookingRef: ref };
}

module.exports.createBookingRow = createBookingRow;
