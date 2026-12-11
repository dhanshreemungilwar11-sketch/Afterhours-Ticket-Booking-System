const request = require('supertest');
const app = require('../../src/app');

describe('GET /api/health', () => {
  it('reports the API and database as up, without revealing configuration', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, data: { status: 'ok', database: 'up' } });
    const text = JSON.stringify(res.body);
    expect(text).not.toMatch(/localhost|afterhours_test|password|secret/i);
  });
});

describe('unknown routes and bad input', () => {
  it('answers an unknown route with a 404 in the standard error format', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ success: false, code: 'NOT_FOUND', message: expect.any(String) });
  });

  it('answers malformed JSON with a 400 instead of crashing', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email": ');
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ success: false, code: 'INVALID_JSON' });
  });

  it('sets basic security headers', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
