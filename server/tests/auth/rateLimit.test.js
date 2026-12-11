const request = require('supertest');
const { createApp } = require('../../src/app');

describe('rate limiting on auth endpoints', () => {
  it('returns 429 after too many login attempts from one client', async () => {
    const app = createApp({ authRateLimit: { windowMs: 60_000, max: 3 } });
    const attempt = () => request(app).post('/api/auth/login').send({ email: 'x@example.com', password: 'Wrong2026' });

    for (let i = 0; i < 3; i += 1) {
      expect((await attempt()).status).toBe(401);
    }
    const blocked = await attempt();
    expect(blocked.status).toBe(429);
    expect(blocked.body).toMatchObject({ success: false, code: 'TOO_MANY_REQUESTS' });
  });
});
