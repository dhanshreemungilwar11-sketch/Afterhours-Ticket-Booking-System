/*
  Optional photo and description on events (frontend redesign plan §7.2).
  imageUrl: an https URL up to 500 characters. description: up to 2,000 characters.
  Both come back as null when not set.
*/
import request from 'supertest';
import app from '../../src/app';
import { applySchema } from '../../database/applySchema';
import { pool } from '../../src/config/database';
import { createAdmin, createUser, createEvent, tokenFor, inDays, firstRow } from '../helpers/factories';

let adminToken: string;
beforeEach(async () => {
  adminToken = tokenFor(await createAdmin());
});

const PHOTO = 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=1600&q=80';

const newEvent = (overrides: Record<string, unknown> = {}) => ({
  eventCode: 'NGP-SUNBURN-27',
  name: 'Sunburn Nagpur',
  venue: 'Reshimbagh Ground, Nagpur',
  category: 'concert',
  dateTime: inDays(30).toISOString(),
  ticketPrice: 1299,
  seatsAvailable: 500,
  ...overrides,
});

const create = (body: object) => request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`).send(body);
const update = (id: number, body: object) =>
  request(app).put(`/api/events/${id}`).set('Authorization', `Bearer ${adminToken}`).send(body);

describe('event imageUrl and description', () => {
  it('saves and returns a photo URL and a trimmed description', async () => {
    const res = await create(newEvent({ imageUrl: PHOTO, description: '  Three stages, one night.  ' }));
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ imageUrl: PHOTO, description: 'Three stages, one night.' });
  });

  it('returns null for both when they are not given', async () => {
    const res = await create(newEvent());
    expect(res.body.data).toMatchObject({ imageUrl: null, description: null });
  });

  it.each([
    ['plain http', 'http://example.com/photo.jpg'],
    ['not a URL', 'just some text'],
    ['a javascript: link', 'javascript:alert(1)'],
    ['a data: URI', 'data:image/png;base64,AAAA'],
    ['a number', 42],
    ['over 500 characters', `https://example.com/${'a'.repeat(490)}`],
  ])('rejects an imageUrl that is %s', async (_label, imageUrl) => {
    const res = await create(newEvent({ imageUrl }));
    expect(res.status).toBe(422);
    expect(res.body.errors.map((e: { field: string }) => e.field)).toContain('imageUrl');
  });

  it('rejects a description over 2,000 characters, or one that is not text', async () => {
    expect((await create(newEvent({ description: 'x'.repeat(2001) }))).status).toBe(422);
    expect((await create(newEvent({ description: ['a'] }))).status).toBe(422);
  });

  it('can set, change and clear them on update', async () => {
    const event = await createEvent({ event_code: 'MEDIA-1' });
    const details = { ...newEvent({ eventCode: 'MEDIA-1' }) } as Record<string, unknown>;
    delete details.seatsAvailable;

    const set = await update(event.id, { ...details, imageUrl: PHOTO, description: 'Bring a jacket.' });
    expect(set.body.data).toMatchObject({ imageUrl: PHOTO, description: 'Bring a jacket.' });

    const cleared = await update(event.id, { ...details, imageUrl: null, description: '' });
    expect(cleared.status).toBe(200);
    expect(cleared.body.data).toMatchObject({ imageUrl: null, description: null });
  });

  it('includes them in lists, search, single events and bookings', async () => {
    const created = await create(newEvent({ imageUrl: PHOTO, description: 'Lights, bass, lake.' }));
    const customerToken = tokenFor(await createUser());
    const asCustomer = (path: string) => request(app).get(path).set('Authorization', `Bearer ${customerToken}`);

    expect((await asCustomer('/api/events')).body.data[0]).toMatchObject({ imageUrl: PHOTO });
    expect((await asCustomer('/api/events/search?q=sunburn')).body.data[0]).toMatchObject({ description: 'Lights, bass, lake.' });
    expect((await asCustomer(`/api/events/${created.body.data.id}`)).body.data).toMatchObject({ imageUrl: PHOTO });

    const booked = await request(app)
      .post(`/api/events/${created.body.data.id}/book`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ tickets: 1 });
    expect(booked.body.data.event).toMatchObject({ imageUrl: PHOTO, description: 'Lights, bass, lake.' });
  });
});

describe('upgrading an existing database', () => {
  afterAll(async () => {
    await applySchema({ reset: true }); // leave the normal schema for the other test files
  });

  it('adds the new columns to an events table created before they existed', async () => {
    await pool.query('ALTER TABLE events DROP COLUMN image_url, DROP COLUMN description');
    await applySchema();
    const { total } = await firstRow(
      "SELECT COUNT(*) AS total FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'events' AND COLUMN_NAME IN ('image_url', 'description')",
    );
    expect(Number(total)).toBe(2);
  });
});
