const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/user.repository');
const ApiError = require('../utils/ApiError');
const { verifyToken } = require('../utils/tokens');

/*
  Requires "Authorization: Bearer <jwt>".
  1. Verifies the signature and expiry.
  2. Loads the user from the database, so a deleted user or a changed role
     takes effect immediately, whatever the token says.
  3. Puts { id, name, email, role } on req.user.
*/
async function authenticate(req, _res, next) {
  const header = req.get('Authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return next(ApiError.unauthorized());

  let payload;
  try {
    payload = verifyToken(token);
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return next(ApiError.unauthorized('Your session has expired. Please log in again.', 'TOKEN_EXPIRED'));
    }
    return next(ApiError.unauthorized('Your session is not valid. Please log in again.'));
  }

  const user = await userRepository.findById(Number(payload.sub));
  if (!user) return next(ApiError.unauthorized('Your account could not be found. Please log in again.'));

  req.user = user;
  return next();
}

module.exports = authenticate;
