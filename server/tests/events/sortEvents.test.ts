/*
  sort on GET /api/events and GET /api/events/search (frontend redesign plan §7.3):
    date (default)  soonest first
    price_asc       cheapest first, ties soonest first
    price_desc      most expensive first, ties soonest first
*/
import request from 'supertest';
import app from '../../src/app';
import { createUser, createEvent, tokenFor, inDays } from '../helpers/factories';
import type { ApiItem } from '../helpers/types';

let token: string;
const get = (path: string) => request(app).get(path).set('Authorization', `Bearer ${token}`);
const names = (res: request.Response): string[] => res.body.data.map((e: ApiItem) => e.name);

beforeEach(async () => {
  token = tokenFor(await createUser());
  await createEvent({ name: 'Mid A', ticket_price: 500, event_date: inDays(1) });
  await createEvent({ name: 'Cheap', ticket_price: 100, event_date: inDays(4) });
  await createEvent({ name: 'Pricey', ticket_price: 2000, event_date: inDays(3) });
  await createEvent({ name: 'Mid B', ticket_price: 500, event_date: inDays(2) });
});

describe('sort', () => {
  it('defaults to soonest first, and sort=date is the same', async () => {
    const expected = ['Mid A', 'Mid B', 'Pricey', 'Cheap'];
    expect(names(await get('/api/events'))).toEqual(expected);
    expect(names(await get('/api/events?sort=date'))).toEqual(expected);
  });

  it('sorts by price, cheapest first, with ties by date', async () => {
    expect(names(await get('/api/events?sort=price_asc'))).toEqual(['Cheap', 'Mid A', 'Mid B', 'Pricey']);
  });

  it('sorts by price, most expensive first, with ties by date', async () => {
    expect(names(await get('/api/events?sort=price_desc'))).toEqual(['Pricey', 'Mid A', 'Mid B', 'Cheap']);
  });

  it('works on search together with filters and pagination', async () => {
    expect(names(await get('/api/events/search?q=mid&sort=price_desc'))).toEqual(['Mid A', 'Mid B']);
    const page2 = await get('/api/events/search?sort=price_asc&limit=2&page=2');
    expect(names(page2)).toEqual(['Mid B', 'Pricey']);
    expect(page2.body.meta).toMatchObject({ page: 2, total: 4 });
  });

  it.each(['/api/events?sort=name', '/api/events/search?sort=price', '/api/events?sort='])('rejects %s with 422', async (path) => {
    const res = await get(path);
    expect(res.status).toBe(422);
    expect(res.body.errors[0].field).toBe('sort');
  });
});
