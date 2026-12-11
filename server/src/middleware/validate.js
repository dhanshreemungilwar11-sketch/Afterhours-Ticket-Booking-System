const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Wraps a list of express-validator rules. If any fail, the request stops
 * here with a 422 listing one message per field:
 *   { success: false, code: 'VALIDATION_ERROR', message, errors: [{ field, message }] }
 */
function validate(rules) {
  return [
    ...rules,
    (req, _res, next) => {
      const result = validationResult(req);
      if (result.isEmpty()) return next();
      const errors = result.array({ onlyFirstError: true }).map((e) => ({ field: e.path, message: e.msg }));
      return next(ApiError.validation(errors));
    },
  ];
}

module.exports = validate;
