/*
  npm run db:init             creates any missing tables in DB_NAME
  npm run db:init -- --reset  drops and recreates them (not allowed in production)
*/
import { applySchema } from './applySchema';
import config from '../src/config/environment';

const reset = process.argv.includes('--reset');

applySchema({ reset })
  .then(() => {
    console.log(`Schema ${reset ? 'rebuilt' : 'applied'} on database "${config.db.name}".`);
  })
  .catch((error: Error) => {
    console.error(`Database init failed: ${error.message}`);
    process.exitCode = 1;
  });
