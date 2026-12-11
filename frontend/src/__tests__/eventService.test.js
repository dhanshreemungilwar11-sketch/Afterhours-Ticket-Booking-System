import { describe, expect, it } from 'vitest';
import { toSearchParams } from '../services/eventService';

describe('toSearchParams', () => {
  it('drops empty filters', () => {
    expect(toSearchParams({ q: 'jazz', venue: '', category: undefined, minPrice: '' })).toEqual({ q: 'jazz' });
  });

  it('turns the picked dates into the start and end of those days in the user’s own time zone', () => {
    const params = toSearchParams({ from: '2026-12-20', to: '2026-12-21' });
    expect(params.from).toBe(new Date(2026, 11, 20, 0, 0, 0, 0).toISOString());
    expect(params.to).toBe(new Date(2026, 11, 21, 23, 59, 59, 999).toISOString());
  });
});
