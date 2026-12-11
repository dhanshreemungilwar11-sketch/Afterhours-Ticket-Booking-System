/*
  One shared MySQL connection pool for the whole app.

  - timezone 'Z': JavaScript Dates are written and read as UTC.
  - Each new connection also sets its session time zone to UTC, so
    CURRENT_TIMESTAMP defaults in the schema are UTC too.
  - decimalNumbers: DECIMAL columns (prices) come back as numbers, not strings.
*/
import mysql, { type Pool, type PoolConnection } from 'mysql2/promise';
import config from './environment';

export const pool: Pool = mysql.createPool({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.name,
  ssl: config.db.ssl ? { rejectUnauthorized: true } : undefined,
  waitForConnections: true,
  connectionLimit: 10,
  timezone: 'Z',
  decimalNumbers: true,
  dateStrings: false,
});

pool.pool.on('connection', (connection) => {
  connection.query("SET time_zone = '+00:00'");
});

/** Anything that can run a query: the pool, or one connection inside a transaction. */
export type Queryable = Pool | PoolConnection;

/**
 * Runs `work(connection)` inside a transaction.
 * Commits if it resolves, rolls back if it throws, and always releases the connection.
 */
export async function withTransaction<T>(work: (connection: PoolConnection) => Promise<T>): Promise<T> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
