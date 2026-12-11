const ApiError = require('../utils/ApiError');
const config = require('../config/environment');

/** Unknown route: same error format as everything else. */
function notFoundHandler(req, _res, next) {
  next(ApiError.notFound(`No route for ${req.method} ${req.originalUrl}.`));
}

/*
  The one place errors become HTTP responses.
  Known errors (ApiError) are shown as they are. Anything else is logged on
  the server and the client only sees a generic message: no stack traces,
  SQL or configuration ever leave the server.
*/
// eslint-disable-next-line no-unused-vars
function errorHandler(error, _req, res, _next) {
  if (error instanceof ApiError) {
    const body = { success: false, code: error.code, message: error.message };
    if (error.errors) body.errors = error.errors;
    return res.status(error.status).json(body);
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, code: 'INVALID_JSON', message: 'The request body is not valid JSON.' });
  }

  if (error.type === 'entity.too.large') {
    return res.status(413).json({ success: false, code: 'PAYLOAD_TOO_LARGE', message: 'The request body is too large.' });
  }

  if (!config.isTest) console.error(error);
  return res.status(500).json({ success: false, code: 'INTERNAL_ERROR', message: 'Something went wrong on our side. Please try again.' });
}

module.exports = { notFoundHandler, errorHandler };
