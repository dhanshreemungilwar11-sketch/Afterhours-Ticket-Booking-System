import { describe, expect, it } from 'vitest';
import { CATEGORIES, categoryLabel, categoryMeta, eventPhoto } from '../categories';
import { CATEGORY_PHOTOS } from '../../assets/photos';

describe('categories', () => {
  it('shows the API’s four categories with the redesign’s labels (concert is “Music”)', () => {
    expect(CATEGORIES.map((c) => [c.value, c.label])).toEqual([
      ['concert', 'Music'],
      ['conference', 'Conferences'],
      ['sports', 'Sports'],
      ['theatre', 'Theatre'],
    ]);
  });

  it('has a singular label for badges', () => {
    expect(categoryLabel('concert')).toBe('Music');
    expect(categoryLabel('conference')).toBe('Conference');
    expect(categoryLabel('sports')).toBe('Sports');
    expect(categoryLabel('theatre')).toBe('Theatre');
  });

  it('gives each category its own accent colour', () => {
    const accents = CATEGORIES.map((c) => categoryMeta(c.value).accent);
    expect(new Set(accents).size).toBe(4);
  });

  it('falls back to something sensible for an unknown category', () => {
    expect(categoryLabel('circus')).toBe('circus');
    expect(categoryMeta('circus').accent).toBeTruthy();
  });
});

describe('eventPhoto', () => {
  const event = { id: 1, eventCode: 'NGP-JAZZ-01', name: 'Midnight Jazz', category: 'concert', imageUrl: null };

  it('uses the event’s own photo when it has one, described by the event name', () => {
    const photo = eventPhoto({ ...event, imageUrl: 'https://example.com/jazz.jpg' });
    expect(photo.src).toBe('https://example.com/jazz.jpg');
    expect(photo.alt).toBe('Photo for Midnight Jazz');
  });

  it('otherwise uses a photo from the event’s category, with that photo’s own description', () => {
    const photo = eventPhoto(event);
    const pool = CATEGORY_PHOTOS.concert;
    expect(pool.map((p) => p.alt)).toContain(photo.alt);
    expect(photo.src).toMatch(/^https:\/\/images\.unsplash\.com\/photo-/);
  });

  it('picks the same category photo for the same event every time', () => {
    expect(eventPhoto(event).src).toBe(eventPhoto({ ...event }).src);
  });

  it('spreads events across the category’s photos', () => {
    const codes = Array.from({ length: 30 }, (_, i) => `EV-${i}`);
    const srcs = new Set(codes.map((code) => eventPhoto({ ...event, eventCode: code }).src));
    expect(srcs.size).toBe(CATEGORY_PHOTOS.concert.length);
  });

  it('lists a category photo as the fallback when the event’s own photo fails', () => {
    const photo = eventPhoto({ ...event, imageUrl: 'https://example.com/broken.jpg' });
    expect(photo.fallback).toMatch(/^https:\/\/images\.unsplash\.com\/photo-/);
    expect(photo.fallback).not.toBe(photo.src);
  });
});
