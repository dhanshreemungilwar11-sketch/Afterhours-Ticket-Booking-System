/*
  Runs the numbered migrations in server/migrations, in order, once each.

  - NNN_name.sql files run as SQL; NNN_name.ts files export `up(connection)`.
  - Each one that runs is recorded in schema_migrations, so the next run skips it.
  - The first migrations are written to be safe on a database created by the old
    setup script, so an existing database is adopted without losing data.
  - With { reset: true } every table is dropped first (refused in production).
*/
import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';
import type { Connection, RowDataPacket } from 'mysql2/promise';
import config from '../src/config/environment';
import { buildConnectionOptions } from '../src/config/databaseOptions';

const MIGRATIONS_DIR = path.join(__dirname, '..', 'migrations');
const MIGRATION_FILE = /^\d{3}_[a-z0-9_]+\.(sql|ts)$/;

interface CodeMigration {
  up(connection: Connection): Promise<void>;
}

function migrationFiles(): string[] {
  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((file) => MIGRATION_FILE.test(file))
    .sort();
}

async function alreadyApplied(connection: Connection): Promise<Set<string>> {
  await connection.query(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
       name       VARCHAR(255) NOT NULL,
       applied_at DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
       PRIMARY KEY (name)
     ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4`,
  );
  const [rows] = await connection.query<RowDataPacket[]>('SELECT name FROM schema_migrations');
  return new Set(rows.map((row) => String(row.name)));
}

async function run(connection: Connection, file: string): Promise<void> {
  const fullPath = path.join(MIGRATIONS_DIR, file);
  if (file.endsWith('.sql')) {
    await connection.query(fs.readFileSync(fullPath, 'utf8'));
    return;
  }
  // .ts migrations are loaded by tsx (npm scripts) or ts-jest (tests).
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const migration = require(fullPath) as CodeMigration;
  await migration.up(connection);
}

/** Applies pending migrations and returns their names (empty when up to date). */
export async function migrate({ reset = false }: { reset?: boolean } = {}): Promise<string[]> {
  if (reset && config.isProduction) throw new Error('Refusing to drop tables in production.');

  const connection = await mysql.createConnection({ ...buildConnectionOptions(config.db), multipleStatements: true });
  try {
    if (reset) {
      await connection.query(
        'SET FOREIGN_KEY_CHECKS = 0; DROP TABLE IF EXISTS bookings, events, users, schema_migrations; SET FOREIGN_KEY_CHECKS = 1;',
      );
    }
    const applied = await alreadyApplied(connection);
    const ran: string[] = [];
    for (const file of migrationFiles()) {
      const name = file.replace(/\.(sql|ts)$/, '');
      if (applied.has(name)) continue;
      await run(connection, file);
      await connection.query('INSERT INTO schema_migrations (name) VALUES (?)', [name]);
      ran.push(name);
    }
    return ran;
  } finally {
    await connection.end();
  }
}
