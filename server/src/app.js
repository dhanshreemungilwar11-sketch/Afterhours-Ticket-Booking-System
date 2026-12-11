/*
  Builds the Express app. It does not start listening (server.js does), so
  tests can import it and send requests straight to it with Supertest.
*/
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const config = require('./config/environment');
const healthRoutes = require('./routes/health.routes');
const authRoutes = require('./routes/auth.routes');
const eventRoutes = require('./routes/event.routes');
const bookingRoutes = require('./routes/booking.routes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

/** Builds a fresh app. Options exist so tests can, e.g., use a tighter rate limit. */
function createApp({ authRateLimit = config.authRateLimit } = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1); // behind Render/Railway's proxy, so rate limiting sees real client IPs
  app.use(helmet());
  app.use(
    cors({
      origin: config.clientUrls, // only the AFTERHOURS frontend(s)
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );
  app.use(express.json({ limit: '10kb' }));

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes({ rateLimit: authRateLimit }));
  app.use('/api/events', eventRoutes);
  app.use('/api/bookings', bookingRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

const app = createApp();

module.exports = app;
module.exports.createApp = createApp;
