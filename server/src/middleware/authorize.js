const ApiError = require('../utils/ApiError');

/** Allows the request only if req.user (from authenticate) has one of the given roles. */
function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(ApiError.forbidden('Only administrators can do this.'));
    }
    return next();
  };
}

module.exports = authorize;
