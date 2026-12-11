/*
  Contract check between the two halves of the repo.

  Reads every httpClient call in frontend/src/services and sends that method
  + path to the API (as an admin, with ids filled in). Each call must reach
  a real route and answer in the standard envelope. If someone adds a call
  to the frontend without the backend route, or renames a route, this fails.
*/
import fs from 'fs';
import path from 'path';
import request from 'supertest';
import app from '../../src/app';
import { createAdmin, createEvent, createBookingRow, tokenFor } from '../helpers/factories';

const SERVICES_DIR = path.resolve(__dirname, '../../../frontend/src/services');
const CALL = /httpClient\.(get|post|put|delete)\(\s*[`'](\/[^`']+)[`']/g;

function frontendCalls(): { method: 'get' | 'post' | 'put' | 'delete'; path: string }[] {
  const files = fs.readdirSync(SERVICES_DIR).filter((f) => f.endsWith('Service.js'));
  return files.flatMap((file) => {
    const source = fs.readFileSync(path.join(SERVICES_DIR, file), 'utf8');
    return [...source.matchAll(CALL)].map((m) => ({ method: m[1] as 'get' | 'post' | 'put' | 'delete', path: m[2] as string }));
  });
}

describe('frontend ↔ backend contract', () => {
  const calls = frontendCalls();

  it('finds the frontend’s API calls', () => {
    expect(calls.length).toBeGreaterThanOrEqual(12);
  });

  it.each(calls.map((c) => [c.method.toUpperCase(), c.path, c]))('%s %s has a backend route that answers in the envelope', async (_m, _p, call) => {
    const admin = await createAdmin();
    const event = await createEvent();
    const booking = await createBookingRow({ userId: admin.id, eventId: event.id });
    const url = `/api${call.path}`
      .replace(/\$\{(eventId|id)\}/g, String(event.id))
      .replace(/\$\{bookingId\}/g, String(booking.id));

    const res = await request(app)[call.method](url).set('Authorization', `Bearer ${tokenFor(admin)}`).send({});

    expect(res.body.message).not.toMatch(/^No route for/);
    expect(typeof res.body.success).toBe('boolean');
    expect(res.body).toHaveProperty(res.body.success ? 'data' : 'code');
  });
});
