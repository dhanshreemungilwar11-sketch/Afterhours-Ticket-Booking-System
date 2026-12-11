// Runs once before the whole test suite: rebuilds the test database from the migrations.
process.env.NODE_ENV = 'test';
import { migrate } from '../../database/migrate';

export default async (): Promise<void> => {
  await migrate({ reset: true });
};
