import type { ApiItem } from '../helpers/types';
/*
  The overbooking tests. Requests are fired at the same moment with
  Promise.all, so without row locking several of them would read the same
  seat count and all succeed.
*/
import request from 'supertest';
import app from '../../src/app';
import * as eventRepository from '../../src/repositories/event.repository';
import { createUser, tokenFor, createEvent, getEventRow, countRows, firstRow } from '../helpers/factories';

const book = (token: string, eventId: number, tickets: number) =>
  request(app).post(`/api/events/${eventId}/book`).set('Authorization', `Bearer ${token}`).send({ tickets });

/** Seats can never be created or lost: available + confirmed tickets always equals capacity. */
async function expectSeatsAddUp(eventId: number) {
  const row = await getEventRow(eventId);
  const { booked } = await firstRow(
    "SELECT COALESCE(SUM(tickets), 0) AS booked FROM bookings WHERE event_id = ? AND status = 'confirmed'",
    [eventId],
  );
  expect(row.available_seats).toBeGreaterThanOrEqual(0);
  expect(row.available_seats + Number(booked)).toBe(row.total_seats);
}

describe('concurrent bookings', () => {
  it('10 people booking 1 ticket each for 5 seats: exactly 5 succeed', async () => {
    const event = await createEvent({ seats: 5 });
    const tokens = await Promise.all(Array.from({ length: 10 }, async () => tokenFor(await createUser())));

    const results = await Promise.all(tokens.map((token) => book(token, event.id, 1)));
    const statuses = results.map((r: ApiItem) => r.status).sort();

    expect(statuses.filter((s) => s === 201)).toHaveLength(5);
    expect(statuses.filter((s) => s === 409)).toHaveLength(5);
    expect((await getEventRow(event.id)).available_seats).toBe(0);
    expect(await countRows('bookings', 'event_id = ?', [event.id])).toBe(5);
    await expectSeatsAddUp(event.id);
  });

  it('3 people asking for 3 tickets each when 5 are left: only 1 succeeds', async () => {
    const event = await createEvent({ seats: 5 });
    const tokens = await Promise.all([1, 2, 3].map(async () => tokenFor(await createUser())));

    const results = await Promise.all(tokens.map((token) => book(token, event.id, 3)));

    expect(results.filter((r: ApiItem) => r.status === 201)).toHaveLength(1);
    expect((await getEventRow(event.id)).available_seats).toBe(2);
    await expectSeatsAddUp(event.id);
  });
});

describe('transaction rollback', () => {
  afterEach(() => jest.restoreAllMocks());

  it('if taking the seats fails after the booking row is written, nothing is saved', async () => {
    const event = await createEvent({ seats: 10 });
    const token = tokenFor(await createUser());
    jest.spyOn(eventRepository, 'decrementSeats').mockRejectedValueOnce(new Error('simulated database failure'));

    const res = await book(token, event.id, 2);

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ success: false, code: 'INTERNAL_ERROR', message: expect.any(String) });
    expect(JSON.stringify(res.body)).not.toMatch(/simulated|database failure/);
    expect(await countRows('bookings')).toBe(0); // the INSERT was rolled back
    expect((await getEventRow(event.id)).available_seats).toBe(10);
  });
});
