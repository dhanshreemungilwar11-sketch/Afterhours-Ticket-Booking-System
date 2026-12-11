import request from 'supertest';
import app from '../../src/app';
import { seedDatabase } from '../../database/seed';
import { countRows, firstRow } from '../helpers/factories';

const admin = { name: 'Riya Admin', email: 'Admin@AfterHours.dev', password: 'Str0ngAdminPass' };

describe('database seed (admin bootstrap)', () => {
  it('creates the first admin from the given details, with a hashed password', async () => {
    await seedDatabase({ admin });
    const row = await firstRow('SELECT name, email, role, password_hash FROM users');
    expect(row).toMatchObject({ name: 'Riya Admin', email: 'admin@afterhours.dev', role: 'admin' });
    expect(row.password_hash).not.toBe(admin.password);

    const login = await request(app).post('/api/auth/login').send({ email: admin.email, password: admin.password });
    expect(login.body.data.user.role).toBe('admin');
  });

  it('can run again safely: no duplicate admin and the password is not overwritten', async () => {
    await seedDatabase({ admin });
    await seedDatabase({ admin: { ...admin, password: 'An0therPassword' } });
    expect(await countRows('users')).toBe(1);
    const login = await request(app).post('/api/auth/login').send({ email: admin.email, password: admin.password });
    expect(login.status).toBe(200);
  });

  it.each([
    ['no email', { email: '' }],
    ['an invalid email', { email: 'admin' }],
    ['no password', { password: undefined }],
    ['a weak password', { password: 'admin123' }],
  ])('refuses to create an admin with %s', async (_label, change) => {
    await expect(seedDatabase({ admin: { ...admin, ...change } })).rejects.toThrow(/ADMIN_/);
    expect(await countRows('users')).toBe(0);
  });

  it('adds sample events only when asked, all upcoming, and only once', async () => {
    await seedDatabase({ admin });
    expect(await countRows('events')).toBe(0);

    await seedDatabase({ admin, sampleEvents: true });
    const created = await countRows('events');
    expect(created).toBeGreaterThanOrEqual(6);
    expect(await countRows('events', 'event_date <= UTC_TIMESTAMP()')).toBe(0);

    await seedDatabase({ admin, sampleEvents: true });
    expect(await countRows('events')).toBe(created);
  });

  it('adds the same fifteen sample events as the browser demo, across all four categories', async () => {
    await seedDatabase({ admin, sampleEvents: true });
    expect(await countRows('events')).toBe(15);
    for (const category of ['concert', 'conference', 'sports', 'theatre']) {
      expect(await countRows('events', `category = '${category}'`)).toBeGreaterThanOrEqual(3);
    }
  });

  it('gives every sample event its own https photo and a description', async () => {
    await seedDatabase({ admin, sampleEvents: true });
    expect(await countRows('events', "image_url LIKE 'https://images.unsplash.com/%'")).toBe(await countRows('events'));
    expect(await countRows('events', 'CHAR_LENGTH(description) > 40')).toBe(await countRows('events'));
    const { distinctPhotos, total } = await firstRow('SELECT COUNT(DISTINCT image_url) AS distinctPhotos, COUNT(*) AS total FROM events');
    expect(Number(distinctPhotos)).toBe(Number(total));
  });
});
