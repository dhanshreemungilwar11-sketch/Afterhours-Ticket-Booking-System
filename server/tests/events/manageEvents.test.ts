import type { ApiItem } from '../helpers/types';
import request from 'supertest';
import app from '../../src/app';
import { type TestUser, createUser, createAdmin, tokenFor, createEvent, createBookingRow, getEventRow, inDays, firstRow } from '../helpers/factories';

let adminToken: string;
let customerToken: string;
let customer: TestUser;

beforeEach(async () => {
  adminToken = tokenFor(await createAdmin());
  customer = await createUser();
  customerToken = tokenFor(customer);
});

const as = (token: string) => ({
  post: (path: string, body: object) => request(app).post(path).set('Authorization', `Bearer ${token}`).send(body),
  put: (path: string, body: object) => request(app).put(path).set('Authorization', `Bearer ${token}`).send(body),
  del: (path: string) => request(app).delete(path).set('Authorization', `Bearer ${token}`),
  get: (path: string) => request(app).get(path).set('Authorization', `Bearer ${token}`),
});

const newEvent = (overrides = {}) => ({
  eventCode: 'ngp-sunburn-27 ',
  name: 'Sunburn Nagpur',
  venue: 'Reshimbagh Ground, Nagpur',
  category: 'concert',
  dateTime: inDays(30).toISOString(),
  ticketPrice: 1299.5,
  seatsAvailable: 500,
  ...overrides,
});

describe('POST /api/events', () => {
  it('lets an admin create an event; the code is trimmed and uppercased', async () => {
    const res = await as(adminToken).post('/api/events', newEvent());

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      id: expect.any(Number),
      eventCode: 'NGP-SUNBURN-27',
      name: 'Sunburn Nagpur',
      category: 'concert',
      ticketPrice: 1299.5,
      totalSeats: 500,
      seatsAvailable: 500,
    });
  });

  it('ignores fields the client may not set (id, totalSeats, deletedAt)', async () => {
    const res = await as(adminToken).post('/api/events', newEvent({ id: 999, totalSeats: 9999, deletedAt: '2020-01-01' }));
    expect(res.status).toBe(201);
    expect(res.body.data.id).not.toBe(999);
    expect(res.body.data.totalSeats).toBe(500);
  });

  it('blocks customers (403) and guests (401)', async () => {
    expect((await as(customerToken).post('/api/events', newEvent())).status).toBe(403);
    expect((await request(app).post('/api/events').send(newEvent())).status).toBe(401);
  });

  it('rejects a duplicate event code, ignoring case and spaces', async () => {
    await createEvent({ event_code: 'NGP-SUNBURN-27' });
    const res = await as(adminToken).post('/api/events', newEvent({ eventCode: ' ngp-sunburn-27' }));
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ code: 'EVENT_CODE_TAKEN', message: expect.stringContaining('NGP-SUNBURN-27') });
  });

  it.each([
    ['missing name', { name: '' }, 'name'],
    ['missing venue', { venue: undefined }, 'venue'],
    ['bad event code characters', { eventCode: 'bad code!' }, 'eventCode'],
    ['too short event code', { eventCode: 'AB' }, 'eventCode'],
    ['unknown category', { category: 'circus' }, 'category'],
    ['date in the past', { dateTime: inDays(-1).toISOString() }, 'dateTime'],
    ['date that is not a date', { dateTime: 'tomorrow' }, 'dateTime'],
    ['negative price', { ticketPrice: -1 }, 'ticketPrice'],
    ['price with 3 decimals', { ticketPrice: 10.555 }, 'ticketPrice'],
    ['price as text', { ticketPrice: '500' }, 'ticketPrice'],
    ['zero seats', { seatsAvailable: 0 }, 'seatsAvailable'],
    ['decimal seats', { seatsAvailable: 2.5 }, 'seatsAvailable'],
    ['seats as text', { seatsAvailable: '100' }, 'seatsAvailable'],
  ])('rejects %s with 422', async (_label, change, field) => {
    const res = await as(adminToken).post('/api/events', newEvent(change));
    expect(res.status).toBe(422);
    expect(res.body.errors.map((e: ApiItem) => e.field)).toContain(field);
  });

  it('allows a free event (price 0)', async () => {
    const res = await as(adminToken).post('/api/events', newEvent({ ticketPrice: 0 }));
    expect(res.status).toBe(201);
    expect(res.body.data.ticketPrice).toBe(0);
  });
});

describe('PUT /api/events/:id', () => {
  const update = (overrides = {}) => {
    const { seatsAvailable: _seats, ...body } = newEvent({ eventCode: 'NGP-JAZZ-02', name: 'Jazz, second night', ...overrides });
    return body;
  };

  it('updates an event and returns it', async () => {
    const event = await createEvent({ seats: 40, totalSeats: 50 });
    const res = await as(adminToken).put(`/api/events/${event.id}`, update({ ticketPrice: 900 }));

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ id: event.id, eventCode: 'NGP-JAZZ-02', name: 'Jazz, second night', ticketPrice: 900 });
    expect(res.body.data).toMatchObject({ totalSeats: 50, seatsAvailable: 40 }); // seats untouched
  });

  it('allows keeping the event’s own code', async () => {
    const event = await createEvent({ event_code: 'KEEP-ME' });
    const res = await as(adminToken).put(`/api/events/${event.id}`, update({ eventCode: 'keep-me' }));
    expect(res.status).toBe(200);
  });

  it('rejects another event’s code', async () => {
    await createEvent({ event_code: 'TAKEN-1' });
    const event = await createEvent();
    const res = await as(adminToken).put(`/api/events/${event.id}`, update({ eventCode: 'taken-1' }));
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('EVENT_CODE_TAKEN');
  });

  it.each(['seatsAvailable', 'totalSeats'])('refuses to change %s here (seats change only through add-seats)', async (field) => {
    const event = await createEvent();
    const res = await as(adminToken).put(`/api/events/${event.id}`, { ...update(), [field]: 10 });
    expect(res.status).toBe(422);
    expect(res.body.errors[0]).toMatchObject({ field, message: expect.stringMatching(/add seats/i) });
    expect((await getEventRow(event.id)).available_seats).toBe(100);
  });

  it('does not change the price customers already paid', async () => {
    const event = await createEvent({ ticket_price: 500 });
    await createBookingRow({ userId: customer.id, eventId: event.id, tickets: 2, unitPrice: 500 });
    await as(adminToken).put(`/api/events/${event.id}`, update({ ticketPrice: 800 }));

    const booking = await firstRow('SELECT unit_price, total_price FROM bookings WHERE event_id = ?', [event.id]);
    expect(booking).toEqual({ unit_price: 500, total_price: 1000 });
  });

  it('refuses to edit an event that has already started', async () => {
    const event = await createEvent({ event_date: inDays(-1) });
    const res = await as(adminToken).put(`/api/events/${event.id}`, update());
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('EVENT_STARTED');
  });

  it('validates the whole update', async () => {
    const event = await createEvent();
    const res = await as(adminToken).put(`/api/events/${event.id}`, update({ name: '', ticketPrice: -5 }));
    expect(res.status).toBe(422);
    expect(res.body.errors.map((e: ApiItem) => e.field).sort()).toEqual(['name', 'ticketPrice']);
  });

  it('answers 404 for an unknown or deleted event, and 403 for customers', async () => {
    expect((await as(adminToken).put('/api/events/9999', update())).status).toBe(404);
    const deleted = await createEvent({ deleted_at: new Date() });
    expect((await as(adminToken).put(`/api/events/${deleted.id}`, update())).status).toBe(404);
    const event = await createEvent();
    expect((await as(customerToken).put(`/api/events/${event.id}`, update())).status).toBe(403);
  });
});

describe('DELETE /api/events/:id', () => {
  it('soft-deletes an event with no bookings: hidden from the API, row kept', async () => {
    const event = await createEvent();
    const res = await as(adminToken).del(`/api/events/${event.id}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect((await as(customerToken).get(`/api/events/${event.id}`)).status).toBe(404);
    expect((await getEventRow(event.id)).deleted_at).toBeInstanceOf(Date);
  });

  it('refuses to delete an event with confirmed bookings (409)', async () => {
    const event = await createEvent();
    await createBookingRow({ userId: customer.id, eventId: event.id, tickets: 2 });
    const res = await as(adminToken).del(`/api/events/${event.id}`);

    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ code: 'EVENT_HAS_BOOKINGS', message: expect.stringContaining('1 confirmed booking') });
    expect((await getEventRow(event.id)).deleted_at).toBeNull();
  });

  it('deletes an event whose bookings were all cancelled, keeping that booking history', async () => {
    const event = await createEvent();
    await createBookingRow({ userId: customer.id, eventId: event.id, status: 'cancelled' });
    const res = await as(adminToken).del(`/api/events/${event.id}`);

    expect(res.status).toBe(200);
    const { total } = await firstRow('SELECT COUNT(*) AS total FROM bookings WHERE event_id = ?', [event.id]);
    expect(total).toBe(1);
  });

  it('answers 404 for an unknown event and 403 for customers', async () => {
    expect((await as(adminToken).del('/api/events/9999')).status).toBe(404);
    const event = await createEvent();
    expect((await as(customerToken).del(`/api/events/${event.id}`)).status).toBe(403);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('adds seats to both total and available seats', async () => {
    const event = await createEvent({ seats: 3, totalSeats: 10 });
    const res = await as(adminToken).post(`/api/events/${event.id}/add-seats`, { seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ totalSeats: 60, seatsAvailable: 53 });
    const row = await getEventRow(event.id);
    expect([row.total_seats, row.available_seats]).toEqual([60, 53]);
  });

  it.each([0, -5, 2.5, '10', null, undefined, 100001])('rejects seats = %p with 422 and changes nothing', async (seats) => {
    const event = await createEvent({ seats: 10 });
    const res = await as(adminToken).post(`/api/events/${event.id}/add-seats`, { seats });
    expect(res.status).toBe(422);
    expect((await getEventRow(event.id)).available_seats).toBe(10);
  });

  it('refuses to add seats to an event that has started', async () => {
    const event = await createEvent({ event_date: inDays(-1) });
    const res = await as(adminToken).post(`/api/events/${event.id}/add-seats`, { seats: 5 });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('EVENT_STARTED');
  });

  it('answers 404 for an unknown event and 403 for customers', async () => {
    expect((await as(adminToken).post('/api/events/9999/add-seats', { seats: 5 })).status).toBe(404);
    const event = await createEvent();
    expect((await as(customerToken).post(`/api/events/${event.id}/add-seats`, { seats: 5 })).status).toBe(403);
  });
});
