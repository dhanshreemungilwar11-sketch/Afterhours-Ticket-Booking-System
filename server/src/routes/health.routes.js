const { Router } = require('express');
const { pool } = require('../config/database');
const { sendSuccess } = require('../utils/response');

const router = Router();

/** GET /api/health: is the API up, and can it reach the database? Reveals nothing else. */
router.get('/', async (_req, res) => {
  let database = 'up';
  try {
    await pool.query('SELECT 1');
  } catch {
    database = 'down';
  }
  const status = database === 'up' ? 'ok' : 'degraded';
  return sendSuccess(res, {
    status: database === 'up' ? 200 : 503,
    message: database === 'up' ? 'API is healthy' : 'Database unreachable',
    data: { status, database, uptimeSeconds: Math.round(process.uptime()), timestamp: new Date().toISOString() },
  });
});

module.exports = router;
