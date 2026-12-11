const authService = require('../services/auth.service');
const { sendSuccess } = require('../utils/response');

// Controllers only translate HTTP <-> service calls. Only the fields we expect
// are passed on, so extra body fields (like "role") can never reach the database.

async function register(req, res) {
  const { name, email, password } = req.body;
  const result = await authService.register({ name, email, password });
  return sendSuccess(res, { status: 201, message: 'Account created', data: result });
}

async function login(req, res) {
  const { email, password } = req.body;
  const result = await authService.login({ email, password });
  return sendSuccess(res, { message: 'Logged in', data: result });
}

module.exports = { register, login };
