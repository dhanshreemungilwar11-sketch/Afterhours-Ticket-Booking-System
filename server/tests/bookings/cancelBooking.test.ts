import type { ApiItem } from '../helpers/types';
import request from 'supertest';
import app from '../../src/app';
import { pool } from '../../src/config/database';
import { type TestUser, createUser, createAdmin, tokenFor, createEvent, getEventRow, inDays, firstRow } from '../helpers/factories';

let owner: TestUser;
let ownerToken: string;
beforeEach(async () => {
  owner = await createUser();
  ownerToken = tokenFor(owner);
});

const book = (token: string, eventId: number, tickets: number) =>
  request(app).post(`/api/events/${eventId}/book`).set('Authorization', `Bearer ${token}`).send({ tickets });
const cancel = (token: string, bookingId: number | string) =>
  request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', `Bearer ${token}`);

async function bookedEvent({ seats = 10, tickets = 3 } = {}) {
  const event = await createEvent({ seats });
  const { body } = await book(ownerToken, event.id, tickets);
  return { event, booking: body.data };
}

describe('POST /api/bookings/:id/cancel', () => {
  it('cancels my booking and gives the seats back', async () => {
    const { event, booking } = await bookedEvent({ seats: 10, tickets: 3 });
    expect((await getEventRow(event.id)).available_seats).toBe(7);

    const res = await cancel(ownerToken, booking.id);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ id: booking.id, status: 'cancelled', cancelledAt: expect.any(String), tickets: 3 });
    expect((await getEventRow(event.id)).available_seats).toBe(10);
  });

  it('keeps the cancelled booking (it is not deleted)', async () => {
    const { booking } = await bookedEvent();
    await cancel(ownerToken, booking.id);
    const row = await firstRow('SELECT status, total_price FROM bookings WHERE id = ?', [booking.id]);
    expect(row).toEqual({ status: 'cancelled', total_price: booking.totalPrice });
  });

  it('refuses to cancel someone else’s booking (403) and changes nothing', async () => {
    const { event, booking } = await bookedEvent({ seats: 10, tickets: 3 });
    const intruder = tokenFor(await createUser());

    const res = await cancel(intruder, booking.id);

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
    expect((await getEventRow(event.id)).available_seats).toBe(7);
  });

  it('does not let an admin cancel a customer’s booking either', async () => {
    const { booking } = await bookedEvent();
    const res = await cancel(tokenFor(await createAdmin()), booking.id);
    expect(res.status).toBe(403);
  });

  it('refuses a second cancellation and does not return the seats twice', async () => {
    const { event, booking } = await bookedEvent({ seats: 10, tickets: 3 });
    await cancel(ownerToken, booking.id);

    const res = await cancel(ownerToken, booking.id);

    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ code: 'ALREADY_CANCELLED', message: 'This booking is already cancelled.' });
    expect((await getEventRow(event.id)).available_seats).toBe(10);
  });

  it('refuses to cancel after the event has started and changes nothing', async () => {
    const { event, booking } = await bookedEvent({ seats: 10, tickets: 3 });
    await pool.query('UPDATE events SET event_date = ? WHERE id = ?', [inDays(-1), event.id]);

    const res = await cancel(ownerToken, booking.id);

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('EVENT_STARTED');
    expect((await getEventRow(event.id)).available_seats).toBe(7);
    const row = await firstRow('SELECT status FROM bookings WHERE id = ?', [booking.id]);
    expect(row.status).toBe('confirmed');
  });

  it.each(['9999', 'abc', '0'])('answers 404 for booking id %s', async (id) => {
    const res = await cancel(ownerToken, id);
    expect(res.status).toBe(404);
  });

  it('needs a logged-in user', async () => {
    const { booking } = await bookedEvent();
    expect((await request(app).post(`/api/bookings/${booking.id}/cancel`)).status).toBe(401);
  });
});

describe('cancellation races', () => {
  it('two cancels of the same booking at once: one succeeds, seats come back once', async () => {
    const { event, booking } = await bookedEvent({ seats: 10, tickets: 4 });

    const results = await Promise.all([cancel(ownerToken, booking.id), cancel(ownerToken, booking.id)]);

    expect(results.map((r: ApiItem) => r.status).sort()).toEqual([200, 409]);
    expect((await getEventRow(event.id)).available_seats).toBe(10);
  });

  it('a cancel and new bookings at the same time never break the seat count', async () => {
    const { event, booking } = await bookedEvent({ seats: 2, tickets: 2 }); // sold out
    const others = await Promise.all([1, 2, 3].map(async () => tokenFor(await createUser())));

    await Promise.all([cancel(ownerToken, booking.id), ...others.map((t) => book(t, event.id, 1))]);

    const row = await getEventRow(event.id);
    const { booked } = await firstRow(
      "SELECT COALESCE(SUM(tickets), 0) AS booked FROM bookings WHERE event_id = ? AND status = 'confirmed'",
      [event.id],
    );
    expect(row.available_seats).toBeGreaterThanOrEqual(0);
    expect(row.available_seats + Number(booked)).toBe(row.total_seats);
  });
});
