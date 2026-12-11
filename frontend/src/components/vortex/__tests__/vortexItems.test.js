import { describe, expect, it } from 'vitest';
import { buildVortexItems, cardCountForWidth } from '../vortexItems';
import { CATEGORIES } from '../../../utils/categories';

describe('vortex items', () => {
  it('makes three cards per category: twelve in all', () => {
    const items = buildVortexItems(12);
    expect(items).toHaveLength(12);
    for (const { value } of CATEGORIES) {
      expect(items.filter((item) => item.category === value)).toHaveLength(3);
    }
  });

  it('alternates categories so neighbouring cards never share a colour', () => {
    const items = buildVortexItems(12);
    items.slice(1).forEach((item, i) => expect(item.category).not.toBe(items[i].category));
  });

  it('keeps every category when fewer cards fit (smaller screens)', () => {
    const items = buildVortexItems(8);
    expect(items).toHaveLength(8);
    expect(new Set(items.map((item) => item.category)).size).toBe(4);
  });

  it('gives every card a unique key, a photo with alt text, its label and a link to that category', () => {
    const items = buildVortexItems(12);
    expect(new Set(items.map((item) => item.key)).size).toBe(12);
    for (const item of items) {
      expect(item.photo).toMatch(/^https:\/\/images\.unsplash\.com\//);
      expect(item.alt).toBeTruthy();
      expect(item.label).toBeTruthy();
      expect(item.line).toBeTruthy();
      expect(item.description).toBeTruthy();
      expect(item.kinds).toBeTruthy();
      expect(item.href).toBe(`/events?category=${item.category}`);
    }
  });

  it('styles each card as a poster: a frame colour from the palette and a layout, neighbours never identical', () => {
    const items = buildVortexItems(12);
    for (const item of items) {
      expect(['red', 'cream', 'ember', 'sand']).toContain(item.frame);
      expect(['band', 'side', 'caption']).toContain(item.layout);
    }
    items.slice(1).forEach((item, i) => {
      expect(item.frame).not.toBe(items[i].frame);
      expect(item.layout).not.toBe(items[i].layout);
    });
  });

  it('labels the API categories the way the redesign does', () => {
    const labels = Object.fromEntries(buildVortexItems(4).map((item) => [item.category, item.label]));
    expect(labels).toEqual({ concert: 'Music', conference: 'Conferences', sports: 'Sports', theatre: 'Theatre' });
  });

  it('shows 12 cards on wide screens and 8 on tablets and phones', () => {
    expect(cardCountForWidth(1440)).toBe(12);
    expect(cardCountForWidth(1024)).toBe(12);
    expect(cardCountForWidth(1023)).toBe(8);
    expect(cardCountForWidth(375)).toBe(8);
  });
});
