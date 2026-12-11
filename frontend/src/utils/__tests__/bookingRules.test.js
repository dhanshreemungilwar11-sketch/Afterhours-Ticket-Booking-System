import { describe, expect, it } from 'vitest';
import {
  FEW_SEATS_THRESHOLD,
  canBook,
  canCancel,
  getAvailability,
  hasEventStarted,
  validateTicketCount,
} from '../bookingRules';

const NOW = new Date('2026-12-11T10:00:00Z');
const future = '2026-12-20T14:00:00Z';
const past = '2026-12-01T14:00:00Z';

const event = (overrides = {}) => ({ id: 'ev_1', dateTime: future, seatsAvailable: 50, ticketPrice: 500, ...overrides });

describe('hasEventStarted', () => {
  it('is false for an event in the future', () => {
    expect(hasEventStarted(event(), NOW)).toBe(false);
  });

  it('is true for an event in the past', () => {
    expect(hasEventStarted(event({ dateTime: past }), NOW)).toBe(true);
  });

  it('is true at the exact start time', () => {
    expect(hasEventStarted(event({ dateTime: NOW.toISOString() }), NOW)).toBe(true);
  });
});

describe('getAvailability', () => {
  it('is "available" when plenty of seats are left', () => {
    expect(getAvailability(event(), NOW).status).toBe('available');
  });

  it('is "few" when seats are at or below the threshold', () => {
    expect(getAvailability(event({ seatsAvailable: FEW_SEATS_THRESHOLD }), NOW).status).toBe('few');
  });

  it('is "soldOut" when no seats are left', () => {
    expect(getAvailability(event({ seatsAvailable: 0 }), NOW).status).toBe('soldOut');
  });

  it('is "closed" once the event has started, even with seats left', () => {
    expect(getAvailability(event({ dateTime: past }), NOW).status).toBe('closed');
  });
});

describe('canBook', () => {
  it('allows an upcoming event with seats', () => {
    expect(canBook(event(), NOW)).toEqual({ allowed: true, reason: null });
  });

  it('blocks a sold-out event with a reason', () => {
    const result = canBook(event({ seatsAvailable: 0 }), NOW);
    expect(result.allowed).toBe(false);
    expect(result.reason).toMatch(/sold out/i);
  });

  it('blocks an event that has already started', () => {
    const result = canBook(event({ dateTime: past }), NOW);
    expect(result.allowed).toBe(false);
    expect(result.reason).toMatch(/already started/i);
  });
});

describe('validateTicketCount', () => {
  it.each([1, 2, '3', 50])('accepts %s when enough seats are left', (value) => {
    expect(validateTicketCount(value, 50)).toBeNull();
  });

  it.each([
    [0, /at least 1/i],
    [-2, /at least 1/i],
    [2.5, /whole number/i],
    ['2.5', /whole number/i],
    ['abc', /whole number/i],
    ['', /how many/i],
    [null, /how many/i],
    [undefined, /how many/i],
  ])('rejects %s', (value, message) => {
    expect(validateTicketCount(value, 50)).toMatch(message);
  });

  it('rejects more tickets than seats available and says how many are left', () => {
    expect(validateTicketCount(4, 3)).toMatch(/only 3 seats/i);
  });

  it('uses the singular for one seat left', () => {
    expect(validateTicketCount(2, 1)).toMatch(/only 1 seat /i);
  });
});

describe('canCancel', () => {
  const booking = (overrides = {}) => ({ id: 'bk_1', status: 'confirmed', event: event(), ...overrides });

  it('allows a confirmed booking for an upcoming event', () => {
    expect(canCancel(booking(), NOW)).toEqual({ allowed: true, reason: null });
  });

  it('blocks a booking that is already cancelled', () => {
    const result = canCancel(booking({ status: 'cancelled' }), NOW);
    expect(result.allowed).toBe(false);
    expect(result.reason).toMatch(/already cancelled/i);
  });

  it('blocks a booking for an event that has started', () => {
    const result = canCancel(booking({ event: event({ dateTime: past }) }), NOW);
    expect(result.allowed).toBe(false);
    expect(result.reason).toMatch(/started/i);
  });
});
