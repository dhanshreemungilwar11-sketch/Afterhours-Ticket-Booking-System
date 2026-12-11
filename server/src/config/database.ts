/*
  One shared MySQL connection pool for the whole app.

  Connection settings come from buildConnectionOptions (UTC dates, numeric
  DECIMALs, TLS or key retrieval). Each new connection also sets its session
  time zone to UTC, so CURRENT_TIMESTAMP defaults in the schema are UTC too.
*/
import mysql, { type Pool, type PoolConnection } from 'mysql2/promise';
import config from './environment';
import { buildConnectionOptions } from './databaseOptions';

export const pool: Pool = mysql.createPool({
  ...buildConnectionOptions(config.db),
  waitForConnections: true,
  connectionLimit: 10,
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
