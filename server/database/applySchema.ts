/*
  Creates the tables from schema.sql. Shared by `npm run db:init` and the test setup.
  With { reset: true } it drops the tables first (refused in production).
*/
import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';
import config from '../src/config/environment';
import { buildConnectionOptions } from '../src/config/databaseOptions';
import { upgradeSchema } from './upgrades';

const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

export async function applySchema({ reset = false }: { reset?: boolean } = {}): Promise<void> {
  if (reset && config.isProduction) throw new Error('Refusing to drop tables in production.');

  const connection = await mysql.createConnection({ ...buildConnectionOptions(config.db), multipleStatements: true });

  try {
    if (reset) {
      await connection.query('SET FOREIGN_KEY_CHECKS = 0; DROP TABLE IF EXISTS bookings, events, users; SET FOREIGN_KEY_CHECKS = 1;');
    }
    await connection.query(fs.readFileSync(SCHEMA_PATH, 'utf8'));
    // Tables that already existed keep their data; columns added later are added here.
    await upgradeSchema(connection);
  } finally {
    await connection.end();
  }
}
