export interface FieldError {
  field: string;
  message: string;
}

/**
 * An error the API is happy to show the client: it carries an HTTP status,
 * a stable machine-readable code and a human-readable message.
 * Anything that is not an ApiError is treated as an unexpected 500.
 */
export default class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly errors?: FieldError[];

  constructor(status: number, code: string, message: string, errors?: FieldError[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.errors = errors;
  }

  static unauthorized(message = 'Please log in to continue.', code = 'UNAUTHENTICATED'): ApiError {
    return new ApiError(401, code, message);
  }

  static forbidden(message = 'You don’t have permission to do this.'): ApiError {
    return new ApiError(403, 'FORBIDDEN', message);
  }

  static notFound(message = 'Not found.'): ApiError {
    return new ApiError(404, 'NOT_FOUND', message);
  }

  static conflict(code: string, message: string): ApiError {
    return new ApiError(409, code, message);
  }

  static validation(errors: FieldError[]): ApiError {
    return new ApiError(422, 'VALIDATION_ERROR', errors[0]?.message ?? 'Some fields are invalid.', errors);
  }
}
