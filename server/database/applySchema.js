/*
  Creates the tables from schema.sql. Shared by `npm run db:init` and the test setup.
  With { reset: true } it drops the tables first (refused in production).
*/
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const config = require('../src/config/environment');

const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

async function applySchema({ reset = false } = {}) {
  if (reset && config.isProduction) throw new Error('Refusing to drop tables in production.');

  const connection = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: config.db.name,
    ssl: config.db.ssl ? { rejectUnauthorized: true } : undefined,
    multipleStatements: true,
  });

  try {
    if (reset) {
      await connection.query('SET FOREIGN_KEY_CHECKS = 0; DROP TABLE IF EXISTS bookings, events, users; SET FOREIGN_KEY_CHECKS = 1;');
    }
    await connection.query(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  } finally {
    await connection.end();
  }
}

module.exports = { applySchema };
