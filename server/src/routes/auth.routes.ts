import { Router } from 'express';
import * as controller from '../controllers/auth.controller';
import validate from '../middleware/validate';
import { authRateLimiter } from '../middleware/rateLimit';
import { registerRules, loginRules } from '../validators/auth.validator';

export default function authRoutes({ rateLimit }: { rateLimit: { windowMs: number; max: number } }): Router {
  const router = Router();
  router.use(authRateLimiter(rateLimit));
  router.post('/register', validate(registerRules), controller.register);
  router.post('/login', validate(loginRules), controller.login);
  return router;
}
