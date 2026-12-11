/*
  npm run db:init           creates any missing tables in DB_NAME
  npm run db:init -- --reset  drops and recreates them (not allowed in production)
*/
const { applySchema } = require('./applySchema');
const config = require('../src/config/environment');

const reset = process.argv.includes('--reset');

applySchema({ reset })
  .then(() => {
    console.log(`Schema ${reset ? 'rebuilt' : 'applied'} on database "${config.db.name}".`);
  })
  .catch((error) => {
    console.error(`Database init failed: ${error.message}`);
    process.exitCode = 1;
  });
