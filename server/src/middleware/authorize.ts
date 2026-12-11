import type { RequestHandler } from 'express';
import ApiError from '../utils/ApiError';
import type { Role } from '../types/models';

/** Allows the request only if req.user (from authenticate) has one of the given roles. */
export default function authorize(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(ApiError.forbidden('Only administrators can do this.'));
    }
    return next();
  };
}
