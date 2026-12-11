import request from 'supertest';
import app from '../../src/app';
import { type TestUser, createUser, createAdmin, tokenFor, createEvent, getEventRow, countRows, inDays } from '../helpers/factories';

let user: TestUser;
let token: string;
beforeEach(async () => {
  user = await createUser();
  token = tokenFor(user);
});

const book = (eventId: number, body: object, authToken: string = token) =>
  request(app).post(`/api/events/${eventId}/book`).set('Authorization', `Bearer ${authToken}`).send(body);

describe('POST /api/events/:id/book', () => {
  it('books tickets and returns the confirmed booking', async () => {
    const event = await createEvent({ ticket_price: 799, seats: 140 });
    const res = await book(event.id, { tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual({
      id: expect.any(Number),
      bookingRef: expect.stringMatching(/^AH-[A-HJ-NP-Z2-9]{6}$/),
      tickets: 2,
      unitPrice: 799,
      totalPrice: 1598,
      status: 'confirmed',
      bookedAt: expect.any(String),
      cancelledAt: null,
      event: expect.objectContaining({ id: event.id, name: event.name, seatsAvailable: 138 }),
    });
  });

  it('takes the seats off the event', async () => {
    const event = await createEvent({ seats: 10 });
    await book(event.id, { tickets: 3 });
    expect((await getEventRow(event.id)).available_seats).toBe(7);
  });

  it('stores the price at booking time and calculates the total on the server', async () => {
    const event = await createEvent({ ticket_price: 333.33 });
    const res = await book(event.id, { tickets: 3, totalPrice: 1, unitPrice: 0 });
    expect(res.body.data).toMatchObject({ unitPrice: 333.33, totalPrice: 999.99 });
  });

  it('books for the logged-in user, ignoring any userId in the body', async () => {
    const other = await createUser();
    const event = await createEvent();
    await book(event.id, { tickets: 1, userId: other.id });
    expect(await countRows('bookings', 'user_id = ?', [user.id])).toBe(1);
    expect(await countRows('bookings', 'user_id = ?', [other.id])).toBe(0);
  });

  it('allows booking exactly the seats that are left', async () => {
    const event = await createEvent({ seats: 4 });
    const res = await book(event.id, { tickets: 4 });
    expect(res.status).toBe(201);
    expect((await getEventRow(event.id)).available_seats).toBe(0);
  });

  it('lets an admin book too', async () => {
    const event = await createEvent();
    const res = await book(event.id, { tickets: 1 }, tokenFor(await createAdmin()));
    expect(res.status).toBe(201);
  });

  describe('invalid ticket counts are rejected and change nothing', () => {
    it.each([
      [0, /at least 1/i],
      [-2, /at least 1/i],
      [2.5, /whole number/i],
      ['2', /whole number/i],
      ['abc', /whole number/i],
      [null, /whole number/i],
      [true, /whole number/i],
      [undefined, /whole number/i],
    ])('tickets = %p', async (tickets, message) => {
      const event = await createEvent({ seats: 10 });
      const res = await book(event.id, { tickets });

      expect(res.status).toBe(422);
      expect(res.body).toMatchObject({ code: 'VALIDATION_ERROR', message: expect.stringMatching(message) });
      expect((await getEventRow(event.id)).available_seats).toBe(10);
      expect(await countRows('bookings')).toBe(0);
    });
  });

  it('rejects more tickets than seats left (409) and changes nothing', async () => {
    const event = await createEvent({ seats: 3 });
    const res = await book(event.id, { tickets: 4 });

    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ code: 'SEATS_UNAVAILABLE', message: 'Only 3 seats are left for this event.' });
    expect((await getEventRow(event.id)).available_seats).toBe(3);
    expect(await countRows('bookings')).toBe(0);
  });

  it('says "sold out" when no seats are left', async () => {
    const event = await createEvent({ seats: 0, totalSeats: 50 });
    const res = await book(event.id, { tickets: 1 });
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ code: 'SEATS_UNAVAILABLE', message: 'This event is sold out.' });
  });

  it('rejects an event that has already started and changes nothing', async () => {
    const event = await createEvent({ event_date: inDays(-1), seats: 10 });
    const res = await book(event.id, { tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('EVENT_STARTED');
    expect((await getEventRow(event.id)).available_seats).toBe(10);
  });

  it('answers 404 for an unknown or deleted event', async () => {
    expect((await book(9999, { tickets: 1 })).status).toBe(404);
    const deleted = await createEvent({ deleted_at: new Date() });
    expect((await book(deleted.id, { tickets: 1 })).status).toBe(404);
  });

  it('needs a logged-in user', async () => {
    const event = await createEvent();
    const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
    expect(res.status).toBe(401);
  });
});
