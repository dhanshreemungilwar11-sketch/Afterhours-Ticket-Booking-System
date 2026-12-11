/*
  Development and test databases must never be the same database.
  Tests empty every table before each test, so:
    - tests may only use a database whose name ends in "_test";
    - development and production may never use one.
  Together these rules make it impossible for the two to overlap.
*/
import { assertDatabaseSeparation } from '../../src/config/databaseSeparation';

describe('assertDatabaseSeparation', () => {
  it.each([
    ['test', 'afterhours_test'],
    ['development', 'afterhours'],
    ['production', 'afterhours'],
  ])('allows %s to use "%s"', (env, dbName) => {
    expect(() => assertDatabaseSeparation({ env, dbName })).not.toThrow();
  });

  it('refuses to run tests against a database that does not end in _test', () => {
    expect(() => assertDatabaseSeparation({ env: 'test', dbName: 'afterhours' })).toThrow(/must end in "_test"/);
  });

  it.each(['development', 'production'])('refuses to let %s use the test database', (env) => {
    expect(() => assertDatabaseSeparation({ env, dbName: 'afterhours_test' })).toThrow(/test database/);
  });

  it('ignores letter case and surrounding spaces when spotting a test database', () => {
    expect(() => assertDatabaseSeparation({ env: 'development', dbName: ' AfterHours_TEST ' })).toThrow(/test database/);
    expect(() => assertDatabaseSeparation({ env: 'test', dbName: 'afterhours_TEST' })).not.toThrow();
  });
});
