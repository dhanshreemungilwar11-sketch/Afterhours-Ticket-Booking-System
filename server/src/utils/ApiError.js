/**
 * An error the API is happy to show the client: it carries an HTTP status,
 * a stable machine-readable code and a human-readable message.
 * Anything that is not an ApiError is treated as an unexpected 500.
 */
class ApiError extends Error {
  constructor(status, code, message, errors) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.errors = errors;
  }

  static badRequest(code, message) {
    return new ApiError(400, code, message);
  }

  static unauthorized(message = 'Please log in to continue.', code = 'UNAUTHENTICATED') {
    return new ApiError(401, code, message);
  }

  static forbidden(message = 'You don’t have permission to do this.') {
    return new ApiError(403, 'FORBIDDEN', message);
  }

  static notFound(message = 'Not found.') {
    return new ApiError(404, 'NOT_FOUND', message);
  }

  static conflict(code, message) {
    return new ApiError(409, code, message);
  }

  static validation(errors) {
    return new ApiError(422, 'VALIDATION_ERROR', errors[0]?.message ?? 'Some fields are invalid.', errors);
  }
}

module.exports = ApiError;
