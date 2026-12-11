import { rateLimit, type RateLimitRequestHandler } from 'express-rate-limit';
import ApiError from '../utils/ApiError';

/** Limits how often one client can try to log in or register (slows down password guessing). */
export function authRateLimiter({ windowMs, max }: { windowMs: number; max: number }): RateLimitRequestHandler {
  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(new ApiError(429, 'TOO_MANY_REQUESTS', 'Too many attempts. Please wait a few minutes and try again.')),
  });
}
