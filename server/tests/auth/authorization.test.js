/*
  The authenticate and authorize middleware, tested on a tiny app with one
  customer route and one admin route. (Real admin routes are tested in the
  event tests.)
*/
const express = require('express');
const request = require('supertest');
const authenticate = require('../../src/middleware/authenticate');
const authorize = require('../../src/middleware/authorize');
const { errorHandler } = require('../../src/middleware/errorHandler');
const { pool } = require('../../src/config/database');
const { createUser, createAdmin, tokenFor } = require('../helpers/factories');

const testApp = express();
testApp.get('/me', authenticate, (req, res) => res.json({ user: req.user }));
testApp.get('/admin-only', authenticate, authorize('admin'), (_req, res) => res.json({ ok: true }));
testApp.use(errorHandler);

const get = (path, token) => {
  const req = request(testApp).get(path);
  return token ? req.set('Authorization', `Bearer ${token}`) : req;
};

describe('authenticate', () => {
  it('rejects a request with no token', async () => {
    const res = await get('/me');
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ success: false, code: 'UNAUTHENTICATED' });
  });

  it('rejects a header that is not a Bearer token', async () => {
    const user = await createUser();
    const res = await request(testApp).get('/me').set('Authorization', `Token ${tokenFor(user)}`);
    expect(res.status).toBe(401);
  });

  it('rejects a token signed with the wrong secret', async () => {
    const user = await createUser();
    const res = await get('/me', tokenFor(user, { secret: 'not-the-real-secret' }));
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHENTICATED');
  });

  it('rejects a garbage token', async () => {
    const res = await get('/me', 'abc.def.ghi');
    expect(res.status).toBe(401);
  });

  it('rejects an expired token with a clear code', async () => {
    const user = await createUser();
    const res = await get('/me', tokenFor(user, { expiresIn: -10 }));
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ code: 'TOKEN_EXPIRED', message: expect.stringMatching(/expired/i) });
  });

  it('rejects a valid token for a user who no longer exists', async () => {
    const user = await createUser();
    const token = tokenFor(user);
    await pool.query('DELETE FROM users WHERE id = ?', [user.id]);
    const res = await get('/me', token);
    expect(res.status).toBe(401);
  });

  it('attaches the user from the database for a valid token', async () => {
    const user = await createUser({ name: 'Asha Rao' });
    const res = await get('/me', tokenFor(user));
    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: user.id, name: 'Asha Rao', email: user.email, role: 'customer' });
  });
});

describe('authorize', () => {
  it('blocks a customer from an admin route with 403', async () => {
    const user = await createUser();
    const res = await get('/admin-only', tokenFor(user));
    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ success: false, code: 'FORBIDDEN' });
  });

  it('lets an admin through', async () => {
    const admin = await createAdmin();
    const res = await get('/admin-only', tokenFor(admin));
    expect(res.status).toBe(200);
  });

  it('trusts the role in the database, not the role written in the token', async () => {
    const user = await createUser({ role: 'customer' });
    const forgedRoleToken = tokenFor(user, { role: 'admin' }); // signed, but the role claim is stale or wrong
    const res = await get('/admin-only', forgedRoleToken);
    expect(res.status).toBe(403);
  });
});
