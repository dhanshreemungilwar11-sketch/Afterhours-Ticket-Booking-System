/*
  SQL for the bookings table. Functions take an optional `connection` so they
  can run inside a transaction.
*/
const { pool } = require('../config/database');

async function countConfirmedForEvent(eventId, { connection = pool } = {}) {
  const [[{ total }]] = await connection.query(
    "SELECT COUNT(*) AS total FROM bookings WHERE event_id = ? AND status = 'confirmed'",
    [eventId],
  );
  return total;
}

module.exports = { countConfirmedForEvent };
