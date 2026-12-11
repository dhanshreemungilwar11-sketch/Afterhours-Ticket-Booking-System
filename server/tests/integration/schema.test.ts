import type { ResultSetHeader } from 'mysql2';
import { firstRow } from '../helpers/factories';
/*
  The database itself must refuse bad data, even if a bug slips past the
  application code. These tests insert rows directly with SQL.
*/
import { pool } from '../../src/config/database';

async function insertUser(email = 'a@example.com'): Promise<number> {
  const [result] = await pool.query<ResultSetHeader>(
    "INSERT INTO users (name, email, password_hash) VALUES ('Asha', ?, REPEAT('x', 60))",
    [email],
  );
  return result.insertId;
}

async function insertEvent(overrides: Record<string, unknown> = {}): Promise<number> {
  const row = {
    event_code: 'EV-1',
    name: 'Jazz',
    venue: 'Hall',
    category: 'concert',
    event_date: new Date(Date.now() + 86400000),
    ticket_price: 500,
    total_seats: 10,
    available_seats: 10,
    ...overrides,
  };
  const [result] = await pool.query<ResultSetHeader>('INSERT INTO events SET ?', [row]);
  return result.insertId;
}

describe('database constraints', () => {
  it('gives new users the customer role by default', async () => {
    const id = await insertUser();
    const user = await firstRow('SELECT role FROM users WHERE id = ?', [id]);
    expect(user.role).toBe('customer');
  });

  it('rejects a duplicate email', async () => {
    await insertUser('same@example.com');
    await expect(insertUser('same@example.com')).rejects.toMatchObject({ code: 'ER_DUP_ENTRY' });
  });

  it('rejects a duplicate event code', async () => {
    await insertEvent({ event_code: 'DUP-1' });
    await expect(insertEvent({ event_code: 'DUP-1' })).rejects.toMatchObject({ code: 'ER_DUP_ENTRY' });
  });

  it('rejects an unknown category', async () => {
    await expect(insertEvent({ category: 'circus' })).rejects.toThrow();
  });

  it('rejects a negative ticket price', async () => {
    await expect(insertEvent({ ticket_price: -1 })).rejects.toThrow();
  });

  it('rejects more available seats than total seats', async () => {
    await expect(insertEvent({ total_seats: 5, available_seats: 6 })).rejects.toThrow();
  });

  it('never lets available seats go below zero', async () => {
    const id = await insertEvent({ total_seats: 2, available_seats: 2 });
    await expect(pool.query('UPDATE events SET available_seats = available_seats - 3 WHERE id = ?', [id])).rejects.toThrow();
  });

  it('rejects a booking with zero tickets', async () => {
    const userId = await insertUser();
    const eventId = await insertEvent();
    await expect(
      pool.query(
        "INSERT INTO bookings (booking_ref, user_id, event_id, tickets, unit_price, total_price) VALUES ('AH-AAAAAA', ?, ?, 0, 500, 0)",
        [userId, eventId],
      ),
    ).rejects.toThrow();
  });

  it('rejects a booking for an event that does not exist', async () => {
    const userId = await insertUser();
    await expect(
      pool.query(
        "INSERT INTO bookings (booking_ref, user_id, event_id, tickets, unit_price, total_price) VALUES ('AH-BBBBBB', ?, 9999, 1, 500, 500)",
        [userId],
      ),
    ).rejects.toMatchObject({ code: expect.stringMatching(/^ER_NO_REFERENCED_ROW/) });
  });

  it('refuses to hard-delete an event that has bookings, so history is never orphaned', async () => {
    const userId = await insertUser();
    const eventId = await insertEvent();
    await pool.query(
      "INSERT INTO bookings (booking_ref, user_id, event_id, tickets, unit_price, total_price) VALUES ('AH-CCCCCC', ?, ?, 1, 500, 500)",
      [userId, eventId],
    );
    await expect(pool.query('DELETE FROM events WHERE id = ?', [eventId])).rejects.toMatchObject({ code: expect.stringMatching(/^ER_ROW_IS_REFERENCED/) });
  });

  it('requires cancelled_at exactly when a booking is cancelled', async () => {
    const userId = await insertUser();
    const eventId = await insertEvent();
    await expect(
      pool.query(
        "INSERT INTO bookings (booking_ref, user_id, event_id, tickets, unit_price, total_price, status) VALUES ('AH-DDDDDD', ?, ?, 1, 500, 500, 'cancelled')",
        [userId, eventId],
      ),
    ).rejects.toThrow();
  });
});
