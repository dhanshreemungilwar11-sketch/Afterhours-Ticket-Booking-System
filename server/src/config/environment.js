/*
  Reads configuration from environment variables, once, at startup.

  - Development / production read server/.env
  - Tests (Jest sets NODE_ENV=test) read server/.env.test
  Missing required values stop the app immediately with a clear message,
  instead of failing later in a confusing way.
*/
const path = require('path');
const dotenv = require('dotenv');

const NODE_ENV = process.env.NODE_ENV || 'development';
const envFile = NODE_ENV === 'test' ? '.env.test' : '.env';
dotenv.config({ path: path.resolve(__dirname, '../../', envFile), quiet: true });

function required(name) {
  const value = process.env[name];
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable ${name}. See server/.env.example.`);
  }
  return value;
}

function number(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (Number.isNaN(value)) throw new Error(`Environment variable ${name} must be a number.`);
  return value;
}

const config = {
  env: NODE_ENV,
  isProduction: NODE_ENV === 'production',
  isTest: NODE_ENV === 'test',
  port: number('PORT', 4000),
  db: {
    host: required('DB_HOST'),
    port: number('DB_PORT', 3306),
    user: required('DB_USER'),
    password: process.env.DB_PASSWORD ?? '',
    name: required('DB_NAME'),
    ssl: process.env.DB_SSL === 'true',
  },
  jwt: {
    secret: required('JWT_SECRET'),
    expiresIn: process.env.JWT_EXPIRES_IN || '2h',
  },
  // Comma-separated list, e.g. "http://localhost:5173,https://afterhours.vercel.app"
  clientUrls: (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((url) => url.trim())
    .filter(Boolean),
  bcryptRounds: number('BCRYPT_ROUNDS', 12),
  authRateLimit: {
    windowMs: number('AUTH_RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000),
    max: number('AUTH_RATE_LIMIT_MAX', 20),
  },
};

// Safety net: tests empty tables before every test, so they must never point at a real database.
if (config.isTest && !config.db.name.endsWith('_test')) {
  throw new Error(`Refusing to run tests against "${config.db.name}". The test database name must end in "_test".`);
}

if (config.isProduction && config.jwt.secret.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters in production.');
}

module.exports = config;
