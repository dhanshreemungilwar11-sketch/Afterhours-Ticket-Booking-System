const { Router } = require('express');
const controller = require('../controllers/auth.controller');
const validate = require('../middleware/validate');
const { authRateLimiter } = require('../middleware/rateLimit');
const { registerRules, loginRules } = require('../validators/auth.validator');

function authRoutes({ rateLimit }) {
  const router = Router();
  router.use(authRateLimiter(rateLimit));
  router.post('/register', validate(registerRules), controller.register);
  router.post('/login', validate(loginRules), controller.login);
  return router;
}

module.exports = authRoutes;
