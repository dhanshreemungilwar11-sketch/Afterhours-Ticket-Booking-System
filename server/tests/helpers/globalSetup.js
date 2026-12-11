// Runs once before the whole test suite: rebuilds the tables in the test database.
process.env.NODE_ENV = 'test';
const { applySchema } = require('../../database/applySchema');

module.exports = async () => {
  await applySchema({ reset: true });
};
