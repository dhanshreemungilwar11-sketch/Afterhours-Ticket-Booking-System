const jwt = require('jsonwebtoken');
const config = require('../config/environment');

/** JWT with the user id (sub) and role. Signed with JWT_SECRET; expires after JWT_EXPIRES_IN. */
function signToken(user) {
  return jwt.sign({ sub: String(user.id), role: user.role }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
    algorithm: 'HS256',
  });
}

/** Throws jsonwebtoken's errors (TokenExpiredError, JsonWebTokenError) for bad tokens. */
function verifyToken(token) {
  return jwt.verify(token, config.jwt.secret, { algorithms: ['HS256'] });
}

module.exports = { signToken, verifyToken };
