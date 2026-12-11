import type { Request } from 'express';
import ApiError from '../utils/ApiError';
import type { PublicUser } from '../types/models';

/** The user set by `authenticate`. Only used on routes behind it, so a missing user is a 401. */
export function requireUser(req: Request): PublicUser {
  if (!req.user) throw ApiError.unauthorized();
  return req.user;
}
