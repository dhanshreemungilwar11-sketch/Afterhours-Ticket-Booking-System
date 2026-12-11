/*
  Connection settings shared by the app's pool and the schema scripts.

  MySQL 8's default login method (caching_sha2_password) needs either TLS or
  the server's RSA public key after the server restarts. mysql2 refuses to
  fetch that key unless allowed, so a local MySQL without TLS fails with
  "needs the server's RSA public key".
  - Local MySQL: set DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true.
  - Hosted MySQL: use DB_SSL=true (verified TLS); the key is then never needed.
*/
import type { ConnectionOptions } from 'mysql2';
import type { Config } from './environment';

export function buildConnectionOptions(db: Config['db']): ConnectionOptions {
  return {
    host: db.host,
    port: db.port,
    user: db.user,
    password: db.password,
    database: db.name,
    ssl: db.ssl ? { rejectUnauthorized: true } : undefined,
    allowPublicKeyRetrieval: db.ssl ? false : db.allowPublicKeyRetrieval,
    timezone: 'Z',
    decimalNumbers: true,
    dateStrings: false,
  };
}
