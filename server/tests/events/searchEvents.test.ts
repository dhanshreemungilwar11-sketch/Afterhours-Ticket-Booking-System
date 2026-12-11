import type { ApiItem } from '../helpers/types';
import request from 'supertest';
import app from '../../src/app';
import { createUser, tokenFor, createEvent, inDays, firstRow } from '../helpers/factories';

let token: string;
const search = (query: string) => request(app).get(`/api/events/search?${query}`).set('Authorization', `Bearer ${token}`);
const names = (res: request.Response): string[] => res.body.data.map((e: ApiItem) => e.name);

// Fixed dates so the date-range tests are exact.
const at = (iso: string): Date => new Date(iso);

beforeEach(async () => {
  token = tokenFor(await createUser());
  await createEvent({ name: 'Midnight Jazz on the Lake', venue: 'Futala Lake, Nagpur', category: 'concert', ticket_price: 799, event_date: at('2099-03-10T15:30:00Z') });
  await createEvent({ name: 'DevCon Pune', venue: 'JW Marriott, Pune', category: 'conference', ticket_price: 1499, event_date: at('2099-03-15T04:30:00Z') });
  await createEvent({ name: 'Hamlet', venue: 'Prithvi Theatre, Mumbai', category: 'theatre', ticket_price: 650, event_date: at('2099-03-20T13:30:00Z') });
  await createEvent({ name: 'Jazz Brunch', venue: 'Cafe, Nagpur', category: 'concert', ticket_price: 0, event_date: at('2099-04-01T05:00:00Z') });
  await createEvent({ name: 'Old Jazz Night', venue: 'Nagpur', category: 'concert', ticket_price: 300, event_date: inDays(-1) });
});

describe('GET /api/events/search', () => {
  it('needs a logged-in user', async () => {
    const res = await request(app).get('/api/events/search?q=jazz');
    expect(res.status).toBe(401);
  });

  it('with no filters returns all upcoming events', async () => {
    const res = await search('');
    expect(res.status).toBe(200);
    expect(names(res)).toEqual(['Midnight Jazz on the Lake', 'DevCon Pune', 'Hamlet', 'Jazz Brunch']);
  });

  it('searches the name (q), partial and case-insensitive, skipping past events', async () => {
    expect(names(await search('q=JAZZ'))).toEqual(['Midnight Jazz on the Lake', 'Jazz Brunch']);
  });

  it('searches the venue, partial and case-insensitive', async () => {
    expect(names(await search('venue=nagpur'))).toEqual(['Midnight Jazz on the Lake', 'Jazz Brunch']);
  });

  it('filters by category', async () => {
    expect(names(await search('category=theatre'))).toEqual(['Hamlet']);
  });

  it('rejects an unknown category', async () => {
    const res = await search('category=circus');
    expect(res.status).toBe(422);
    expect(res.body.errors[0].field).toBe('category');
  });

  it('filters by a date range of whole days (from and to are inclusive)', async () => {
    expect(names(await search('from=2099-03-15&to=2099-03-20'))).toEqual(['DevCon Pune', 'Hamlet']);
  });

  it('accepts exact ISO date-times for the range', async () => {
    expect(names(await search('from=2099-03-10T15:30:00Z&to=2099-03-15T04:29:59Z'))).toEqual(['Midnight Jazz on the Lake']);
  });

  it('rejects a start date after the end date', async () => {
    const res = await search('from=2099-03-20&to=2099-03-10');
    expect(res.status).toBe(422);
    expect(res.body.errors[0].field).toBe('to');
  });

  it('rejects an invalid date', async () => {
    expect((await search('from=next-week')).status).toBe(422);
  });

  it('filters by price range, inclusive', async () => {
    expect(names(await search('minPrice=650&maxPrice=799'))).toEqual(['Midnight Jazz on the Lake', 'Hamlet']);
    expect(names(await search('maxPrice=0'))).toEqual(['Jazz Brunch']);
  });

  it('rejects a min price above the max price, and negative prices', async () => {
    expect((await search('minPrice=900&maxPrice=100')).status).toBe(422);
    expect((await search('minPrice=-5')).status).toBe(422);
    expect((await search('maxPrice=abc')).status).toBe(422);
  });

  it('combines filters', async () => {
    expect(names(await search('q=jazz&maxPrice=100&venue=cafe'))).toEqual(['Jazz Brunch']);
  });

  it('paginates results', async () => {
    const res = await search('limit=2&page=2');
    expect(names(res)).toEqual(['Hamlet', 'Jazz Brunch']);
    expect(res.body.meta).toEqual({ page: 2, limit: 2, total: 4, totalPages: 2 });
  });

  it('returns an empty list, not an error, when nothing matches', async () => {
    const res = await search('q=opera');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  it('treats SQL in the search text as plain text', async () => {
    const res = await search(`q=${encodeURIComponent("' OR 1=1 --")}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    const { total } = await firstRow('SELECT COUNT(*) AS total FROM events');
    expect(total).toBe(5);
  });

  it('treats % and _ as literal characters, not wildcards', async () => {
    expect((await search('q=%25')).body.data).toEqual([]);
    expect((await search('q=_')).body.data).toEqual([]);
  });
});
