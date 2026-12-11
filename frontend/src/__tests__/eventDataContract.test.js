/*
  The event service against the development mock, for the fields and options
  added to the API: imageUrl, description and sort. The mock must behave like
  the real backend so the redesign can be built and tested on it.
*/
import { describe, expect, it } from 'vitest';
import { createEvent, getEvent, listEvents, searchEvents, toSearchParams } from '../services/eventService';
import { signIn } from '../test/renderApp';

const PHOTO = 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=1600&q=80';
const future = () => new Date(Date.now() + 30 * 86400000).toISOString();

describe('event data: imageUrl and description', () => {
  it('every event has imageUrl and description keys', async () => {
    await signIn();
    const events = await listEvents();
    for (const event of events) {
      expect(event).toHaveProperty('imageUrl');
      expect(event).toHaveProperty('description');
    }
  });

  it('sample events come with a photo URL and a description', async () => {
    await signIn();
    const jazz = await getEvent('ev_1');
    expect(jazz.imageUrl).toMatch(/^https:\/\//);
    expect(jazz.description.length).toBeGreaterThan(20);
  });

  it('an admin can create an event with a photo and description', async () => {
    await signIn('admin');
    const created = await createEvent({
      eventCode: 'NEW-PHOTO-1',
      name: 'Photo Night',
      venue: 'Somewhere, Nagpur',
      category: 'concert',
      dateTime: future(),
      ticketPrice: 300,
      seatsAvailable: 20,
      imageUrl: PHOTO,
      description: 'A night of pictures.',
    });
    expect(created).toMatchObject({ imageUrl: PHOTO, description: 'A night of pictures.' });
  });

  it('rejects a non-https image URL with the API’s 422', async () => {
    await signIn('admin');
    const attempt = createEvent({
      eventCode: 'BAD-PHOTO-1',
      name: 'Bad Photo',
      venue: 'Somewhere',
      category: 'concert',
      dateTime: future(),
      ticketPrice: 300,
      seatsAvailable: 20,
      imageUrl: 'http://example.com/x.jpg',
    });
    await expect(attempt).rejects.toMatchObject({ response: { status: 422, data: { code: 'VALIDATION_ERROR' } } });
  });
});

describe('event data: sort', () => {
  it('passes sort through to the API', () => {
    expect(toSearchParams({ sort: 'price_asc', q: '' })).toEqual({ sort: 'price_asc' });
  });

  it('sorts by price in both directions', async () => {
    await signIn();
    const cheapFirst = (await searchEvents({ sort: 'price_asc' })).map((e) => e.ticketPrice);
    const dearFirst = (await searchEvents({ sort: 'price_desc' })).map((e) => e.ticketPrice);
    expect(cheapFirst).toEqual([...cheapFirst].sort((a, b) => a - b));
    expect(dearFirst).toEqual([...dearFirst].sort((a, b) => b - a));
  });

  it('rejects an unknown sort with 422', async () => {
    await signIn();
    await expect(searchEvents({ sort: 'name' })).rejects.toMatchObject({ response: { status: 422 } });
  });
});
