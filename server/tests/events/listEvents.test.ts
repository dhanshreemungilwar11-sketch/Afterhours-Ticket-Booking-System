import type { ApiItem } from '../helpers/types';
import request from 'supertest';
import app from '../../src/app';
import { pool } from '../../src/config/database';
import { createUser, createAdmin, tokenFor, createEvent, inDays } from '../helpers/factories';

async function asCustomer() {
  return tokenFor(await createUser());
}

const get = (path: string, token: string) => request(app).get(path).set('Authorization', `Bearer ${token}`);

describe('GET /api/events', () => {
  it('needs a logged-in user', async () => {
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);
  });

  it('returns upcoming events only, soonest first', async () => {
    const later = await createEvent({ name: 'Later', event_date: inDays(20) });
    const sooner = await createEvent({ name: 'Sooner', event_date: inDays(2) });
    await createEvent({ name: 'Already happened', event_date: inDays(-1) });

    const res = await get('/api/events', await asCustomer());

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.map((e: ApiItem) => e.id)).toEqual([sooner.id, later.id]);
  });

  it('returns each event in the shape the frontend uses', async () => {
    const event = await createEvent({ event_code: 'NGP-JAZZ-01', ticket_price: 799.5, seats: 120, totalSeats: 150 });
    const res = await get('/api/events', await asCustomer());

    expect(res.body.data[0]).toEqual({
      id: event.id,
      eventCode: 'NGP-JAZZ-01',
      name: event.name,
      venue: event.venue,
      category: 'concert',
      dateTime: event.event_date.toISOString(),
      ticketPrice: 799.5,
      totalSeats: 150,
      seatsAvailable: 120,
      imageUrl: null,
      description: null,
    });
  });

  it('hides deleted events', async () => {
    const event = await createEvent();
    await pool.query('UPDATE events SET deleted_at = NOW(3) WHERE id = ?', [event.id]);
    const res = await get('/api/events', await asCustomer());
    expect(res.body.data).toEqual([]);
  });

  it('paginates with page and limit, and reports the totals', async () => {
    for (let i = 1; i <= 5; i += 1) await createEvent({ name: `Event ${i}`, event_date: inDays(i) });
    const res = await get('/api/events?page=2&limit=2', await asCustomer());

    expect(res.body.data.map((e: ApiItem) => e.name)).toEqual(['Event 3', 'Event 4']);
    expect(res.body.meta).toEqual({ page: 2, limit: 2, total: 5, totalPages: 3 });
  });

  it('uses page 1 and a limit of 50 by default', async () => {
    await createEvent();
    const res = await get('/api/events', await asCustomer());
    expect(res.body.meta).toEqual({ page: 1, limit: 50, total: 1, totalPages: 1 });
  });

  it.each(['limit=0', 'limit=101', 'limit=abc', 'page=0', 'page=-1'])('rejects %s with 422', async (query) => {
    const res = await get(`/api/events?${query}`, await asCustomer());
    expect(res.status).toBe(422);
  });

  it('lets an admin include past events', async () => {
    await createEvent({ name: 'Past', event_date: inDays(-3) });
    await createEvent({ name: 'Future', event_date: inDays(3) });
    const res = await get('/api/events?includePast=true', tokenFor(await createAdmin()));
    expect(res.body.data.map((e: ApiItem) => e.name)).toEqual(['Past', 'Future']);
  });

  it('does not let a customer include past events', async () => {
    const res = await get('/api/events?includePast=true', await asCustomer());
    expect(res.status).toBe(403);
  });
});

describe('GET /api/events/:id', () => {
  it('returns one event, even if it has already happened', async () => {
    const event = await createEvent({ event_date: inDays(-2) });
    const res = await get(`/api/events/${event.id}`, await asCustomer());
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ id: event.id, eventCode: event.event_code });
  });

  it.each(['9999', 'abc', '1.5', '-1'])('answers 404 for id %s', async (id) => {
    const res = await get(`/api/events/${id}`, await asCustomer());
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('NOT_FOUND');
  });

  it('answers 404 for a deleted event', async () => {
    const event = await createEvent();
    await pool.query('UPDATE events SET deleted_at = NOW(3) WHERE id = ?', [event.id]);
    const res = await get(`/api/events/${event.id}`, await asCustomer());
    expect(res.status).toBe(404);
  });
});
