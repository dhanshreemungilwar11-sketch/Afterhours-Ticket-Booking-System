/*
  Keeps the development and test databases apart.

  The test suite empties every table before each test. If tests ever pointed
  at the development database, they would wipe it; if development pointed at
  the test database, the next test run would wipe its data. Two rules make
  both impossible:
    - tests may only use a database whose name ends in "_test"
    - development and production may never use such a database
*/
const isTestDatabase = (name: string): boolean => name.trim().toLowerCase().endsWith('_test');

export function assertDatabaseSeparation({ env, dbName }: { env: string; dbName: string }): void {
  if (env === 'test' && !isTestDatabase(dbName)) {
    throw new Error(`Refusing to run tests against "${dbName}". The test database name must end in "_test".`);
  }
  if (env !== 'test' && isTestDatabase(dbName)) {
    throw new Error(`"${dbName}" is the test database (its name ends in "_test"). Point DB_NAME in .env at the development database.`);
  }
}
