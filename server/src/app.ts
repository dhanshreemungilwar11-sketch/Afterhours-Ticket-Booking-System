/*
  Builds the Express app. It does not start listening (server.ts does), so
  tests can import it and send requests straight to it with Supertest.
*/
import express, { type Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import config from './config/environment';
import healthRoutes from './routes/health.routes';
import authRoutes from './routes/auth.routes';
import eventRoutes from './routes/event.routes';
import bookingRoutes from './routes/booking.routes';
import { notFoundHandler, errorHandler } from './middleware/errorHandler';

/** Builds a fresh app. Options exist so tests can, e.g., use a tighter rate limit. */
export function createApp({ authRateLimit = config.authRateLimit }: { authRateLimit?: { windowMs: number; max: number } } = {}): Express {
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
export default app;
