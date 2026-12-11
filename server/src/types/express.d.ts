// Adds the logged-in user (set by the authenticate middleware) to Express's Request type.
import type { PublicUser } from './models';

declare global {
  namespace Express {
    interface Request {
      user?: PublicUser;
    }
  }
}

export {};
