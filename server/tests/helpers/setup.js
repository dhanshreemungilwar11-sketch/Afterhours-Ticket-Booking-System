// Runs around every test file: each test starts with empty tables.
const { pool } = require('../../src/config/database');

beforeEach(async () => {
  await pool.query('SET FOREIGN_KEY_CHECKS = 0');
  await pool.query('TRUNCATE TABLE bookings');
  await pool.query('TRUNCATE TABLE events');
  await pool.query('TRUNCATE TABLE users');
  await pool.query('SET FOREIGN_KEY_CHECKS = 1');
});

afterAll(async () => {
  await pool.end();
});
