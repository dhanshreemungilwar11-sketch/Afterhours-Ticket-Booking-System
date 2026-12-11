const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const app = require('../../src/app');
const { pool } = require('../../src/config/database');
const { createUser } = require('../helpers/factories');

const valid = { name: 'Asha Rao', email: 'asha@example.com', password: 'Tickets2026' };
const register = (body) => request(app).post('/api/auth/register').send(body);

describe('POST /api/auth/register', () => {
  it('creates a customer and returns a token and safe user details', async () => {
    const res = await register(valid);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user).toEqual({ id: expect.any(Number), name: 'Asha Rao', email: 'asha@example.com', role: 'customer' });
    expect(res.body.data.token).toEqual(expect.any(String));
    expect(JSON.stringify(res.body)).not.toMatch(/password|hash/i);
  });

  it('stores a bcrypt hash, never the password itself', async () => {
    await register(valid);
    const [[row]] = await pool.query('SELECT password_hash FROM users WHERE email = ?', [valid.email]);
    expect(row.password_hash).not.toBe(valid.password);
    expect(await bcrypt.compare(valid.password, row.password_hash)).toBe(true);
  });

  it('puts the user id and role in the token, with an expiry', async () => {
    const res = await register(valid);
    const payload = jwt.decode(res.body.data.token);
    expect(payload).toMatchObject({ sub: String(res.body.data.user.id), role: 'customer' });
    expect(payload.exp).toBeGreaterThan(Date.now() / 1000);
  });

  it('ignores a role sent in the body, so nobody can sign up as an admin', async () => {
    const res = await register({ ...valid, role: 'admin', isAdmin: true });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('customer');
  });

  it('trims and lowercases the email', async () => {
    const res = await register({ ...valid, email: '  Asha@Example.COM ' });
    expect(res.body.data.user.email).toBe('asha@example.com');
  });

  it('rejects an email that is already registered, ignoring case', async () => {
    await createUser({ email: 'asha@example.com' });
    const res = await register({ ...valid, email: 'ASHA@example.com' });
    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ success: false, code: 'EMAIL_TAKEN' });
  });

  it.each([
    ['an invalid email', { email: 'not-an-email' }, 'email'],
    ['a missing email', { email: undefined }, 'email'],
    ['a short password', { password: 'abc12' }, 'password'],
    ['a password without a number', { password: 'onlyletters' }, 'password'],
    ['a password without a letter', { password: '1234567890' }, 'password'],
    ['a missing name', { name: '' }, 'name'],
    ['a name that is only spaces', { name: '   ' }, 'name'],
  ])('rejects %s with a 422 naming the field', async (_label, change, field) => {
    const res = await register({ ...valid, ...change });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('VALIDATION_ERROR');
    expect(res.body.errors).toEqual(expect.arrayContaining([expect.objectContaining({ field })]));
  });

  it('does not create a user when validation fails', async () => {
    await register({ ...valid, password: 'short' });
    const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM users');
    expect(total).toBe(0);
  });
});
