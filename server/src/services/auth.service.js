const bcrypt = require('bcryptjs');
const config = require('../config/environment');
const userRepository = require('../repositories/user.repository');
const ApiError = require('../utils/ApiError');
const { signToken } = require('../utils/tokens');

// Compared against when the email doesn't exist, so a login for an unknown
// email takes as long as one with a wrong password (no timing hint).
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password-1', 4);

async function register({ name, email, password }) {
  const existing = await userRepository.findByEmailWithHash(email);
  if (existing) throw ApiError.conflict('EMAIL_TAKEN', 'An account with this email already exists. Log in instead.');

  const passwordHash = await bcrypt.hash(password, config.bcryptRounds);
  let user;
  try {
    user = await userRepository.create({ name, email, passwordHash });
  } catch (error) {
    // Two sign-ups with the same email at the same moment: the UNIQUE key catches the second.
    if (error.code === 'ER_DUP_ENTRY') throw ApiError.conflict('EMAIL_TAKEN', 'An account with this email already exists. Log in instead.');
    throw error;
  }
  return { token: signToken(user), user };
}

async function login({ email, password }) {
  const found = await userRepository.findByEmailWithHash(email);
  const matches = await bcrypt.compare(password, found ? found.passwordHash : DUMMY_HASH);
  if (!found || !matches) {
    throw ApiError.unauthorized('Email or password is incorrect.', 'INVALID_CREDENTIALS');
  }
  const { passwordHash: _hidden, ...user } = found;
  return { token: signToken(user), user };
}

module.exports = { register, login };
