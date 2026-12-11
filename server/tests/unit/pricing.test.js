const { calculateTotal } = require('../../src/utils/pricing');
const { generateBookingRef, BOOKING_REF_PATTERN } = require('../../src/utils/bookingRef');

describe('calculateTotal', () => {
  it.each([
    [500, 2, 1000],
    [333.33, 3, 999.99],
    [0.1, 3, 0.3], // 0.1 * 3 is 0.30000000000000004 in plain JavaScript
    [19.99, 7, 139.93],
    [0, 4, 0],
  ])('%p x %p = %p exactly', (price, tickets, total) => {
    expect(calculateTotal(price, tickets)).toBe(total);
  });
});

describe('generateBookingRef', () => {
  it('looks like AH-7F3K2Q and avoids look-alike characters (0, O, 1, I)', () => {
    for (let i = 0; i < 200; i += 1) {
      const ref = generateBookingRef();
      expect(ref).toMatch(BOOKING_REF_PATTERN);
      expect(ref.slice(3)).not.toMatch(/[01OI]/);
    }
  });

  it('produces different references', () => {
    const refs = new Set(Array.from({ length: 500 }, generateBookingRef));
    expect(refs.size).toBeGreaterThan(495);
  });
});
