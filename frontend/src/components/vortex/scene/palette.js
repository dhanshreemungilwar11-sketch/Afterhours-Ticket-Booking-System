/** Brand colours as hex, for canvas drawing and Three.js (CSS variables don't reach WebGL). */
export const HEX = {
  ink: '#000000',
  inkRaised: '#0F0E0D',
  cream: '#EDE6DA',
  violet: '#9890E0',
  pink: '#D9677C',
  orange: '#E4572E',
  lime: '#C5D49A',
};

/** Text colour that reads on each accent (white fails contrast on lime, rose and ember). */
export const ON_ACCENT = { violet: '#FFFFFF', pink: HEX.ink, orange: HEX.ink, lime: HEX.ink };
