const { body } = require('express-validator');

/*
  tickets must be a real JSON whole number of at least 1.
  "2" (text), 2.5, true and null are all rejected, so nothing is silently converted.
  Whether there are enough seats is checked later, inside the transaction.
*/
const bookTicketsRules = [
  body('tickets').custom((value) => {
    if (typeof value !== 'number' || !Number.isInteger(value)) throw new Error('Tickets must be a whole number.');
    if (value < 1) throw new Error('Book at least 1 ticket.');
    return true;
  }),
];

module.exports = { bookTicketsRules };
