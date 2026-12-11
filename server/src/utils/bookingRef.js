const { randomInt } = require('crypto');

// No 0/O or 1/I, so a reference read out over the phone can't be misheard.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BOOKING_REF_PATTERN = /^AH-[A-HJ-NP-Z2-9]{6}$/;

/** A short, human-friendly reference like AH-7F3K2Q (32^6 ≈ 1 billion possibilities). */
function generateBookingRef() {
  let ref = 'AH-';
  for (let i = 0; i < 6; i += 1) ref += ALPHABET[randomInt(ALPHABET.length)];
  return ref;
}

module.exports = { generateBookingRef, BOOKING_REF_PATTERN };
