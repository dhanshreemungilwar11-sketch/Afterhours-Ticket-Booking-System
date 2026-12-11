/*
  How the app connects to MySQL.

  MySQL 8's default login method (caching_sha2_password) needs either TLS or
  the server's RSA public key after a server restart. mysql2 won't fetch that
  key unless allowed, so a local MySQL without TLS fails with "needs the
  server's RSA public key". DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true allows it for a
  local database; hosted databases should use TLS (DB_SSL=true) instead.
*/
import { buildConnectionOptions } from '../../src/config/databaseOptions';

const base = {
  host: 'localhost',
  port: 3307,
  user: 'afterhours_user',
  password: 'secret',
  name: 'afterhours',
  ssl: false,
  allowPublicKeyRetrieval: false,
};

describe('buildConnectionOptions', () => {
  it('maps the database settings and always works in UTC with numeric decimals', () => {
    expect(buildConnectionOptions(base)).toMatchObject({
      host: 'localhost',
      port: 3307,
      user: 'afterhours_user',
      password: 'secret',
      database: 'afterhours',
      timezone: 'Z',
      decimalNumbers: true,
    });
  });

  it('does not fetch the server key unless told to', () => {
    expect(buildConnectionOptions(base).allowPublicKeyRetrieval).toBe(false);
  });

  it('allows fetching the server key when configured, for a local MySQL without TLS', () => {
    expect(buildConnectionOptions({ ...base, allowPublicKeyRetrieval: true }).allowPublicKeyRetrieval).toBe(true);
  });

  it('uses verified TLS when DB_SSL is on, and then never needs the key', () => {
    const options = buildConnectionOptions({ ...base, ssl: true, allowPublicKeyRetrieval: true });
    expect(options.ssl).toEqual({ rejectUnauthorized: true });
    expect(options.allowPublicKeyRetrieval).toBe(false);
  });
});
