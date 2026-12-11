/*
  Numbered migrations (server/migrations/NNN_name.sql or .ts) run in order, once
  each, and are recorded in schema_migrations. Runs against the test database only.
*/
import type { RowDataPacket } from 'mysql2';
import { pool } from '../../src/config/database';
import { migrate } from '../../database/migrate';
import { firstRow } from '../helpers/factories';

const ALL = ['001_initial_schema', '002_event_media'];

async function tables(): Promise<string[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME',
  );
  return rows.map((row) => String(row.name));
}

async function recorded(): Promise<string[]> {
  const [rows] = await pool.query<RowDataPacket[]>('SELECT name FROM schema_migrations ORDER BY name');
  return rows.map((row) => String(row.name));
}

async function mediaColumns(): Promise<number> {
  const { total } = await firstRow(
    "SELECT COUNT(*) AS total FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'events' AND COLUMN_NAME IN ('image_url', 'description')",
  );
  return Number(total);
}

describe('database migrations', () => {
  afterAll(async () => {
    await migrate({ reset: true }); // leave the normal schema for the other test files
  });

  it('on an empty database, runs every migration in order and records each one', async () => {
    const applied = await migrate({ reset: true });
    expect(applied).toEqual(ALL);
    expect(await tables()).toEqual(['bookings', 'events', 'schema_migrations', 'users']);
    expect(await recorded()).toEqual(ALL);
    expect(await mediaColumns()).toBe(2);
  });

  it('running again changes nothing', async () => {
    await migrate({ reset: true });
    expect(await migrate()).toEqual([]);
    expect(await recorded()).toEqual(ALL);
  });

  it('adopts a database set up before migrations existed, keeping its data', async () => {
    await migrate({ reset: true });
    // The old setup: same tables, no media columns, no migrations table, some data.
    await pool.query('DROP TABLE schema_migrations');
    await pool.query('ALTER TABLE events DROP COLUMN image_url, DROP COLUMN description');
    await pool.query("INSERT INTO users (name, email, password_hash) VALUES ('Asha', 'asha@example.com', REPEAT('x', 60))");

    expect(await migrate()).toEqual(ALL);
    expect(await mediaColumns()).toBe(2);
    expect(await recorded()).toEqual(ALL);
    const { total } = await firstRow('SELECT COUNT(*) AS total FROM users');
    expect(Number(total)).toBe(1);
  });
});
