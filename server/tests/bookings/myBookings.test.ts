import type { ApiItem } from '../helpers/types';
import request from 'supertest';
import app from '../../src/app';
import { pool } from '../../src/config/database';
import { createUser, tokenFor, createEvent } from '../helpers/factories';

const bookAs = (token: string, eventId: number, tickets = 1) =>
  request(app).post(`/api/events/${eventId}/book`).set('Authorization', `Bearer ${token}`).send({ tickets });
const myBookings = (token: string) => request(app).get('/api/bookings/me').set('Authorization', `Bearer ${token}`);

describe('GET /api/bookings/me', () => {
  it('needs a logged-in user', async () => {
    expect((await request(app).get('/api/bookings/me')).status).toBe(401);
  });

  it('returns only my bookings, newest first, with the event details', async () => {
    const me = tokenFor(await createUser());
    const someoneElse = tokenFor(await createUser());
    const jazz = await createEvent({ name: 'Jazz', event_code: 'JAZZ-1' });
    const hamlet = await createEvent({ name: 'Hamlet', event_code: 'HAMLET-1', category: 'theatre' });

    await bookAs(me, jazz.id, 2);
    await bookAs(someoneElse, jazz.id, 1);
    await bookAs(me, hamlet.id, 1);

    const res = await myBookings(me);
    expect(res.status).toBe(200);
    expect(res.body.data.map((b: ApiItem) => b.event.name)).toEqual(['Hamlet', 'Jazz']);
    expect(res.body.data[1]).toMatchObject({
      tickets: 2,
      totalPrice: 1000,
      status: 'confirmed',
      event: { id: jazz.id, eventCode: 'JAZZ-1', name: 'Jazz', venue: jazz.venue, dateTime: jazz.event_date.toISOString() },
    });
  });

  it('keeps cancelled bookings, and bookings for events that were later deleted', async () => {
    const me = tokenFor(await createUser());
    const event = await createEvent();
    const { body } = await bookAs(me, event.id, 1);
    await request(app).post(`/api/bookings/${body.data.id}/cancel`).set('Authorization', `Bearer ${me}`);
    await pool.query('UPDATE events SET deleted_at = NOW(3) WHERE id = ?', [event.id]);

    const res = await myBookings(me);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({ status: 'cancelled', event: { id: event.id } });
  });

  it('returns an empty list when I have no bookings', async () => {
    const res = await myBookings(tokenFor(await createUser()));
    expect(res.body.data).toEqual([]);
  });
});
