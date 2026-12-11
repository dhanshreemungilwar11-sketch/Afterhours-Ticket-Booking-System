/*
  SQL for the users table. Every query is parameterised (the ? placeholders),
  so user input is never pasted into SQL.
*/
const { pool } = require('../config/database');

/** Row -> the user object the API exposes. The password hash never leaves this file unless asked for. */
function toUser(row) {
  return { id: row.id, name: row.name, email: row.email, role: row.role };
}

async function findById(id) {
  const [rows] = await pool.query('SELECT id, name, email, role FROM users WHERE id = ?', [id]);
  return rows[0] ? toUser(rows[0]) : null;
}

/** Includes passwordHash, for login only. */
async function findByEmailWithHash(email) {
  const [rows] = await pool.query('SELECT id, name, email, role, password_hash FROM users WHERE email = ?', [email]);
  if (!rows[0]) return null;
  return { ...toUser(rows[0]), passwordHash: rows[0].password_hash };
}

async function create({ name, email, passwordHash }) {
  // role is not a parameter: new accounts always get the column default, 'customer'.
  const [result] = await pool.query('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)', [name, email, passwordHash]);
  return findById(result.insertId);
}

module.exports = { findById, findByEmailWithHash, create };
