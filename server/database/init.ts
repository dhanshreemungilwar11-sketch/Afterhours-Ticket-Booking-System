/*
  npm run db:migrate            applies any pending migrations to DB_NAME (safe to repeat)
  npm run db:migrate -- --reset drops every table and starts again (not allowed in production)
  npm run db:init               same as db:migrate (kept for existing instructions)
*/
import { migrate } from './migrate';
import config from '../src/config/environment';

const reset = process.argv.includes('--reset');

migrate({ reset })
  .then((ran) => {
    const what = ran.length ? `applied ${ran.join(', ')}` : 'already up to date';
    console.log(`Database "${config.db.name}": ${what}.`);
  })
  .catch((error: Error) => {
    console.error(`Migration failed: ${error.message}`);
    process.exitCode = 1;
  });
