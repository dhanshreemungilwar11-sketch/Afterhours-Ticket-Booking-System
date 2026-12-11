/**
 * Price x tickets, worked out in whole paise so floating-point errors can't
 * creep in (in plain JavaScript 0.1 * 3 is 0.30000000000000004).
 */
function calculateTotal(unitPrice, tickets) {
  const paise = Math.round(unitPrice * 100);
  return (paise * tickets) / 100;
}

module.exports = { calculateTotal };
