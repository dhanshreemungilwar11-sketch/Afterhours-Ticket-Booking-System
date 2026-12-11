import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { validationResult, type ValidationChain } from 'express-validator';
import ApiError from '../utils/ApiError';

/**
 * Wraps a list of express-validator rules. If any fail, the request stops
 * here with a 422 listing one message per field:
 *   { success: false, code: 'VALIDATION_ERROR', message, errors: [{ field, message }] }
 */
export default function validate(rules: ValidationChain[]): RequestHandler[] {
  const check: RequestHandler = (req: Request, _res: Response, next: NextFunction) => {
    const result = validationResult(req);
    if (result.isEmpty()) return next();
    const errors = result.array({ onlyFirstError: true }).map((e) => ({
      field: e.type === 'field' ? e.path : e.type,
      message: String(e.msg),
    }));
    return next(ApiError.validation(errors));
  };
  return [...rules, check];
}
