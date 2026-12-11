/** Brand colours as hex, for canvas drawing and Three.js (CSS variables don't reach WebGL). */
export const HEX = {
  ink: '#000000',
  inkRaised: '#111111',
  cream: '#F2ECE2',
  violet: '#8B7BFF',
  pink: '#FF5C8A',
  orange: '#FF5A36',
  lime: '#D3F25C',
};

/** Text colour that reads on each accent (white fails contrast on lime, rose and ember). */
export const ON_ACCENT = { violet: '#FFFFFF', pink: HEX.ink, orange: HEX.ink, lime: HEX.ink };
