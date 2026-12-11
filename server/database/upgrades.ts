/*
  Brings tables created by an older schema.sql up to date.

  schema.sql uses CREATE TABLE IF NOT EXISTS, so a database set up before a
  column was added keeps its old table. Each entry here adds one column if it
  is missing. MySQL has no "ADD COLUMN IF NOT EXISTS", so we check first.
*/
import type { Connection, RowDataPacket } from 'mysql2/promise';

interface ColumnUpgrade {
  table: string;
  column: string;
  definition: string;
}

// Fixed strings written here, never user input.
const COLUMN_UPGRADES: ColumnUpgrade[] = [
  { table: 'events', column: 'image_url', definition: 'VARCHAR(500) NULL AFTER available_seats' },
  { table: 'events', column: 'description', definition: 'TEXT NULL AFTER image_url' },
];

async function hasColumn(connection: Connection, table: string, column: string): Promise<boolean> {
  const [rows] = await connection.query<RowDataPacket[]>(
    'SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?',
    [table, column],
  );
  return rows.length > 0;
}

export async function upgradeSchema(connection: Connection): Promise<void> {
  for (const { table, column, definition } of COLUMN_UPGRADES) {
    if (!(await hasColumn(connection, table, column))) {
      await connection.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    }
  }
}
