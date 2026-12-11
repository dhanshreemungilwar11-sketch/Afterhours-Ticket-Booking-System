import type { ErrorRequestHandler, RequestHandler } from 'express';
import ApiError from '../utils/ApiError';
import config from '../config/environment';

/** Unknown route: same error format as everything else. */
export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(ApiError.notFound(`No route for ${req.method} ${req.originalUrl}.`));
};

/** Errors thrown by express.json() carry a `type` like 'entity.parse.failed'. */
function bodyParserErrorType(error: unknown): string | undefined {
  return typeof error === 'object' && error !== null && 'type' in error ? String((error as { type: unknown }).type) : undefined;
}

/*
  The one place errors become HTTP responses.
  Known errors (ApiError) are shown as they are. Anything else is logged on
  the server and the client only sees a generic message: no stack traces,
  SQL or configuration ever leave the server.
*/
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ApiError) {
    const body: { success: false; code: string; message: string; errors?: ApiError['errors'] } = {
      success: false,
      code: error.code,
      message: error.message,
    };
    if (error.errors) body.errors = error.errors;
    res.status(error.status).json(body);
    return;
  }

  const type = bodyParserErrorType(error);
  if (type === 'entity.parse.failed') {
    res.status(400).json({ success: false, code: 'INVALID_JSON', message: 'The request body is not valid JSON.' });
    return;
  }
  if (type === 'entity.too.large') {
    res.status(413).json({ success: false, code: 'PAYLOAD_TOO_LARGE', message: 'The request body is too large.' });
    return;
  }

  if (!config.isTest) console.error(error);
  res.status(500).json({ success: false, code: 'INTERNAL_ERROR', message: 'Something went wrong on our side. Please try again.' });
};
