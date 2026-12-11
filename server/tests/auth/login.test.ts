import type { ApiItem } from '../helpers/types';
import request from 'supertest';
import app from '../../src/app';
import { createUser, createAdmin } from '../helpers/factories';

const login = (body: object) => request(app).post('/api/auth/login').send(body);

describe('POST /api/auth/login', () => {
  it('returns a token and the user for correct credentials', async () => {
    const user = await createUser({ email: 'asha@example.com', password: 'Tickets2026' });
    const res = await login({ email: 'asha@example.com', password: 'Tickets2026' });

    expect(res.status).toBe(200);
    expect(res.body.data.user).toEqual({ id: user.id, name: user.name, email: user.email, role: 'customer' });
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(JSON.stringify(res.body)).not.toMatch(/hash/i);
  });

  it('returns the admin role for an admin', async () => {
    await createAdmin({ email: 'admin@example.com', password: 'Admin2026x' });
    const res = await login({ email: 'admin@example.com', password: 'Admin2026x' });
    expect(res.body.data.user.role).toBe('admin');
  });

  it('accepts the email in any letter case', async () => {
    await createUser({ email: 'asha@example.com', password: 'Tickets2026' });
    const res = await login({ email: 'ASHA@example.com', password: 'Tickets2026' });
    expect(res.status).toBe(200);
  });

  it('rejects a wrong password with 401', async () => {
    await createUser({ email: 'asha@example.com', password: 'Tickets2026' });
    const res = await login({ email: 'asha@example.com', password: 'Wrong2026' });
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ success: false, code: 'INVALID_CREDENTIALS' });
  });

  it('gives the same answer for an unknown email, so emails cannot be probed', async () => {
    await createUser({ email: 'asha@example.com', password: 'Tickets2026' });
    const wrongPassword = await login({ email: 'asha@example.com', password: 'Wrong2026' });
    const unknownEmail = await login({ email: 'nobody@example.com', password: 'Wrong2026' });
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });

  it('rejects missing fields with 422', async () => {
    const res = await login({ email: '' });
    expect(res.status).toBe(422);
    expect(res.body.errors.map((e: ApiItem) => e.field).sort()).toEqual(['email', 'password']);
  });
});
