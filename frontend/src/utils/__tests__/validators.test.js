import { describe, expect, it } from 'vitest';
import { validateEventForm, validateLogin, validateRegistration } from '../validators';

describe('validateLogin', () => {
  it('passes with an email and password', () => {
    expect(validateLogin({ email: 'a@b.co', password: 'secret' })).toEqual({});
  });

  it('requires both fields', () => {
    const errors = validateLogin({ email: '', password: '' });
    expect(errors.email).toBeTruthy();
    expect(errors.password).toBeTruthy();
  });

  it('rejects a malformed email', () => {
    expect(validateLogin({ email: 'not-an-email', password: 'x' }).email).toMatch(/valid email/i);
  });
});

describe('validateRegistration', () => {
  const valid = { name: 'Asha Rao', email: 'asha@example.com', password: 'Tickets#2026', confirmPassword: 'Tickets#2026' };

  it('passes with valid details', () => {
    expect(validateRegistration(valid)).toEqual({});
  });

  it('requires a name of at least 2 characters', () => {
    expect(validateRegistration({ ...valid, name: ' a ' }).name).toBeTruthy();
  });

  it('requires a password of at least 8 characters with a letter and a number', () => {
    expect(validateRegistration({ ...valid, password: 'short1', confirmPassword: 'short1' }).password).toMatch(/8 characters/i);
    expect(validateRegistration({ ...valid, password: 'onlyletters', confirmPassword: 'onlyletters' }).password).toMatch(/number/i);
  });

  it('requires the passwords to match', () => {
    expect(validateRegistration({ ...valid, confirmPassword: 'different1' }).confirmPassword).toMatch(/match/i);
  });
});

describe('validateEventForm', () => {
  const NOW = new Date('2026-12-11T10:00:00Z');
  const valid = {
    eventCode: 'NGP-JAZZ-01',
    name: 'Midnight Jazz',
    venue: 'Futala Amphitheatre',
    category: 'concert',
    date: '2026-12-20',
    time: '19:30',
    ticketPrice: '799',
    seatsAvailable: '120',
  };

  it('passes a valid new event', () => {
    expect(validateEventForm(valid, { now: NOW })).toEqual({});
  });

  it('requires every field', () => {
    const errors = validateEventForm(
      { eventCode: '', name: '', venue: '', category: '', date: '', time: '', ticketPrice: '', seatsAvailable: '' },
      { now: NOW },
    );
    expect(Object.keys(errors).sort()).toEqual(
      ['category', 'date', 'eventCode', 'name', 'seatsAvailable', 'ticketPrice', 'time', 'venue'].sort(),
    );
  });

  it('only allows letters, numbers and dashes in the event code', () => {
    expect(validateEventForm({ ...valid, eventCode: 'bad code!' }, { now: NOW }).eventCode).toBeTruthy();
  });

  it('rejects a negative price but allows a free event', () => {
    expect(validateEventForm({ ...valid, ticketPrice: '-1' }, { now: NOW }).ticketPrice).toBeTruthy();
    expect(validateEventForm({ ...valid, ticketPrice: '0' }, { now: NOW })).toEqual({});
  });

  it('needs at least 1 seat for a new event', () => {
    expect(validateEventForm({ ...valid, seatsAvailable: '0' }, { now: NOW }).seatsAvailable).toBeTruthy();
    expect(validateEventForm({ ...valid, seatsAvailable: '2.5' }, { now: NOW }).seatsAvailable).toBeTruthy();
  });

  it('ignores seats when editing (seats only change through Add seats)', () => {
    expect(validateEventForm({ ...valid, seatsAvailable: '' }, { now: NOW, isEdit: true })).toEqual({});
  });

  it('rejects a date and time in the past', () => {
    expect(validateEventForm({ ...valid, date: '2026-12-01' }, { now: NOW }).date).toMatch(/future/i);
  });
});
