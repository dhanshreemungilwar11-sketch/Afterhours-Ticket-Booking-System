/*
  SQL for the users table. Every query is parameterised (the ? placeholders),
  so user input is never pasted into SQL.
*/
import type { ResultSetHeader, RowDataPacket } from 'mysql2';
import { pool } from '../config/database';
import type { PublicUser, Role } from '../types/models';

interface UserRow extends RowDataPacket {
  id: number;
  name: string;
  email: string;
  role: Role;
  password_hash?: string;
}

export type UserWithHash = PublicUser & { passwordHash: string };

/** Row -> the user object the API exposes. The password hash never leaves this file unless asked for. */
function toUser(row: UserRow): PublicUser {
  return { id: row.id, name: row.name, email: row.email, role: row.role };
}

export async function findById(id: number): Promise<PublicUser | null> {
  const [rows] = await pool.query<UserRow[]>('SELECT id, name, email, role FROM users WHERE id = ?', [id]);
  return rows[0] ? toUser(rows[0]) : null;
}

/** Includes passwordHash, for login only. */
export async function findByEmailWithHash(email: string): Promise<UserWithHash | null> {
  const [rows] = await pool.query<UserRow[]>('SELECT id, name, email, role, password_hash FROM users WHERE email = ?', [email]);
  const row = rows[0];
  if (!row || !row.password_hash) return null;
  return { ...toUser(row), passwordHash: row.password_hash };
}

export async function create({ name, email, passwordHash }: { name: string; email: string; passwordHash: string }): Promise<PublicUser> {
  // role is not a parameter: new accounts always get the column default, 'customer'.
  const [result] = await pool.query<ResultSetHeader>('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)', [
    name,
    email,
    passwordHash,
  ]);
  const user = await findById(result.insertId);
  if (!user) throw new Error('User was not found right after it was created.');
  return user;
}
