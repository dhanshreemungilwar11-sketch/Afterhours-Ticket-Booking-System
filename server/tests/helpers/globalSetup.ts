// Runs once before the whole test suite: rebuilds the tables in the test database.
process.env.NODE_ENV = 'test';
import { applySchema } from '../../database/applySchema';

export default async (): Promise<void> => {
  await applySchema({ reset: true });
};
