import { Router } from 'express';
import { pool } from '../config/database';
import { sendSuccess } from '../utils/response';

const router = Router();

/** GET /api/health: is the API up, and can it reach the database? Reveals nothing else. */
router.get('/', async (_req, res) => {
  let database: 'up' | 'down' = 'up';
  try {
    await pool.query('SELECT 1');
  } catch {
    database = 'down';
  }
  sendSuccess(res, {
    status: database === 'up' ? 200 : 503,
    message: database === 'up' ? 'API is healthy' : 'Database unreachable',
    data: {
      status: database === 'up' ? 'ok' : 'degraded',
      database,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
