/*
  002: optional photo and description on events (used by the frontend's cards and event page).

  MySQL has no "ADD COLUMN IF NOT EXISTS", so each column is checked first; this
  also makes the migration safe on a database where the columns already exist.
*/
import type { Connection, RowDataPacket } from 'mysql2/promise';

// Fixed strings written here, never user input.
const COLUMNS = [
  { column: 'image_url', definition: 'VARCHAR(500) NULL AFTER available_seats' },
  { column: 'description', definition: 'TEXT NULL AFTER image_url' },
];

async function hasColumn(connection: Connection, column: string): Promise<boolean> {
  const [rows] = await connection.query<RowDataPacket[]>(
    "SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'events' AND COLUMN_NAME = ?",
    [column],
  );
  return rows.length > 0;
}

export async function up(connection: Connection): Promise<void> {
  for (const { column, definition } of COLUMNS) {
    if (!(await hasColumn(connection, column))) {
      await connection.query(`ALTER TABLE events ADD COLUMN ${column} ${definition}`);
    }
  }
}
