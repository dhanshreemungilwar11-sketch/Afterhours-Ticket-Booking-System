const { rateLimit } = require('express-rate-limit');
const ApiError = require('../utils/ApiError');

/** Limits how often one client can try to log in or register (slows down password guessing). */
function authRateLimiter({ windowMs, max }) {
  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(new ApiError(429, 'TOO_MANY_REQUESTS', 'Too many attempts. Please wait a few minutes and try again.')),
  });
}

module.exports = { authRateLimiter };
